# FM SaveLens 27

A local, read-only Football Manager 27 save reader. Use it to search and filter players, inspect CA/PA, attributes, positions, reputations, and player values, and compare role fit. The app reads your original save and keeps its search index on your computer.

## Run on Windows

Double-click `Start-FM-SaveLens-27.cmd` for browser mode. It starts a local service at http://127.0.0.1:4247. Choose a save and click **Read save**. Use `Stop-FM-SaveLens-27.cmd` to stop the service.

Both the desktop and browser app wait for **Read save** before opening any save, even if its player index is already cached.

The default save folder is the Windows Documents folder under `Sports Interactive\Football Manager 27\games`. Change it in **Settings** if your game saves elsewhere. SaveLens 27 keeps its cache and settings separate from SaveLens 24.

If the browser-mode executable hasn't been built, run these commands from this directory with Node.js 24.14+, Rust (see `rust-toolchain.toml`), and the Windows MSVC build tools installed:

```powershell
npm ci
npm --prefix web ci
npm run build
.\Start-FM-SaveLens-27.cmd
```

For the desktop build, install the Tauri platform prerequisites and run `npm run build:desktop`. On Windows, `npm run tauri -- build --no-bundle` builds the standalone desktop executable without an installer. The Rust service and front end also build on Linux and macOS with their corresponding toolchains.

## Compatibility

- Verified with `fmlens27-test-save.fm` from FM27 27.1.1, which uses internal format **27.0.0+0**. FM24 saves and unknown internal formats are rejected with an explicit error.
- **Asking Price** and **Market Value** show the stored FM27 valuation. The numbers match the FMRTE exports without currency conversion, so no currency symbol is assumed.
- **Weekly Wage** shows base contract pay and can be added as a sortable column or used as a maximum-wage filter. Missing wages are excluded when the cap is active. Click **Read save** again to refresh imports made before wage support.
- **Scouting details** shows height, match sharpness, condition, jadedness, morale, and international statistics when the record layout can be verified. No values are estimated from CA or PA.
- Role ratings default to **FM27 Role Highlights**, with 40 In Possession and 39 Out of Possession profiles. Open a player's **Role ratings** tab to see both highlight tiers. The FM24 models remain available as legacy choices in **Rating systems**. See the [full FM27 role catalog](docs/FM27_ROLE_RATINGS.md).
- **FM-Arena Hybrid Rating (FM27)** is an optional preset that combines the existing FM24 match-test evidence with the FM27 role highlights. See the [hybrid scoring method](docs/FM_ARENA_HYBRID.md).

## Verify

```powershell
npm run build:web
npm test
npm run test:web
$env:FM_SAVELENS_27_FIXTURE_DIR = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Sports Interactive\Football Manager 27\games'
npm run build
npm run test:reference
```

The real-save tests read only the file named `fmlens27-test-save.fm` and are skipped if it isn't available. The application does not read the `players-crosscheck` folder. Those exports are test evidence only.

See [format notes](docs/FORMAT.md) and [validation results](docs/VALIDATION.md). The desktop and web interfaces were ported from [FM SaveLens 24](https://github.com/MSalman5230/FM-SaveLens-24). Not affiliated with Sports Interactive or SEGA.
