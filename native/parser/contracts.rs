use super::records::{u16, u32};

const NULL_DATE: u32 = 0x076c0001;
const FIRST_CONTRACT_YEAR: u32 = 1901 * 512;

fn packed_date(bytes: &[u8], at: usize) -> Option<u32> {
    let day = u16(bytes, at) & 511;
    let year = u16(bytes, at + 2);
    ((1900..=2300).contains(&year) && (1..=366).contains(&day))
        .then_some(u32::from(year) * 512 + u32::from(day))
}

fn active_contract_start(
    terms: &[u8],
    at: usize,
    trailer: u32,
    wage: u32,
    today: u32,
) -> Option<u32> {
    let registered = packed_date(terms, at - 19).filter(|&date| date >= FIRST_CONTRACT_YEAR);
    (0..=200.min((at - 66) / 29)).find_map(|clauses| {
        let head = at - 66 - clauses * 29;
        let tagged =
            terms[head..head + 2] == [0, 0] && terms[head + 3] == 3 && u32(terms, head + 4) == 4;
        // Renewed contracts can have a null printed start and a null-date trailer.
        // Accept that variant only with the signature for substantive contract terms.
        if (trailer == NULL_DATE && !tagged)
            || (!tagged && terms[head + 20..head + 28] != [255; 8])
            || u32(terms, head + 42) as usize != clauses
            || (0..clauses).any(|i| terms[head + 46 + i * 29] != 7)
        {
            return None;
        }
        let printed = packed_date(terms, head + 32).filter(|&date| date >= FIRST_CONTRACT_YEAR);
        let start = registered.or(printed)?;
        let end = packed_date(terms, head + 28)?;
        let unpaid_indefinite = wage == 0 && (1900 * 512 + 1..=1900 * 512 + 2).contains(&end);
        (start <= today
            && printed.is_none_or(|date| date <= today)
            && (end >= today || unpaid_indefinite))
            .then_some(start)
    })
}

/// Read the player's base weekly pay, not a loan club's contribution.
/// The registration and its clause list must fit inside the verified player block.
pub(super) fn weekly_wage(
    bytes: &[u8],
    ability: usize,
    person: usize,
    owner: u32,
    today: u32,
) -> Option<u32> {
    let terms = bytes.get(ability.checked_add(84)?..person.checked_sub(15)?)?;
    let mut latest: Option<(u32, u32, Option<u32>)> = None;
    for at in 66..terms.len().saturating_sub(27) {
        if terms[at + 21] != 1
            || terms[at + 23] != 0
            || terms[at + 4] > 2
            || u32(terms, at + 5) != owner
            || u32(terms, at + 13) != 0
            || packed_date(terms, at).is_none()
        {
            continue;
        }
        let team = u32(terms, at + 9);
        let amount = u32(terms, at + 17);
        let trailer = u32(terms, at + 24);
        if !matches!(trailer, u32::MAX | 1 | NULL_DATE)
            || team == 0
            || team == u32::MAX
            || amount == u32::MAX
        {
            continue;
        }
        let Some(start) = active_contract_start(terms, at, trailer, amount, today) else {
            continue;
        };
        match latest {
            Some((other_team, _, _)) if other_team != team => return None,
            Some((_, other_start, other_wage))
                if start == other_start && other_wage != Some(amount) =>
            {
                latest = Some((team, start, None));
            }
            Some((_, other_start, _)) if start <= other_start => {}
            _ => latest = Some((team, start, Some(amount))),
        }
    }
    latest.and_then(|(_, _, wage)| wage)
}

#[cfg(test)]
mod tests {
    use super::*;

    const OWNER: u32 = 123;
    const TODAY: u32 = 2026 * 512 + 200;

    fn record(team: u32, wage: u32, start_day: u16, trailer: u32, clauses: usize) -> Vec<u8> {
        let at = 66 + 29 * clauses;
        let mut data = vec![0; at + 28];
        for (offset, value) in [
            (4, 4),
            (28, (2027 << 16) | 180),
            (32, NULL_DATE),
            (42, clauses as u32),
            (at - 19, (2026 << 16) | u32::from(start_day)),
            (at, NULL_DATE),
            (at + 5, OWNER),
            (at + 9, team),
            (at + 17, wage),
            (at + 24, trailer),
        ] {
            data[offset..offset + 4].copy_from_slice(&value.to_le_bytes());
        }
        data[3] = 3;
        data[at + 21] = 1;
        for i in 0..clauses {
            data[46 + 29 * i] = 7;
        }
        data
    }

    fn read(records: &[Vec<u8>], owner: u32) -> Option<u32> {
        let mut bytes = vec![0; 84];
        for record in records {
            bytes.extend(record);
        }
        bytes.extend([0; 15]);
        weekly_wage(&bytes, 0, bytes.len(), owner, TODAY)
    }

    #[test]
    fn prefers_the_active_renewal_and_ignores_the_loan_contribution_and_future_deal() {
        assert_eq!(
            read(
                &[
                    record(78, 55010, 100, u32::MAX, 0),
                    record(78, 68000, 120, NULL_DATE, 1),
                    record(78, 90000, 219, NULL_DATE, 1),
                    record(92, 0, 150, 0x00ff_ffff, 0),
                ],
                OWNER
            ),
            Some(68000)
        );
        assert_eq!(
            read(
                &[
                    record(78, 55010, 100, 1, 0),
                    record(92, 0, 150, 0x00ff_ffff, 0),
                ],
                OWNER
            ),
            Some(55010)
        );
    }

    #[test]
    fn excludes_malformed_or_ambiguous_terms_but_keeps_confirmed_zero() {
        let unpaid = record(78, 0, 100, u32::MAX, 0);
        assert_eq!(read(std::slice::from_ref(&unpaid), OWNER), Some(0));
        assert_eq!(read(std::slice::from_ref(&unpaid), OWNER + 1), None);
        let mut broken = record(78, 12000, 120, NULL_DATE, 1);
        broken[46] = 6;
        assert_eq!(read(&[broken], OWNER), None);
        assert_eq!(read(&[unpaid, record(92, 12000, 120, 1, 0)], OWNER), None);
        assert_eq!(
            read(
                &[
                    record(78, 12000, 120, 1, 0),
                    record(78, 18000, 120, NULL_DATE, 0)
                ],
                OWNER
            ),
            None
        );
    }
}
