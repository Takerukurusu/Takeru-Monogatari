# 猛物語 · Isolated pilots · 隔離検証

开发专用。五项试验均不接入游戏。仅使用虚构数据、临时浏览器上下文和一秒静音。请勿导入正式存档。地图坐标只读比对，绝不回写。
Development only. No app imports these experiments. Synthetic data, disposable browser contexts, one second of silence and read-only map comparison. Never supply real saves.
開発専用。架空データ、一時ブラウザー、1秒の無音だけを使用します。実際のセーブは使用禁止。地図の比較結果は書き戻しません。

From the repo root / 仓库根目录 / リポジトリのルートで

```sh
npm ci --prefix tools/browser-lab --ignore-scripts --no-audit --no-fund
npm ci --prefix tools/tech-lab --ignore-scripts --no-audit --no-fund
tools/browser-lab/node_modules/.bin/playwright install chromium webkit
node tools/tech-lab/check.cjs
BROWSER=webkit node tools/tech-lab/check.cjs
```

CHROME_BIN may point to an existing Chromium executable. Install browser system libraries separately if needed. For a Tiled editor round trip, use a fresh temporary output path.

```sh
out=$(mktemp -d)
QT_QPA_PLATFORM=offscreen tiled --export-map sites-v23/scripts/map/narita.tmj "$out/export.tmj" &&
TILED_MAP="$out/export.tmj" node tools/tech-lab/check.cjs
```

| Pilot | What is checked | Limit |
|---|---|---|
| Tiled | Five point names and normalized positions against scene-map-art.ts, five invalid inputs rejected | Fixed map geometry, no textures or runtime loader |
| Fuse.js | Filter before indexing, kana and full-width normalization, omitted notes | No relevance benchmark on personal data |
| Dexie | Composite draft keys, reopen, field projection, expiry, cleanup | No save migration, encryption or recovery guarantee |
| Howler | Explicit gesture, start, pause, resume same ID, stop, unload | Silent PCM only, no background or hardware tests |
| PixiJS | Two positions checked by reading WebGL pixels, then teardown | Explicit skip if WebGL2 is unavailable |

Gzip counts are separate esbuild bundles for the named exports, not production build deltas. No change to app dependencies. Playwright is shared with the art fixture. XState is outside this pilot.
