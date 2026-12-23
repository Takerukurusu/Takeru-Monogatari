# 墨团 Motuan 共享素材

游戏、Muse、拾音三方共用同一套墨团形象与动作。方案 A（制作人 2026-12-23 选定）：压缩图集直接替换游戏现用图，不在 `motuan/` 里再放一份 `atlas.webp`，避免重复。

- `../motuan.webp`：透明图集本体 1536×2288，单元格 192×208，11 行动作（见 manifest.json），765,466 B。
  - 体积基线分开算：对 V31 线上旧版 2,212,850 B 省 1,447,384 B；对当前 main（#117 已压缩为 769,732 B）仅省 4,266 B。本 PR 新增预览等 309,086 B，对当前 main 总净增加 304,820 B，不声称仓库净省 1.44MB。
  - 待机 row 0 循环为 6 帧；第 7 格（column 6）单独标为静止参考帧（neutral），不在循环内。
- `static.webp`：静态形象 512×512（白底）。
- `typing.gif`：6 帧循环预览。`idle.gif`：7 帧预览，第 7 帧仅为静止参考帧展示，循环只用前 6 帧。
- `manifest.json`：行号、帧数、动作语义的唯一事实源，`atlas.file` 指向 `../motuan.webp`。

## 替换旧图时必须同步 bump（拾音在 #124 落地后、合并前处理，本 PR 未改代码）

1. `sites-v23/app/globals.css`：两处 `url(/motuan.webp?v=21)` 改为 `?v=22`。
2. `sites-v23/public/mou-sw.js`：缓存名 `v63-1` 改为 `v63-2`；不改动其严格查询/私人资源排除规则。

更新规则：改图集必须同步 manifest 并 bump version 与上面的 `?v=`/SW 缓存名；不要往仓库塞大视频和重复 GIF；不要恢复 `motuan/atlas.webp` 双份并存。
