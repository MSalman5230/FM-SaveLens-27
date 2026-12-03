<p align="center">
  <img src="src-tauri/icons/128x128@2x.png" width="112" height="112" alt="FM SaveLens 27 icon: a mint scouting lens around a football, with a bold 27">
</p>

<h1 align="center">FM SaveLens 27</h1>

<p align="center">
  <b>Scout every player in your Football Manager 27 save, on your own computer.</b><br>
  Read-only · Runs locally · Desktop app or browser
</p>

FM SaveLens 27 reads your FM27 save file and turns it into a searchable player database. Filter players by ability, attributes, position, value and wage, open a full profile, and see how well each player fits every FM27 role. Your save is only read, never changed, and the search index stays on your computer.

## Features

- **Search and filter players** by name, club, nationality, position, age, current and potential ability (CA/PA), attributes, reputation, asking price, market value and weekly wage.
- **Player profiles** show CA/PA, position familiarity and full attribute sheets. A **Scouting details** tab adds height, match sharpness, condition, jadedness, morale and international statistics.
- **FM27 role ratings** cover 79 roles from FM27 Role Highlights (40 in possession, 39 out of possession) across 119 role and position combinations.
- **FM-Arena Hybrid Rating** is an optional preset that combines FM24 match-test evidence with the FM27 role highlights.
- **Only verified data** is shown. Scouting values appear only where the record layout has been checked, and nothing is estimated from CA or PA.
- **Two ways to run it**: a Tauri desktop app, or a local web app in your browser.

## Quick start (Windows)

1. Double-click `Start-FM-SaveLens-27.cmd`. It starts a local service and opens **http://127.0.0.1:4247** in your browser.
2. Choose a save and click **Read save**.
3. When you're finished, run `Stop-FM-SaveLens-27.cmd` to stop the service.

SaveLens looks for saves in `Documents\Sports Interactive\Football Manager 27\games`. If your saves are somewhere else, change the folder in **Settings**.

> [!NOTE]
> The app never opens a save until you click **Read save**, even when that save's player index is already cached. SaveLens 27 keeps its cache and settings separate from FM SaveLens 24.

## Build from source

You need **Node.js 24.14+**, **Rust** (the version is pinned in `rust-toolchain.toml`) and, on Windows, the **MSVC build tools**.

```powershell
npm ci
npm --prefix web ci
npm run build                 # builds the web interface and the Rust service
.\Start-FM-SaveLens-27.cmd
```

To build the desktop app, first install the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/):

| Build | Command |
| --- | --- |
| Desktop app with installer | `npm run build:desktop` |
| Standalone Windows `.exe`, no installer | `npm run tauri -- build --no-bundle` |

The Rust service and the web interface also build on Linux and macOS with their usual toolchains.

## Compatibility

| Area | Details |
| --- | --- |
| Game version | Verified with FM27 27.1.1, which uses internal save format **27.0.0+0**. |
| Other saves | FM24 saves and unknown formats are rejected with a clear error message. |
| Asking price and market value | Shows the valuation stored in the save. Values match FMRTE exports without currency conversion, so no currency symbol is assumed. |
| Weekly wage | Shows base contract pay. Add it as a sortable column or use it as a maximum-wage filter. Players without a wage are excluded while the cap is on. Click **Read save** again to refresh saves imported before wage support was added. |
| Role ratings | FM27 Role Highlights are the default. The older FM24 models remain available as legacy choices in **Rating systems**. |

## How it works

```mermaid
flowchart LR
    A[FM27 save file] -->|read-only| B[Rust parser]
    B --> C[(Local player index)]
    C --> D[Local Rust service]
    D --> E[React interface<br>desktop app or browser]
```

| Part | Technology |
| --- | --- |
| Save parsing and local service | Rust |
| Interface | React 19, Tailwind CSS 4, shadcn/ui, Vite |
| Desktop app | Tauri 2 |
| Releases | release-please |

## Testing

```powershell
npm run build:web
npm test                      # Rust backend tests
npm run test:web              # front-end tests
$env:FM_SAVELENS_27_FIXTURE_DIR = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Sports Interactive\Football Manager 27\games'
npm run build
npm run test:reference        # checks against a real FM27 save
```

The real-save tests read only a file named `fmlens27-test-save.fm` and are skipped if it isn't there. The `players-crosscheck` exports are test evidence only; the app never reads that folder.

## Documentation

- [Save format notes](docs/FORMAT.md): how the FM27 save is read
- [Validation results](docs/VALIDATION.md): how the parsed data was checked
- [FM27 role catalog](docs/FM27_ROLE_RATINGS.md): every FM27 role highlight
- [FM-Arena Hybrid Rating](docs/FM_ARENA_HYBRID.md): how the hybrid score is calculated
- [Custom rating systems](docs/RATING_SYSTEMS.md): weighted rating presets
- [Position filters](docs/POSITION_FILTERS.md): how position filtering works

## Credits

The desktop and web interfaces were ported from [FM SaveLens 24](https://github.com/MSalman5230/FM-SaveLens-24). Not affiliated with Sports Interactive or SEGA.
