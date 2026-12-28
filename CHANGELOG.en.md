# Changelog

[简体中文](CHANGELOG.md) · **English** · [日本語](CHANGELOG.ja.md)

## 6.7.0 · Sites V44 · 2026-12-29

- Seven male outfit walking transitions preserve the original head and face dimensions; refined female front/rear and black uniform side poses; V2 companion outdoor actions, corrected hub rear art, localized night lighting.
- 105/105 regression suites, TypeScript, production build, real WebKit at three widths, seven gait checks, daily verification, audio looping/switching passed. Producer played on iPhone and approved publication; remaining feedback is slated for 6.8.
- Existing 17 original 8-bit scene tracks unchanged; no new runtime dependencies. Zero fixture privacy matches in 265 public candidate client files. Public source excludes actual saves, private configuration and keys. V43 retained for rollback.
- [Asset credits](docs/assets/ASSET_INVENTORY.md) · [Notices](docs/assets/THIRD_PARTY_NOTICES.md)

## 6.6.0 · Sites V43 · 2026-12-28

- Implemented 18 approved packages: Narita hub, 12 new scenes (17 total), seven two-way walk links, nine four-direction outfits, companions, two riding zones, rotating wheels, environment, 17 original 8-bit tracks, companion gallery, annual image cards and daily verification deltas.
- V42 repairs blur, bottom band and hub overlap; V43 adds safe portals and a 60 FPS walking render target (not a device measurement).
- V41 passed 99/99 regression suites, 51/51 scene-width walks, 36/36 outfit directions and 6/6 ride-width checks. V42/V43 targeted simulated checks and builds passed. Producer confirmed physical iPhone acceptance and release authorization on 2026-12-28 01:27 JST.
- NavMesh 2.3.1 (MIT), PixiJS 8.24.0, Howler 2.2.4; Playwright and Pixelmatch development-only. [Notices](docs/assets/THIRD_PARTY_NOTICES.md) · [Asset credits](docs/assets/ASSET_INVENTORY.md).
- No real saves, private material, keys or production bindings in public source. V42/V41/V40 retained for rollback.
- Final public-source rebuild: 100/100 regression suites, TypeScript and production build passed; lint 0 errors/3 existing warnings; 251 client files with zero fixture privacy matches.


## 6.5.1 · Sites V40 · 2026-12-26

### Features and art
- Five Narita landmarks: Tiled landmark data, Fuse.js fallback title search, Dexie offline public map preview, PixiJS map precipitation, and Howler zoom ticks; existing DOM controls, music player and privacy boundaries remain.
- Garage trip estimates, earlier-year memoir browsing, pixel record and scene icons, vinyl collection wall, medal gallery, seasonal reviews and share cards.
- Refined nine outfits, independent crouch poses, umbrellas, riding helmet, scene lighting and companion grounding; richer room book, steam and music indicators.

### Fixes and quality
- Fixed map tap handling, asset retry, audio interruption recovery and draft safeguards; offline map preview recovers after a failed online image and retains camera/zoom when the full image returns.
- Nine pinned dependency upgrades; local visual comparison and quality observations. Business's reusable QA and technology experiments have been transferred; historical branches are retained.

### Release and verification
- Original Sites V40 published and accepted by the producer on iPhone on December 26. V39 remains available for rollback. Public source [ce246676](https://github.com/Takerukurusu/Takeru-Monogatari/commit/ce246676c4debc3e400fc18627b7c9adc17ea97f).
- 88/88 regression and 23/23 Business QA tests, independent review, main CI, public/private builds and WebKit map and technology pilots passed; all 124 client files match by content, zero privacy scan hits. No real save was read or written. Device audio, frame pacing, memory, battery, cold offline starts, screen reader and live concurrency were not measured separately.
- The RC ZIP contains the exact accepted public source, without production private settings, real saves or credentials.

## 6.5 · V39 stability update · 2026-12-26

- Additional walking, petting/crouching, idle and rain poses for nine outfits; refined pixel umbrella, scale, edges and facing. More rest and interaction animations for the three companions; companion choice preserved.
- Five Narita scenes switch within the game; refined pixel map, room calendar and unified HUD. Improved annual life-story selection/export and mobile voice-input timeout and cleanup.
- Fixed intermittent disappearance of characters and vehicles and stuck departures: per-asset decoding, last successful resource, monotonically increasing retry URLs, timeouts and stale callback isolation. Cache v65-2, no broader caching scope.
- Original Sites V39 published successfully and accepted by the producer on iPhone on December 26; V38 remains the code rollback point. Six isolated regression tests, typecheck, lint (zero errors), build and client privacy scan passed. No production save, access or storage changes; screen reader and production concurrency remain unverified.

## 6.5 · Sites V36 · 2026-12-24

### Fixes and quality
- Map visits now stay inside the running game instead of reloading the page; the music player keeps a single instance and the landmark panel returns to the game (#186).
- Companion animation, ninth-outfit grounding and a unified HUD (#188).

### Release and verification
- Producer approved; Sites V36 was published, with V35 retained for rollback. Public source [20ab5ebc](https://github.com/Takerukurusu/Takeru-Monogatari/commit/20ab5ebc97c32a67697cca4fa4059516e6094065).
- Independent review and CI passed. Physical iPhone, screen-reader and live concurrency checks remain unverified; simulation is not device acceptance. The real save was not read or written.

## 6.5 · Sites V35 · 2026-12-24

### Features
- Three companions, home and memorial corner: interactions, companion switching, angel flight, digital-cat effects and companion gallery.
- Smart companion guidance, free GPT daily-check bridge, voice/text quest drafting and chapter drafts; additions and completion remain user-confirmed.
- Expeditions, awaiting replies, evening recap and low-energy mode; calendar, music and rest hotspots at home.
- Narita pixel map, landmark records and seasonal weather; existing privacy settings and manual music playback preserved.
- Music collection wall, annual/progress share cards with preview/download, and outfit nine.

### Fixes and quality
- Fix narrow-map page overflow, overlapping entry buttons, weather preference initialization and stale playback races.
- Stable voice-draft IDs, retention on failure and duplicate protection; share cards exclude financial totals by default and warn about editable text.
- Update pinned dependencies and strengthen public build asset scanning. Preserve data format, identity, storage bindings and quest settlement rules.

### Release and verification
- Producer approved; original Sites V35 published; V34 code rollback retained. Final public source [3976e217](https://github.com/Takerukurusu/Takeru-Monogatari/commit/3976e2170f31d4e1537f605da79c069b395362c7)。
- 67/67 regression suites, CI, both builds, 15/15 simulated access gates, 80/80 client files and 57/57 public assets matched; browser map 44px cells and landmark shortcut passed. Fictional recovery validated. No live save read/write; physical iPhone, screen reader and production concurrency remain pending.

## 6.4 · Sites V34 · 2026-12-24

### New
- Rotating vinyl cover, track selection, synchronized play/pause state and an extensible music library.
- Motuan reacts to saving, review, synchronization and celebration, respecting reduced motion.
- Owner-only vehicle photo upload, viewing and replacement, with verified read-back and a separate photo download.

### Fixes and quality
- Prevent stale asynchronous audio from interrupting a new track; remove duplicate idle Motuan and offline notice overlap.
- Isolate private content, remove the old public photo route, and strengthen owner-gate regression tests. Existing saves, offline recovery and reward rules remain.
- Remove 12 unreferenced assets (about 7.19 MB); align version labels and PWA cache. The brand banner no longer embeds a version number.

### Release and verification
- Published on the original Sites project with producer approval; V33 is the rollback point. Public fixture source: [669f6c58](https://github.com/Takerukurusu/Takeru-Monogatari/commit/669f6c584b03fc3b2ab1246ebd8d0e789b509a96).
- Isolated build, TypeScript, cross-review, CI and 161/161 simulated HTTP checks passed, including fictional saves, reconnect, recovery, photo replacement and non-owner denial. The private-build client and public fixture matched 65/65 files. No real save was accessed or written.
- Physical iPhone, screen-reader and live concurrency checks are not fully verified. Simulation is not device acceptance. The 6.5 AI and dependency upgrades are excluded.

## 6.3 · Sites V32 · 2026-12-23

- Practical improvements: real task prerequisites, today's actions, faster numeric entry, shared summary privacy and a monthly budget; no new automatic rewards.
- MOU-001/2 backup compatibility safeguards, offline reader fixes and safe photo ID generation; existing save and authentication boundaries retained.
- Shared Motuan assets, smaller static images, dependency updates and automated GitHub Actions checks.
- Published on the original Sites project with producer approval; V31 remains the rollback point. Public-safe source baseline: [8e53d594](https://github.com/Takerukurusu/Takeru-Monogatari/commit/8e53d5949b259515544c0a2f2b5e2ea5a0357a14). Do not overwrite the live project with the public repository.
- Isolated release candidate: 67/67 targeted tests, TypeScript, ESLint, build and full fictional D1/R2 photo backup/restore passed. The producer confirmed the live 6.3 title. Full iPhone interaction, screen reader and live concurrency checks remain pending. V31 cannot import new MOU-001/2 backups. [Release receipt](https://github.com/Takerukurusu/Takeru-Monogatari/issues/14#issuecomment-7977798244)

## 6.2 · Sites V31 · 2026-12-22

- Compact navy-and-gold record HUD. Collapsed by default; expand for cover, title, play, pause and stop. Collapsing keeps playback running.
- Player UI and styles only. The audio controller, storage logic and identity bindings are unchanged. Isolated browser interactions and 9/9 music regression tests passed; TypeScript/build passed; ESLint zero errors and zero warnings.
- Successfully published on the original Sites project, with V30 retained for rollback. Physical iPhone and screen reader verification remain pending.

## 6.2 · Sites V30 · 2026-12-22

- Ten read-only outlooks, the Night Ride Narita 8-bit remix BGM (off by default, looping), and protection against offline-copy deletion and stale writes.
- The original Sites V29 was updated by a delta, preserving its existing features, identity, storage bindings and rollback point. Publication succeeded; no live save was read or edited by the release operator.
- Isolated candidate and final regression gates: 37/37 test files passed. Independent QA17: eight scenarios passed. TypeScript and build passed; ESLint: zero errors, one image warning. Physical iPhone, screen reader and ongoing operation verification are pending.
- [PR #113](https://github.com/Takerukurusu/Takeru-Monogatari/pull/113) is an unmerged development candidate, not the exact live Sites source. See the [Chinese release record](CHANGELOG.md) and [Team](docs/governance/TEAM.md).

## 6.1 · Sites V29 · Release note date 2026-12-22

- Module panel and due reminders
- Search, calendar and quick expense entry
- Transitions, achievements, visual polish and on-demand loading
- Isolated regression tests passed 174/174. ESLint reported zero errors and zero warnings. Physical device and screen reader checks are pending.

## 6.0 · Sites V28 · 2026-12-21

- Improved saving on weak connections and edit conflict handling. Completed code quality fixes.

## 2026-12-21 · [猛物語 6.0 · V26](docs/en/V26.md)

Browse history in pages and look up the previous value of a record. Offline indicators show when to reconnect and refresh. Static assets can fall back to the network if the cache fails.

## 2026-12-21 · Shared development 1.0

Added a shared task ledger, path reservations, revision and dependency checks, independent review and handoffs. Live V26 is unchanged.

[协作中心 / Team hub / 共同開発](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/PROJECT_STATUS.md) · [任务 / Tasks / 作業](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/TASK_BOARD.md) · [协议 / Protocol / 手順](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/AI_PROTOCOL.md)

## Historical candidate · unreleased at the time

The candidate integrates owner checks and snapshot readback alongside read diagnostics and revision hints. Release remains on hold pending identity mapping and build inspection. Added collaboration guides and engineering, QA and PR templates. [QA](docs/governance/QA.md)

## Sites v24 · 2026-12-21

Personal released the English name correction with both icon URL sets. Product version remains 6.0.

## lab-v0.3.0-alpha · 2026-12-21

Improved ZIP screening, corrected baselines and paths, added visual asset, font, notice and source comparison templates, and documented the lab environment, contributions and tests.

## 2026-12-21 · Repository integration

Moved experiments to labs and added handover notes, safety guidance, credits, issue templates and offline checks.

## Documentation · 2026-12-21

Linked three language editions and adopted a language policy by document type. Archived the handover, aligned five HUD colors and prepared a source intake checklist.

## v0.2.1-alpha · M01.1

Added pixel icons, a progress meter, collapsible groups and bottom navigation.

## v0.2.0-alpha · M01

Added native DOM components and scoped styles.

## v0.1.0-alpha · M00

Introduced the module registry, in-memory fixtures and isolated tests.

[Detailed notes · Chinese](labs/CHANGELOG.md) · [English](./README.en.md)
