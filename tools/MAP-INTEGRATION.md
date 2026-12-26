# Narita map and search · 成田地图与搜索 · 成田地図と検索

Only the five existing public destinations are exported. Edit point objects in
`sites-v23/scripts/map/narita.tmj` in Tiled. From sites-v23 run
`node scripts/map/compile.mjs --write`, review the generated coordinates and
background revision, then run `node scripts/map/compile.mjs` and `npm test`.
No Tiled editor, tileset or project JSON is shipped to the browser.

| Module | Trigger | Limit and fallback |
|---|---|---|
| Fuse.js | Zero exact hits, single 3–32 character nonnumeric term, 180 ms delay | Five title suggestions at most. No archived, finance, internal or linked rows. Existing exact search still works if the import fails. |
| Dexie | Background decoded | One 640×480 public preview, max 240000 data URL characters, keyed by image revision. On offline image failure try preview, otherwise keep five cards. No personal data or draft migration. |
| PixiJS | Map rain or snow with motion enabled | Transparent 320×240 surface, 32 drops, 80 ms interval. Page hidden pauses. Reduced motion, effects off, or missing WebGL2 leaves the static map. |
| Howler | Map open and button sounds enabled | Local 30 ms noise burst only on zoom controls. The previous tap remains the fallback if not ready. No player or soundtrack replacement. |

Browser check from repository root, using the isolated browser-lab from #215
or an equivalent temporary install of Playwright 1.66.1 and esbuild 0.25.12.
Prepare Chromium/WebKit and OS libraries ahead of time. CHROME_BIN may select a
local Chromium executable.

```sh
export NODE_PATH="$PWD/tools/browser-lab/node_modules"
node tools/map-browser.cjs
BROWSER=webkit node tools/map-browser.cjs
```

The harness mounts real map/search components and the tick module with synthetic
records, local artwork and mocked surroundings. It forces an image miss while
offline, even if WebKit kept the decoded original. A play ID is not proof of
audible output. Check iPhone interruption/resume, battery, frame pacing and cold
offline starts independently. This is not a full offline mode or a save backup.

中文：仅地图与搜索增量。用 Tiled 修改五个点位后在应用目录执行上方生成和校验命令。
仅缓存公开底图缩略图，离线时仍需页面及代码可用。关闭动效或声音时沿用静态地图或静音。
真机听感、耗电和断网冷启动仍需实测。

日本語：既存の地図と検索だけを拡張。Tiled で地点を編集した後は上記の生成と検証を実行。
保存するのは公開地図の縮小画像のみ。オフライン時も画面とコードが必要です。
実機の音声復帰、消費電力、オフライン起動は別途確認してください。
