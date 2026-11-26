use super::*;
use rusqlite::{params, Connection};

#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
struct PlayerWindowLayout {
    width: u16,
    height: u16,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    position: Option<PlayerWindowPosition>,
}

#[derive(Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
struct PlayerWindowPosition {
    left: u16,
    top: u16,
}

impl AppState {
    fn workspace_db(&self) -> Result<Connection> {
        let db = Connection::open(self.data.join("workspace.sqlite"))?;
        db.execute_batch(
            "CREATE TABLE IF NOT EXISTS shortlist (
                save_key TEXT NOT NULL, uid INTEGER NOT NULL, PRIMARY KEY (save_key, uid)
            );
            CREATE TABLE IF NOT EXISTS layouts (name TEXT PRIMARY KEY, value TEXT NOT NULL);",
        )?;
        Ok(db)
    }

    pub(super) fn layout(&self) -> Result<Value> {
        let db = self.workspace_db()?;
        let mut statement = db.prepare("SELECT name, value FROM layouts")?;
        let mut layout = serde_json::Map::new();
        for row in statement.query_map([], |row| {
            Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
        })? {
            let (name, value) = row?;
            layout.insert(name, serde_json::from_str(&value)?);
        }
        Ok(Value::Object(layout))
    }

    pub(super) fn save_layout(&self, name: &str, body: &Value) -> Result<()> {
        let ids = body["ids"]
            .as_array()
            .ok_or_else(|| Error::query("Expected a list of fields."))?;
        // Both role IDs and the shipped attribute keys fit well inside the HTTP body limit.
        if ids.len() > 1024
            || !ids.iter().all(|id| {
                id.as_str()
                    .is_some_and(|id| !id.is_empty() && id.len() <= 128)
            })
        {
            return Err(Error::query("Invalid layout fields."));
        }
        self.store_layout(name, &serde_json::to_string(ids)?)
    }

    pub(super) fn save_player_window(&self, body: Value) -> Result<()> {
        let layout: PlayerWindowLayout = serde_json::from_value(body)
            .map_err(|_| Error::query("Invalid player window layout."))?;
        if layout.width == 0 || layout.height == 0 {
            return Err(Error::query("Invalid player window size."));
        }
        self.store_layout("playerWindow", &serde_json::to_string(&layout)?)
    }

    pub(super) fn save_theme(&self, body: &Value) -> Result<()> {
        let theme = body["theme"]
            .as_str()
            .filter(|value| matches!(*value, "light" | "dark"))
            .ok_or_else(|| Error::query("Theme must be light or dark."))?;
        self.store_layout("theme", &serde_json::to_string(theme)?)
    }

    fn store_layout(&self, name: &str, value: &str) -> Result<()> {
        self.workspace_db()?.execute(
            "INSERT INTO layouts (name, value) VALUES (?, ?) ON CONFLICT(name) DO UPDATE SET value=excluded.value",
            params![name, value],
        )?;
        Ok(())
    }

    fn shortlist_save_key(snapshot: &Connection) -> Result<String> {
        let meta = storage::metadata(snapshot)?;
        let source = meta["sourcePath"]
            .as_str()
            .filter(|path| !path.is_empty())
            .ok_or_else(|| Error::query("This snapshot has no source save."))?;
        Ok(digest(source))
    }

    pub(super) fn shortlist(&self, snapshot: &Connection) -> Result<Vec<u32>> {
        let key = Self::shortlist_save_key(snapshot)?;
        let db = self.workspace_db()?;
        let mut statement =
            db.prepare("SELECT uid FROM shortlist WHERE save_key=? ORDER BY uid")?;
        let rows = statement.query_map([key], |row| row.get(0))?;
        Ok(rows.collect::<std::result::Result<_, _>>()?)
    }

    pub(super) fn change_shortlist(
        &self,
        snapshot: &Connection,
        uid: u32,
        saved: bool,
    ) -> Result<()> {
        let key = Self::shortlist_save_key(snapshot)?;
        if saved
            && !snapshot.query_row(
                "SELECT EXISTS(SELECT 1 FROM players WHERE uid=?)",
                [uid],
                |row| row.get::<_, bool>(0),
            )?
        {
            return Err(Error::new("NOT_FOUND", "Player not found in this save."));
        }
        let db = self.workspace_db()?;
        if saved {
            db.execute(
                "INSERT OR IGNORE INTO shortlist VALUES (?, ?)",
                params![key, uid],
            )?;
        } else {
            db.execute(
                "DELETE FROM shortlist WHERE save_key=? AND uid=?",
                params![key, uid],
            )?;
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn snapshot(app: &AppState, id: &str, source_path: &str, row_id: u32) {
        super::super::search_tests::source(app, id);
        let db = Connection::open(app.db_path(id).unwrap()).unwrap();
        db.execute_batch("CREATE TABLE metadata (key TEXT PRIMARY KEY, value TEXT)")
            .unwrap();
        db.execute(
            "INSERT INTO metadata VALUES ('snapshot', ?)",
            [json!({"sourcePath": source_path}).to_string()],
        )
        .unwrap();
        db.execute("UPDATE players SET id=?, asking_price=4200000", [row_id])
            .unwrap();
    }

    #[test]
    fn shortlist_is_isolated_by_save_and_survives_reimport_and_cache_clear() {
        let dir = tempfile::tempdir().unwrap();
        let app = AppState::open(dir.path()).unwrap();
        let original = "a".repeat(64);
        let reimport = "b".repeat(64);
        let other = "c".repeat(64);
        snapshot(&app, &original, "Career.fm", 1);
        snapshot(&app, &reimport, "Career.fm", 9);
        snapshot(&app, &other, "Other.fm", 1);
        let api = |method: &str, id: &str, action: &str, query: &str| {
            app.api(
                method,
                &format!("/api/snapshots/{id}/{action}"),
                query,
                Value::Null,
            )
        };
        assert!(api("PUT", &original, "shortlist/99", "").is_err());
        assert_eq!(
            api("PUT", &original, "shortlist/2", "").unwrap().1,
            json!({"uids":[2]})
        );
        assert_eq!(
            api("PUT", &original, "shortlist/2", "").unwrap().1,
            json!({"uids":[2]})
        );
        assert_eq!(
            api("GET", &other, "shortlist", "").unwrap().1,
            json!({"uids":[]})
        );
        let found = api("GET", &reimport, "players", "shortlist=1&attributes=passing&phaseFits=1&askingPriceMax=4200000&includeReversePage=1").unwrap().1;
        assert_eq!(found["total"], 1);
        assert_eq!(found["players"][0]["id"], 9);
        assert_eq!(found["players"][0]["attributes"]["passing"], 15);
        assert!(found["players"][0]["ipFit"].is_number());
        assert!(found["players"][0]["oopFit"].is_number());
        assert_eq!(found["reversePage"]["players"], found["players"]);
        assert_eq!(
            api(
                "GET",
                &reimport,
                "players",
                "shortlist=1&askingPriceMax=4199999"
            )
            .unwrap()
            .1["total"],
            0
        );
        assert_eq!(
            api("GET", &other, "players", "shortlist=1").unwrap().1["total"],
            0
        );
        app.clear_cache().unwrap();
        snapshot(&app, &reimport, "Career.fm", 10);
        assert_eq!(
            api("GET", &reimport, "shortlist", "").unwrap().1,
            json!({"uids":[2]})
        );
        assert_eq!(
            api("DELETE", &reimport, "shortlist/2", "").unwrap().1,
            json!({"uids":[]})
        );
    }

    #[test]
    fn ordered_layouts_persist_independently() {
        let dir = tempfile::tempdir().unwrap();
        let app = AppState::open(dir.path()).unwrap();
        assert_eq!(app.layout().unwrap(), json!({}));
        app.save_layout("columns", &json!({"ids":["name","attr_passing"]}))
            .unwrap();
        app.save_layout("filters", &json!({"ids":["attr_passing","age"]}))
            .unwrap();
        assert!(app.save_layout("filters", &json!({"ids":[14]})).is_err());
        drop(app);
        let reopened = AppState::open(dir.path()).unwrap();
        assert_eq!(
            reopened.layout().unwrap(),
            json!({"columns":["name","attr_passing"],"filters":["attr_passing","age"]})
        );
    }

    #[test]
    fn player_window_layout_retains_size_and_optional_position_across_restarts() {
        let dir = tempfile::tempdir().unwrap();
        let app = AppState::open(dir.path()).unwrap();
        let size_only = json!({"width":580,"height":650});
        let moved = json!({"width":580,"height":650,"position":{"left":44,"top":90}});
        let save = |body| app.api("PUT", "/api/layout/player-window", "", body);
        assert_eq!(save(size_only.clone()).unwrap().0, 200);
        assert_eq!(app.layout().unwrap()["playerWindow"], size_only);
        assert_eq!(save(moved.clone()).unwrap().0, 200);
        for invalid in [
            json!({"width":0,"height":650}),
            json!({"width":580,"height":650,"position":{"top":24}}),
            json!({"width":580,"height":650,"position":{"left":-3,"top":24}}),
            json!({"width":580,"height":"650"}),
        ] {
            assert!(save(invalid).is_err());
        }
        drop(app);
        assert_eq!(AppState::open(dir.path()).unwrap().layout().unwrap()["playerWindow"], moved);
    }

    #[test]
    fn appearance_persists_across_restart_without_altering_other_layouts() {
        let dir = tempfile::tempdir().unwrap();
        let app = AppState::open(dir.path()).unwrap();
        app.save_layout("columns", &json!({"ids":["name","pa"]})).unwrap();
        let save = |theme: Value| app.api("PUT", "/api/layout/theme", "", json!({"theme":theme}));
        assert_eq!(save(json!("dark")).unwrap().0, 200);
        assert!(save(json!("sepia")).is_err());
        assert!(save(json!(true)).is_err());
        drop(app);
        let reopened = AppState::open(dir.path()).unwrap();
        assert_eq!(reopened.layout().unwrap(), json!({"theme":"dark","columns":["name","pa"]}));
        reopened.save_theme(&json!({"theme":"light"})).unwrap();
        assert_eq!(reopened.layout().unwrap()["theme"], "light");
    }
}
