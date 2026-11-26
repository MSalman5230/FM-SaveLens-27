# FM27 reader format

The Rust reader under `native/parser` ships with the app. The TypeScript reference under `tests/reference/parser` enables deterministic parity checks. Both parse the save itself. Neither needs a running game or FMRTE.

## Archive and date

The outer FMF header is 26 bytes. It begins with `02 01 66 6d 66 2e 08`. The little-endian pointer at +9, adjusted by +9, locates the nested Zstandard index. Manifest entries give member names, offsets, compressed sizes and plain sizes. Compression byte +25 is 0 for plain or 3 for Zstandard. Bounds and decompressed sizes are checked, and only `game_info.dat` and `game_db.dat` are loaded.

The reader gates on internal version `27.0.0+0` at `game_info.dat[12..20]`. In `game_db.dat`, the current simulation date is the one-based day of year masked with 511 at +50 and the little-endian year at +52. This agrees with the save summary. The reader falls back to +30/+32 for older headers without a valid clock at +50. The earlier date can be several months ahead of the simulation clock, so it must not override a valid clock when evaluating contracts.

## Players and ownership

Three separately counted pools contain first names, surnames and common names. Entries contain a contiguous ID and a counted UTF-8 string, not a fixed absolute offset. A verified name record has ID references at +0, +5 and +10 and a counted full name at +15. A common name is used for display when it agrees with the first name. The third reference alone is not sufficient because it can represent a second surname. Literal tabs in inline names are rendered as spaces.

Relative to the end of the full-name string, birth day and year are at +0 and +2, primary nation ordinal at +14, and personality at +22 through +29. Tagged person relationships begin at +40 after a presence byte and count at +38/+39. Only validated nationality relationship types are used. The inherited country label catalog matches the seven supplied players' primary nations.

The reader resolves the ascending person entity sequence independently. A preceding ability block must be the only candidate in that person's interval and its previous entity ID plus one must equal the person ID. The previous entity's public/source UIDs in the ability section are not the player UID. The reader uses the UID from the attached person identity.

## Ability block

Offsets below are relative to the first of 54 technical, mental, physical, goalkeeping, hidden and foot bytes. Integers are little-endian.

| Offset | Field |
|---:|---|
| -58, -54, -50 | Previous entity ID, public UID and source UID |
| -46 | Player block tag, 2 or 3 |
| -45, -43, -41 | Home, current and world reputation, u16, 0–10,000 |
| -39, -37 | Current ability and potential ability, u16, 1–200 |
| -23 | Team reference, u32, one-based ordinal |
| -15 through -1 | 15 position familiarity bytes, 1–20 |
| 0 through +53 | 54 raw attributes, 1–100 |
| +54 | Stored valuation, i32. Zero is valid and negative is unavailable |
| +58 | Morale, u8, 1–20 |
| +67, +69, +71 | Match sharpness (u16), jadedness (i16) and condition (u16) |
| +82 | Height (u16, cm) |

The 54 ratings display as raw ÷ 5 rounded to the nearest integer and clamped to 1–20. The eight personality bytes in the name record are already on the 1–20 scale. All 62 names and indices are in `native/parser/attributes.json`. FMRTE exports 14 of the 15 positions, excluding Sweeper.

The four international totals are **u16 senior caps, u16 senior goals, u8 U21 caps, u8 U21 goals**. The optional, variable-length region before the name record is identified by its prefix, sentinel date and a date repeated from ability +59. A missing or non-unique signature yields null. The preferred-moves bitmask is an unsigned 64-bit value immediately before the name record, when its type tag validates. The detail API returns it as a decimal string to preserve precision.

Raw valuation is returned as both `askingPrice` and `marketValue`. Applying the FM24 euro conversion does not match the FM27 exports. The amount has no asserted currency or separate negotiated price. Reputations and valuations are sortable and nulls sort last.

## Weekly wage

The base weekly contract wage is a little-endian u32 at +17 from the registration's date marker. The player entity ID at +5 must match the already-verified owner, and the terms and registration must both fit before that player's name block. The contract's end date and the variable number of 29-byte event rows locate its terms. The most recent active renewal at the same team wins. Future or expired agreements and separate borrowing-club wage contributions do not count. For loans, the parent contract supplies the wage. Unknown and ambiguous amounts are null rather than zero. No currency conversion is applied.

The registration and terms layout was cross-checked against [fmsave's contract reader](https://github.com/rhiever/fmsave/blob/1bb9403d09bb237d03f2690e302863d154c9c3cb/src/fmsave/readers/contracts.py) and [fm-open-scout's format notes](https://github.com/YanivGabay/fm-open-scout/blob/f526f4a4fe839296b7a9a47437ba5632b21b2802/FORMAT.md#46-contracts-wages-transfers-contractsrs).

## Clubs and boundaries

Clubs and teams retain the structural signatures used in the original reader. Team reference and validated roster membership link players to clubs. Players with no verified club retain a null club. Some reserve and affiliate layouts are not resolved, so null does not assert that the game considers a player a free agent.

Shirt number and appearance enums are not exposed. The observed name tails have skin colour at +8 and matching hair length and hair colour codes at +7/+6, but only the values present in these exports have been compared. FMRTE's derived ActualRating, PotentialRating and RCA are not the app's role ratings. The [FM27 highlight catalog and SaveLens scoring model](FM27_ROLE_RATINGS.md) use separate evidence from the save parser.

The snapshot fingerprint includes source path, size, modification time and parser version. The app writes its snapshot, never the save. Unknown versions, invalid archive bounds or missing tables fail explicitly.
