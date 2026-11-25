use super::records::{u16, u32};
use serde::{Deserialize, Serialize};

#[derive(Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ScoutingDetails {
    pub morale: Option<u8>,
    pub match_sharpness: Option<u16>,
    pub jadedness: Option<i16>,
    pub condition: Option<u16>,
    pub height: Option<u16>,
    // A decimal string preserves all 64 bits in the browser.
    pub preferred_moves: Option<String>,
    pub international: Option<International>,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct International {
    pub int_caps: u16,
    pub int_goals: u16,
    pub u21_caps: u8,
    pub u21_goals: u8,
}

/// FM27's stored valuation agrees directly with FMRTE AskingPrice.
pub fn player_value(b: &[u8], ability: usize, person: usize) -> Option<i64> {
    let tail = b.get(ability..person)?;
    let raw = i32::from_le_bytes(tail.get(54..58)?.try_into().ok()?);
    (raw >= 0).then_some(i64::from(raw))
}

pub fn scouting_details(b: &[u8], ability: usize, person: usize) -> ScoutingDetails {
    let Some(tail) = b.get(ability..person) else {
        return ScoutingDetails::default();
    };
    let centesimal = |at: usize| {
        let value = u16::from_le_bytes(tail.get(at..at + 2)?.try_into().ok()?);
        (value <= 10_000).then_some(value)
    };
    let morale = tail.get(58).copied().filter(|v| (1..=20).contains(v));
    let jadedness = tail
        .get(69..71)
        .map(|data| i16::from_le_bytes(data.try_into().unwrap()));
    let height = tail
        .get(82..84)
        .map(|_| u16(tail, 82))
        .filter(|v| (100..=250).contains(v));
    let preferred_moves = tail
        .len()
        .checked_sub(15)
        .filter(|&at| at >= 84 && [2, u16::MAX].contains(&u16(tail, at)))
        .map(|at| u64::from_le_bytes(tail[at + 7..].try_into().unwrap()).to_string());
    ScoutingDetails {
        morale,
        match_sharpness: centesimal(67),
        jadedness,
        condition: centesimal(71),
        height,
        preferred_moves,
        international: international(tail),
    }
}

fn international(tail: &[u8]) -> Option<International> {
    // Optional variable-length block. The sentinel and repeated date anchor
    // it inside the owning player's record. Never choose between two matches.
    let mut found = None;
    for at in 86..=tail.len().min(8192).saturating_sub(14) {
        if tail[at - 11] != 255
            || tail[at - 10] != 0
            || tail[at - 9] & 0x40 == 0
            || tail[at - 6..at] != [0; 6]
            || u32(tail, at + 6) != 0x076c0001
            || u32(tail, at + 10) != u32(tail, 59)
        {
            continue;
        }
        if found.is_some() {
            return None;
        }
        found = Some(International {
            int_caps: u16(tail, at),
            int_goals: u16(tail, at + 2),
            u21_caps: tail[at + 4],
            u21_goals: tail[at + 5],
        });
    }
    found
}
