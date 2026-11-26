use fm_savelens_backend::{
    hybrid,
    parser::CATALOG,
    rating_systems::{validate_roles, RatingStore, BUILTIN, DEFAULT_ID, FM27},
    roles::{validate, FM27_ROLES},
};
use serde_json::{json, Value};
use std::fs;

#[test]
fn phase_roles_have_their_own_slots_highlights_and_scores() {
    validate(&FM27_ROLES).unwrap();
    let ip = FM27.find("cfd-ip").unwrap();
    let oop = FM27.find("cfd-oop").unwrap();
    assert_eq!(ip.name, oop.name);
    assert_eq!(ip.positions, ["ST"]);
    assert_eq!(oop.positions, ["ST"]);
    assert!(ip.key_attributes.iter().any(|key| key == "finishing"));
    assert_eq!(
        oop.key_attributes,
        ["anticipation", "decisions", "workRate"]
    );
    assert!(FM27.find("af-attack").is_err());
    assert!(FM27.find("mez-support").is_err());
    assert_eq!(FM27.find("ap-ip").unwrap().positions, ["MC", "AMC"]);
    let mut attrs = Value::Object(
        CATALOG
            .attributes
            .iter()
            .map(|a| (a.key.clone(), json!(10)))
            .collect(),
    );
    attrs["finishing"] = json!(20);
    attrs["workRate"] = json!(20);
    assert!((ip.rate(&attrs).score.unwrap() - (50.0 + 100.0 / 24.0)).abs() < 1e-10);
    assert!((oop.rate(&attrs).score.unwrap() - (50.0 + 100.0 / 11.0)).abs() < 1e-10);
    let mut copy = FM27.roles.clone();
    let role = copy.iter_mut().find(|role| role.id == "cfd-oop").unwrap();
    role.positions = vec!["GK".into()];
    validate_roles(&mut copy).unwrap();
    assert_eq!(
        copy.iter()
            .find(|role| role.id == "cfd-oop")
            .unwrap()
            .positions,
        ["ST"]
    );
    copy.iter_mut()
        .find(|role| role.id == "cfd-oop")
        .unwrap()
        .phase = Some("ip".into());
    assert!(validate_roles(&mut copy).is_err());
}

#[test]
fn upgrade_moves_legacy_defaults_without_overwriting_custom_systems() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("rating-systems.json");
    let mut store = RatingStore::default();
    let legacy = store
        .create(&json!({"name":"My old weights","sourceId":BUILTIN.id}))
        .unwrap();
    for (old, new) in [
        (hybrid::SYSTEM_ID, DEFAULT_ID),
        (legacy.id.as_str(), legacy.id.as_str()),
    ] {
        let mut v1 = serde_json::to_value(&store).unwrap();
        v1["schemaVersion"] = json!(1);
        v1["activeSystemId"] = json!(old);
        let original = serde_json::to_vec(&v1).unwrap();
        fs::write(&path, &original).unwrap();
        let mut loaded = RatingStore::load(dir.path()).unwrap();
        assert_eq!(loaded.active().id, new);
        assert_eq!(
            loaded.find(&legacy.id).unwrap().catalog()["gameVersion"],
            "FM24"
        );
        assert_eq!(fs::read(&path).unwrap(), original);
        loaded.activate(hybrid::SYSTEM_ID).unwrap();
        loaded.persist(dir.path()).unwrap();
        assert_eq!(
            RatingStore::load(dir.path()).unwrap().active().id,
            hybrid::SYSTEM_ID
        );
    }
}
