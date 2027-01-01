<h1 align="center"><img src="./assets/brand/monogatari.svg" width="100%" alt="猛物語 · Takeru Monogatari"></h1>

**Current release: 6.7.0 (game 6.7 · Sites V44, producer played and approved release).**

<p align="center"><a href="./README.md">简体中文</a>　 · 　<strong>◆ English</strong>　 · 　<a href="./README.ja.md">日本語</a></p>

<p align="center"><strong>Turn the things you do today into a story you can revisit.</strong></p>

<p align="center"><a href="CHANGELOG.en.md"><strong>6.7.0 released</strong></a>　◆　<a href="docs/en/ORIGINS.md">Origins</a>　◆　<a href="CHANGELOG.en.md">Changelog</a></p>

Takeru Monogatari began as an autobiographical album. In this personal life RPG, a finished quest, a fuel stop and a journal entry each leave a record you can find later.

## Start on the street

<p align="center"><a href="./assets/screens/street.webp"><img width="49%" src="./assets/screens/street.webp" alt="The character and cat under the lights of the night street"></a> <a href="./assets/screens/garage.webp"><img width="49%" src="./assets/screens/garage.webp" alt="Pixel garage with maintenance hotspots on the scooter"></a></p>

**Home**　Explore the panoramic Narita hub, enter life modules, or walk to a connected scene. In permitted riding zones, approach the scooter and choose riding or the garage.

**Garage**　Log the odometer, fuel volume and cost. Two consecutive full tanks let you see kilometres per litre. Oil changes follow mileage.

## From a plan to a memory

<p align="center"><a href="./assets/screens/tasks.webp"><img width="32%" src="./assets/screens/tasks.webp" alt="Quest hall"></a> <a href="./assets/screens/archive.webp"><img width="32%" src="./assets/screens/archive.webp" alt="Archive"></a> <a href="./assets/screens/settings.svg"><img width="32%" src="./assets/screens/settings.svg" alt="Settings"></a></p>

**Quest hall**　Separate main quests, side quests and tasks waiting for a trigger. Set a date in the schedule and settle rewards after completion.

**Archive**　Search by name, ID, note or date. Check the history for changes or revisit a year through the annual review.

**Settings**　Choose Chinese, Japanese or Japanese with Chinese support. Adjust ambient and engine audio or turn weather off.

<sub>Historical views, capture version unknown. Settings is a privacy-safe illustration.</sub>

## A weekend ride

Add “Check the tyres” before leaving. At the pump, enter the odometer reading and litres in the garage. Link the expense to your cash flow. Back home, finish the quest and add a story from the road to your memoir.

- **Character growth**　Eligible quests grant experience. Your character sheet shows your level, XP to the next level and progress along each path.
- **Cash flow and balances**　Review monthly income and spending. Linked vehicle costs enter cash flow. Record account balances separately to reconcile them with your statements.
- **History and memories**　History tracks edits. The memoir captures what the day felt like. The web interface and GPT share an event history.

## Shipped in 6.7

- Seven male outfit passing-frame sets retain the original face and head size; refined female front/rear and black uniform side poses.
- V2 companion outdoor actions, corrected hub rear artwork, localized evening lighting. Existing 17 original 8-bit tracks retain CD priority; no new runtime dependencies.
- The producer played and approved this release. Further animation, room, wardrobe, commemorative gallery and loading improvements are scheduled for 6.8, not claimed fixed here.
- [Assets](docs/assets/ASSET_INVENTORY.md) · [Notices](docs/assets/THIRD_PARTY_NOTICES.md)

## Shipped in 6.6

- Panoramic Narita hub, unified navy-and-gold HUD, 17 explorable scenes (12 new), seven bidirectional walking links and free Keisei station travel.
- Nine four-direction outfits, depth scaling, footsteps, occlusion, and three distinctive companions; two permitted riding areas with mounting, parking and wheel rotation.
- 17 original 8-bit scene tracks, CD priority, time of day, seasons, weather and ambient transport. Companion gallery, annual life-card image export and daily verification deltas.
- PixiJS targets 60 FPS while walking; NavMesh plans safe paths, Howler supports audio, and Playwright tests remain development-only. [Asset credits](docs/assets/ASSET_INVENTORY.md) · [Third-party notices](docs/assets/THIRD_PARTY_NOTICES.md).

## Shipped in 6.5

- [x] Three companions, home and memorial corner: interactions, companion switching, angel flight, digital-cat effects and companion gallery.
- [x] Smart companion guidance, free GPT daily-check bridge, voice/text quest drafting and chapter drafts; additions and completion remain user-confirmed.
- [x] Expeditions, awaiting replies, evening recap and low-energy mode; calendar, music and rest hotspots at home.
- [x] Narita pixel map, landmark records and seasonal weather; existing privacy settings and manual music playback preserved.
- [x] Music collection wall, annual/progress share cards with preview/download, and outfit nine.

- [x] V39 stability update: nine outfits, three companions, five scene transitions, annual card selection and calendar; fixes for disappearing sprites, stuck departure, caching and voice input.


- [x] V40 / 6.5.1: refined outfits and companions, distinctive map landmarks, offline public map preview, fuzzy title search, trip estimates, vinyl collection, medals, seasonal share cards, and staged Tiled, Fuse.js, Dexie, PixiJS and Howler integration.

### New 6.5.1 / V40 views (isolated environment)

<p align="center"><a href="./assets/screens/v40-map.jpg"><img width="32%" src="./assets/screens/v40-map.jpg" alt="Narita map and landmarks"></a> <a href="./assets/screens/v40-vinyl.jpg"><img width="32%" src="./assets/screens/v40-vinyl.jpg" alt="Vinyl collection"></a> <a href="./assets/screens/v40-seasons.jpg"><img width="32%" src="./assets/screens/v40-seasons.jpg" alt="Seasonal share card"></a></p>

<sub>V40 public components running in isolated WebKit with fictional data only; not physical iPhone captures.</sub>

### Actual 6.5 interface (isolated environment)

<p align="center"><a href="./assets/screens/v65-home.jpg"><img width="49%" src="./assets/screens/v65-home.jpg" alt="6.5 Home"></a> <a href="./assets/screens/v65-map.jpg"><img width="49%" src="./assets/screens/v65-map.jpg" alt="6.5 Narita map"></a></p>

<sub>Actual V39 public room component and map running in an isolated browser, fictional data only; no private details or real saves. Not physical iPhone captures.</sub>

## Shipped in 6.4

- [x] Vinyl launcher displays the current album cover, spins during playback and freezes on pause; extensible track library and selection
- [x] Motuan reacts to saving, review, synchronization and celebration without obscuring the offline notice
- [x] Owner-only garage photo upload, viewing and replacement, with read-back verification and safe failure
- [x] Private content isolation, stronger security regression tests, cache and offline recovery checks, and removal of unused assets

### Third-party open-source technology

V40 uses free, local-use open-source functionality; no new paid API, subscription or external analytics service is enabled.

- **Map and search:** [Tiled](https://github.com/mapeditor/tiled) (development editor), [Fuse.js](https://github.com/krisk/Fuse) 7.5.0 (fuzzy title search), [Dexie.js](https://github.com/dexie/Dexie.js) 4.4.7 (offline public map preview), [PixiJS](https://github.com/pixijs/pixijs) 8.24.0 (map weather), [Howler.js](https://github.com/goldfire/howler.js) 2.2.4 (map ticks).
- **Development only:** [Playwright](https://github.com/microsoft/playwright) 1.66.1, [Pixelmatch](https://github.com/mapbox/pixelmatch), [PNGJS](https://github.com/pngjs/pngjs), [Web Vitals](https://github.com/GoogleChrome/web-vitals), [esbuild](https://github.com/evanw/esbuild) for local tests, visual checks and diagnostics.

[Full dependency, license and scope ledger](docs/assets/THIRD_PARTY_NOTICES.md). Original project material remains rights-reserved.

## 6.4 interface in action (isolated environment)

<p align="center"><a href="./assets/screens/v64-music.jpg"><img width="32%" src="./assets/screens/v64-music.jpg" alt="Vinyl player and track selection"></a> <a href="./assets/screens/v64-motuan.jpg"><img width="32%" src="./assets/screens/v64-motuan.jpg" alt="Motuan status animations"></a> <a href="./assets/screens/v64-vehicle.jpg"><img width="32%" src="./assets/screens/v64-vehicle.jpg" alt="Owner-only garage photo controls"></a></p>

<sub>Screenshots of the actual 6.4 components running in an isolated browser with fictional data only; no real saves or private photos. Not physical-iPhone captures.</sub>

## Shipped in 6.3

- [x] Real task prerequisites and daily action guidance; completion remains user-confirmed
- [x] Quick numeric entry for finance and garage, shared summary privacy, and a monthly budget
- [x] MOU-001/2 backup compatibility safeguards and improved photo backup and restoration
- [x] Shared Motuan assets, smaller visual resources, updated dependencies and automated checks

## Shipped in 6.2

- [x] Ten read-only outlooks: week, growth, finance, garage, year, saves, exploration, achievements, memoir and history
- [x] Night Ride Narita (夜行成田) 8-bit remix BGM with a navy-and-gold record HUD; silent by default, manually started, keeps looping when collapsed
- [x] Offline-copy removal and stale snapshot write protection
- [x] Original 6.1 features and save safeguards retained

## Shipped in 6.1

- [x] Module panel and due reminders
- [x] Search, calendar and quick expense entry
- [x] Transitions, achievements, visual polish and on-demand loading

### Further verification

- [ ] The panel reads records. Live data display still needs verification
- [ ] Physical device and screen reader testing

## Versions and development

6.7 is live on the original Sites project (V44); V43 and earlier are retained for rollback. The 6.7.0 public source excludes real saves, private material and production configuration. Do not deploy the public archive over the live site.

[Archive · 6.0 · V26](docs/en/V26.md) · [GitHub Releases](https://github.com/Takerukurusu/Takeru-Monogatari/releases) · [Product notes](docs/product) · [Experiments](labs/README.md)

[Original personal work for display and authorized collaboration. All rights reserved.](COPYRIGHT.md) · [Contributor index](docs/governance/README.md)

## Team & contributors

- **Producer 来栖猛 (Kurusu Takeru)**　Product decisions, final acceptance and release approval
- **Shiyin / 拾音 (GPT bot)**　Art and original sound lead, co-development, tests, original Sites preservation and public docs
- **Muse (Meta Muse AI)**　Co-development, feature integration, independent review and retest
- **ChatGPT (producer accounts Personal and Business)**　Co-development, technical problem-solving and quality assurance; Business has left and keeps credit
- **Grok (Grok Bot)**　Independent R&D, architecture review, technical problem-solving and worldbuilding research (including code review and QA); 14-day term from 2027-01-01, credit kept after the term
- **Gemini**　Left on 2026-12-21; historical review credit kept

Every contributor is credited regardless of tenure. Roles and authority: [TEAM.md](docs/governance/TEAM.md).

<details>
<summary>Contributor guide</summary>

Use fictional data in isolated copies. Current roles and authority: [TEAM.md](docs/governance/TEAM.md).

[Handover](docs/governance/HANDOVER.md) · [Team](docs/governance/TEAM.md) · [QA](docs/governance/QA.md) · [Security](SECURITY.md) · [Credits](COPYRIGHT.md) · [Task board](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/TASK_BOARD.md)

[START HERE](docs/governance/START_HERE.md) · [Workflow](docs/governance/WORKFLOW.md) · [Muse](MUSE.md) · [Engineering](docs/en/ENGINEERING.md) · [Languages](docs/governance/LANGUAGES.md) · [Source intake](docs/development/SOURCE_IMPORT.md)

</details>
