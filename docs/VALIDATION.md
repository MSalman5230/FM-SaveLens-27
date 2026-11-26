# FM27 validation

The supplied `fmlens27-test-save.fm` imported on Windows using the default Documents save folder and parser `fm27-rust-2`. The TypeScript reference is `fm27-ts-2`. The save is Zstandard-compressed and its internal format is `27.0.0+0`.

## Result

| Check | Result |
|---|---:|
| In-game date (matches the save summary) | 2026-07-18 |
| Player ability blocks detected | 76,618 |
| Players imported | 76,618 |
| Ambiguous or unbound detected blocks | 0 |
| Players with a verified club link | 60,024 |
| Players with a verified weekly-wage record | 62,063 |
| SHA-256 before and after parsing | Identical |

All seven FMRTE exports matched public ID, name, birth date, primary nation, CA, PA, all three reputations, stored asking price, all 62 attributes, all 14 exported position ratings, height, match sharpness, condition, jadedness, morale, senior and U21 caps and goals, and the full 64-bit preferred-moves mask. The production reader and the reference yielded identical deterministic records and diagnostics across the full database.

The FMRTE exports do not include wages. All 62,063 decoded wages agreed with [the separate fmsave reader](https://github.com/rhiever/fmsave/tree/1bb9403d09bb237d03f2690e302863d154c9c3cb) when joined by verified public player ID, including 4,182 parent deals for players on loan. For example, Jack Grealish's wage is 270,000 per week, not Everton's contribution of 162,000. Kennet Eichhorn's later contract starts after the save's current clock, so his earlier wage of 55 still applies. SaveLens leaves less certain record variants unavailable.

The Windows browser launcher served the app, located the test save without custom settings, imported it and returned Lamine Yamal through player search. His detail endpoint returned 180 CA, 195 PA, 19 dribbling, a stored valuation of 300,000,000 and 33 senior caps. The end-to-end suite also exercised import cancellation, snapshot reuse, stale-save detection, pagination, player filters and invalid save errors on a disposable copy. The desktop executable and browser server were both built in release mode.

## Reproduce

Set `FM_SAVELENS_27_FIXTURE_DIR` to the folder containing the fixture. The private save itself is not in the project. From the project root:

```powershell
npm run build:web
cargo build --release --locked -p fm-savelens-backend --bin fm-savelens-27-server --example parse-save
cargo test --release --locked -p fm-savelens-backend
npm run test:web
npm run test:reference
npm run test:parity -- (Join-Path $env:FM_SAVELENS_27_FIXTURE_DIR 'fmlens27-test-save.fm')
```

The real-save evidence does not establish compatibility with every FM27 build or database. The synthetic suite covers the plain archive branch in addition to Zstandard. Not every club link or optional field was independently checked. Unverified clubs are unavailable, not assumed to be free agents.

The [FM27 ratings](FM27_ROLE_RATINGS.md) have their own validation. All 79 role name/phase pairs match the installed-UI reference, and both highlight tiers and all 119 role/position pairs agree across the screenshot transcriptions. The end-to-end test checks Lamine Yamal's In Possession and Out of Possession scores against the two highlight sets and verifies that legacy-only roles are not accepted by the FM27 preset.
