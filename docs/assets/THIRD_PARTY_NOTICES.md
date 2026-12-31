# 第三方开源技术与许可 · Third-party technologies and notices · 第三者技術・ライセンス

**当前核对基线：6.7.0 / Sites V44，2026-12-31 核对。**

## 6.6 新增与现有技术 / New integrations / 新規技術

这些都是外部项目的开源软件，不是本项目出售的自研引擎。当前采用本地安装、浏览器本地运行或开发工具，不启用付费 API、云同步、遥测或新增订阅。软件许可与托管/网络服务价格是不同事项；上游许可不改变《猛物語》原创素材和代码的保留权利，参见 [COPYRIGHT](../../COPYRIGHT.md)。

| 技术 / Technology | 授权 / License | 当前应用与边界 / Current scope |
|---|---|---|
| [Tiled](https://github.com/mapeditor/tiled) | [编辑器 GPL-2.0-or-later；其他组件见 COPYING](https://github.com/mapeditor/tiled/blob/master/COPYING) | 开发期地图编辑与五锚点导出；仅本项目 TMJ 数据及自研编译器入仓，不引入 Tiled 编辑器/插件代码或运行时，不代表大型地图已完成。 |
| [Fuse.js](https://github.com/krisk/Fuse) 7.5.0 | [Apache-2.0](https://github.com/krisk/Fuse/blob/main/LICENSE) | 精确搜索无结果时本地模糊标题检索；排除特定记录、归档及备注，不联网。 |
| [Dexie.js](https://github.com/dexie/Dexie.js) 4.4.7 | [Apache-2.0](https://github.com/dexie/Dexie.js/blob/master/LICENSE) · [NOTICE](https://github.com/dexie/Dexie.js/blob/master/NOTICE) | 本地 IndexedDB 仅存公开地图缩略图；未接 Dexie Cloud，不是存档备份/整站离线。 |
| [NavMesh](https://github.com/mikewesthad/navmesh) 2.3.1 | MIT | 多边形安全步行路径及场景出口到达检查；不引入整套游戏引擎。 |
| [PixiJS](https://github.com/pixijs/pixijs) 8.24.0 | [MIT](https://github.com/pixijs/pixijs/blob/dev/LICENSE) | 按需 WebGL 地图天气和角色步行渲染（目标60 FPS）、远近比例及图层；非整套引擎迁移。 |
| [Howler.js](https://github.com/goldfire/howler.js) 2.2.4 | MIT | 地图短音和独立场景BGM、步行音效；CD优先，保留静音及恢复保护。 |
| [Playwright](https://github.com/microsoft/playwright) 1.66.1 | [Apache-2.0](https://github.com/microsoft/playwright/blob/main/LICENSE) | 仅开发自动化 WebKit/Chromium 和手机尺寸测试，不进入生产。 |
| [Pixelmatch](https://github.com/mapbox/pixelmatch) 8.0.0 | [ISC](https://github.com/mapbox/pixelmatch/blob/main/LICENSE) | 仅开发截图像素差异；不替代字节级门禁和人工视觉审查。 |
| [PNGJS](https://github.com/pngjs/pngjs) 7.0.0 | MIT | 仅开发 PNG 读取及差异图，非游戏渲染。 |
| [Web Vitals](https://github.com/GoogleChrome/web-vitals) 6.2.3 | Apache-2.0 | 仅本地实验观测 LCP/INP/CLS；不向第三方上传、不接分析服务。 |
| [esbuild](https://github.com/evanw/esbuild) 0.28.2 | MIT | 浏览器实验打包工具；非用户游戏功能。 |

EN: Open-source local-use libraries and tools; no paid API, external synchronization or hosted telemetry is enabled. Tiled is an external editor; only map data and project-authored converter are in this repository. NavMesh, PixiJS and Howler power safe scene walking, rendering and audio; Fuse.js and Dexie remain local search/map components, not a full engine migration.

JA: オープンソースのローカル利用ライブラリと開発ツールです。有料 API・外部同期・外部分析送信は導入していません。Tiled は外部エディターで、地図データと本作の変換ツールのみを収録。NavMesh・PixiJS・Howler は歩行経路・描画・音響に活用し、Fuse.js・Dexie はローカル検索・地図用です。全面移行ではありません。

XState 已有批准的隔离状态机试验计划，**尚未作为当前正式版的生产或仓库 npm 依赖**；Unity、Godot、Phaser 等同样不是当前运行依赖。是否采纳新库由实际独立实验决定。

## 核心栈 / Existing stack / 既存技術

[React](https://github.com/facebook/react)、[Next.js](https://github.com/vercel/next.js)、[Vinext](https://github.com/cloudflare/vinext)、[Vite](https://github.com/vitejs/vite)、[TypeScript](https://github.com/microsoft/TypeScript)、[Drizzle ORM](https://github.com/drizzle-team/drizzle-orm)、[Zod](https://github.com/colinhacks/zod)、[Lucide](https://github.com/lucide-icons/lucide)、[Cloudflare Workers SDK](https://github.com/cloudflare/workers-sdk) 等保留。当前实际版本见下方锁定清单，不能把免费软件许可理解为云服务资源免费保证。

## 直接依赖版本与许可 / Locked direct dependency ledger / 直接依存ロック一覧

数据源为各工作区 package.json 和 package-lock.json 中的实际锁版本、SPDX 字段；同一库在两个独立工作区分别列出。生产与开发按 manifest 分组；付费服务、传递依赖、浏览器二进制与外部地图编辑器不在此生成表。执行 `python3 -B tools/check_dependency_inventory.py` 核对；依赖更新后先核实用途和许可，再用 `--write` 刷新表。该检查无网络、无付费、无存档数据。

<!-- DIRECT-DEPENDENCIES:BEGIN -->
| Workspace | Scope | Package | Manifest | Locked | SPDX license |
|---|---|---|---|---|---|
| sites-v23 | dependencies | dexie | 4.4.7 | 4.4.7 | Apache-2.0 |
| sites-v23 | dependencies | drizzle-orm | 0.45.4 | 0.45.4 | Apache-2.0 |
| sites-v23 | dependencies | fuse.js | 7.5.0 | 7.5.0 | Apache-2.0 |
| sites-v23 | dependencies | howler | 2.2.4 | 2.2.4 | MIT |
| sites-v23 | dependencies | jose | 6.3.1 | 6.3.1 | MIT |
| sites-v23 | dependencies | lucide-react | 1.96.0 | 1.96.0 | ISC |
| sites-v23 | dependencies | navmesh | 2.3.1 | 2.3.1 | MIT |
| sites-v23 | dependencies | next | 16.5.3 | 16.5.3 | MIT |
| sites-v23 | dependencies | pixi.js | 8.24.0 | 8.24.0 | MIT |
| sites-v23 | dependencies | react | 19.3.1 | 19.3.1 | MIT |
| sites-v23 | dependencies | react-dom | 19.3.1 | 19.3.1 | MIT |
| sites-v23 | dependencies | zod | 4.6.7 | 4.6.7 | MIT |
| sites-v23 | devDependencies | @cloudflare/vite-plugin | 1.72.4 | 1.72.4 | MIT |
| sites-v23 | devDependencies | @cloudflare/workers-types | 5.20261217.1 | 5.20261217.1 | MIT OR Apache-2.0 |
| sites-v23 | devDependencies | @types/howler | 2.2.13 | 2.2.13 | MIT |
| sites-v23 | devDependencies | @types/node | 24.19.5 | 24.19.5 | MIT |
| sites-v23 | devDependencies | @types/react | 19.3.4 | 19.3.4 | MIT |
| sites-v23 | devDependencies | @types/react-dom | 19.3.0 | 19.3.0 | MIT |
| sites-v23 | devDependencies | @vitejs/plugin-react | 6.4.0 | 6.4.0 | MIT |
| sites-v23 | devDependencies | @vitejs/plugin-rsc | 0.5.41 | 0.5.41 | MIT |
| sites-v23 | devDependencies | drizzle-kit | 0.31.11 | 0.31.11 | MIT |
| sites-v23 | devDependencies | eslint | 9.39.5 | 9.39.5 | MIT |
| sites-v23 | devDependencies | eslint-config-next | 16.5.3 | 16.5.3 | MIT |
| sites-v23 | devDependencies | json-rpc-2.0 | 1.8.1 | 1.8.1 | MIT |
| sites-v23 | devDependencies | raw-body | 4.0.0 | 4.0.0 | MIT |
| sites-v23 | devDependencies | react-server-dom-webpack | 19.3.1 | 19.3.1 | MIT |
| sites-v23 | devDependencies | typescript | 6.0.3 | 6.0.3 | Apache-2.0 |
| sites-v23 | devDependencies | vinext | 1.4.9 | 1.4.9 | MIT |
| sites-v23 | devDependencies | vite | 8.4.6 | 8.4.6 | MIT |
| sites-v23 | devDependencies | wrangler | 4.176.1 | 4.176.1 | MIT OR Apache-2.0 |
| tools/browser-lab | devDependencies | esbuild | 0.28.2 | 0.28.2 | MIT |
| tools/browser-lab | devDependencies | pixelmatch | 8.0.0 | 8.0.0 | ISC |
| tools/browser-lab | devDependencies | playwright | 1.66.1 | 1.66.1 | Apache-2.0 |
| tools/browser-lab | devDependencies | pngjs | 7.0.0 | 7.0.0 | MIT |
| tools/browser-lab | devDependencies | web-vitals | 6.2.3 | 6.2.3 | Apache-2.0 |
| tools/tech-lab | devDependencies | dexie | 4.4.7 | 4.4.7 | Apache-2.0 |
| tools/tech-lab | devDependencies | fuse.js | 7.5.0 | 7.5.0 | Apache-2.0 |
| tools/tech-lab | devDependencies | howler | 2.2.4 | 2.2.4 | MIT |
| tools/tech-lab | devDependencies | pixi.js | 8.24.0 | 8.24.0 | MIT |
<!-- DIRECT-DEPENDENCIES:END -->

## 许可保留与待核查 / Distribution boundary / 配布時の留意点

- RC 是公开源码，未随包分发 node_modules、Tiled 程序或真实生产数据。安装者仍须遵守依赖原许可。
- MIT/ISC/Apache 等各有不同的署名、许可文本、NOTICE 与修改记录要求；如再分发依赖或包含其代码的构建物，需按具体版本保留实际原许可与声明。以上不是所有传递依赖的完整法律声明，也不声称已全面核准二进制产物的许可保留。
- 传递依赖锁文件审计已纳入同一门禁：三工作区全部锁定包须带 SPDX 许可且在已审集合内，缺失或新许可即拦截待人工复核（2026-12-27 首审 764 包全过；LGPL 为 next 引入的 sharp/libvips 服务端平台二进制、MPL-2.0 均为开发工具、CC-BY-4.0 为 caniuse-lite 构建期数据）。仍待下一轮发布前独立核对：生产客户端实际打包子集与构建产物 notice 保留情况；不因清单存在就视为审计完成。字体与图片见 [字体](FONT_INVENTORY.md)、[素材](ASSET_INVENTORY.md)；未核准的外部资产不得新增发布。
