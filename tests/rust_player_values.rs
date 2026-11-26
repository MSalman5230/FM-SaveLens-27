mod support;
use fm_savelens_backend::{parser::parse_save, rating_systems::BUILTIN, storage};
use serde_json::{json, Value};
use tokio_util::sync::CancellationToken;

#[test]
fn reputation_bounds_do_not_discard_players_or_invent_money() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("values.fm");
    let mut data = support::database(3);
    let first = data.len() - 3 * 512;
    for (index, values) in [
        [5849u16, 6887, 4056],
        [0, 10000, 10001],
        [65535, 65535, 65535],
    ]
    .iter()
    .enumerate()
    {
        for (offset, value) in [13, 15, 17].into_iter().zip(values) {
            let at = first + index * 512 + offset;
            data[at..at + 2].copy_from_slice(&value.to_le_bytes());
        }
    }
    let mut info = vec![0; 32];
    info[12..20].copy_from_slice(b"27.0.0+0");
    support::write_archive(&path, true, vec![("game_info", info), ("game_db", data)]);
    let save = parse_save(&path, &CancellationToken::new(), |_, _| {}).unwrap();
    assert_eq!(save.players.len(), 3);
    let values: Vec<_> = save
        .players
        .iter()
        .map(|p| (p.home_reputation, p.current_reputation, p.world_reputation))
        .collect();
    assert_eq!(
        values,
        vec![
            (Some(5849), Some(6887), Some(4056)),
            (Some(0), Some(10000), None),
            (None, None, None)
        ]
    );
    assert!(save
        .players
        .iter()
        .all(|p| p.asking_price.is_none() && p.market_value.is_none()));
}

fn ids(value: &Value) -> Vec<u64> {
    value["players"]
        .as_array()
        .unwrap()
        .iter()
        .map(|p| p["id"].as_u64().unwrap())
        .collect()
}

#[test]
fn stored_values_reach_both_api_fields_without_conversion() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("money.fm");
    let mut data = support::database(4);
    let first = data.len() - 4 * 512;
    for (index, raw) in [0i32, 40, 2_000_000_000, -1].into_iter().enumerate() {
        let at = first + index * 512 + 112;
        data[at..at + 4].copy_from_slice(&raw.to_le_bytes());
    }
    let mut info = vec![0; 32];
    info[12..20].copy_from_slice(b"27.0.0+0");
    support::write_archive(&path, false, vec![("game_info", info), ("game_db", data)]);
    let cancel = CancellationToken::new();
    let save = parse_save(&path, &cancel, |_, _| {}).unwrap();
    assert_eq!(
        save.players
            .iter()
            .map(|p| p.market_value)
            .collect::<Vec<_>>(),
        vec![Some(0), Some(40), Some(2_000_000_000), None]
    );
    assert!(save
        .players
        .iter()
        .all(|p| p.asking_price == p.market_value));
    assert!(save.warnings.is_empty());
    let dbpath = dir.path().join("snapshot.sqlite");
    storage::create_snapshot(&dbpath, &save, json!({}), &cancel).unwrap();
    let db = storage::open_snapshot(&dbpath).unwrap();
    let result = storage::search(&db, "sort=marketValue&direction=asc").unwrap();
    assert_eq!(ids(&result), vec![1, 2, 3, 4]);
    for row in result["players"].as_array().unwrap() {
        assert_eq!(row["marketValue"], row["askingPrice"]);
        let detail = storage::player(&db, row["id"].as_u64().unwrap() as u32).unwrap();
        assert_eq!(detail["marketValue"], row["marketValue"]);
    }
}

#[test]
fn values_round_trip_and_sort_numerically_with_nulls_last_in_both_directions() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("values.fm");
    support::archive(&path, false, "27.0.0+0", 6);
    let cancel = CancellationToken::new();
    let mut save = parse_save(&path, &cancel, |_, _| {}).unwrap();
    // Inject test-only values at the storage boundary, not the unverified save offsets.
    for (p, value) in
        save.players
            .iter_mut()
            .zip([None, Some(0), Some(99), Some(99), Some(10000), None])
    {
        p.current_reputation = value;
        p.home_reputation = value;
        p.world_reputation = value;
        p.asking_price = value.map(|v| i64::from(v) * 300_000);
        p.market_value = p.asking_price;
        p.weekly_wage = value.map(|v| u32::from(v) * 100);
        p.ca = if p.id == 4 { 100 } else { 150 };
    }
    let dbpath = dir.path().join("snapshot.sqlite");
    storage::create_snapshot(&dbpath, &save, json!({}), &cancel).unwrap();
    let before = std::fs::read(&dbpath).unwrap();
    let db = storage::open_snapshot(&dbpath).unwrap();
    let mut session = storage::SearchSession::open(&dbpath, &BUILTIN).unwrap();
    for field in [
        "currentReputation",
        "homeReputation",
        "worldReputation",
        "askingPrice",
        "marketValue",
        "weeklyWage",
    ] {
        for (direction, expected) in [
            ("asc", vec![2, 3, 4, 5, 1, 6]),
            ("desc", vec![5, 3, 4, 2, 1, 6]),
        ] {
            let query = format!("sort={field}&direction={direction}");
            let uncached = storage::search(&db, &query).unwrap();
            assert_eq!(ids(&uncached), expected);
            assert_eq!(session.search(&query).unwrap(), uncached);
            for row in uncached["players"].as_array().unwrap() {
                assert_eq!(
                    row[field],
                    storage::player(&db, row["id"].as_u64().unwrap() as u32).unwrap()[field]
                );
            }
            let opposite = if direction == "asc" { "desc" } else { "asc" };
            for page in 1..=4 {
                let paged = format!("{query}&limit=2&page={page}");
                let paired = session
                    .search(&format!("{paged}&includeReversePage=1"))
                    .unwrap();
                assert_eq!(
                    paired["players"],
                    storage::search(&db, &paged).unwrap()["players"]
                );
                // Direction changes return to page one in the existing API.
                assert_eq!(paired["reversePage"]["page"], 1);
                assert_eq!(
                    paired["reversePage"]["players"],
                    storage::search(
                        &db,
                        &format!("sort={field}&direction={opposite}&limit=2&page=1")
                    )
                    .unwrap()["players"]
                );
            }
        }
    }
    assert_eq!(session.sort_builds(), 6);
    for (query, expected) in [
        ("weeklyWageMax=0", vec![2]),
        ("weeklyWageMax=9900&sort=weeklyWage&direction=asc", vec![2, 3, 4]),
        ("weeklyWageMax=9900&caMin=101&limit=1&page=2", vec![3]),
    ] {
        let result = storage::search(&db, query).unwrap();
        assert_eq!(ids(&result), expected);
        assert_eq!(session.search(query).unwrap(), result);
    }
    for invalid in ["weeklyWageMax=-1", "weeklyWageMax=10.5", "weeklyWageMax=9007199254740992"] {
        assert_eq!(storage::search(&db, invalid).unwrap_err().code, "INVALID_QUERY");
    }
    assert_eq!(
        storage::player(&db, 5).unwrap()["marketValue"],
        3_000_000_000i64
    );
    assert_eq!(std::fs::read(&dbpath).unwrap(), before);
}

#[test]
fn old_snapshots_request_reimport_instead_of_failing_with_sql_errors() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("old.sqlite");
    let db = rusqlite::Connection::open(&path).unwrap();
    db.execute_batch("CREATE TABLE players(id INTEGER PRIMARY KEY, ca INTEGER, pa INTEGER,
        current_reputation INTEGER, home_reputation INTEGER, world_reputation INTEGER, asking_price INTEGER, market_value INTEGER)")
        .unwrap();
    assert_eq!(storage::search(&db, "").unwrap_err().code, "STALE_SNAPSHOT");
    assert_eq!(
        storage::SearchSession::open(&path, &BUILTIN)
            .err()
            .unwrap()
            .code,
        "STALE_SNAPSHOT"
    );
}
