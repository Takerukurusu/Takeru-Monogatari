# 墨团 Motuan 共享素材

游戏、Muse、拾音三方共用同一套墨团形象与动作。方案 A（制作人 2026-12-23 选定）：压缩图集直接替换游戏现用图，不在 `motuan/` 里再放一份 `atlas.webp`，避免重复约 765KB。

- `../motuan.webp`：透明图集本体 1536×2288，单元格 192×208，11 行动作（见 manifest.json）。替换件 765,466 B，替换现用 2,212,850 B，净省 1,447,384 B。游戏用 CSS sprite 按行播放，不必再存 GIF。
- `static.webp`：静态形象 512×512（白底）。
- `typing.gif` / `idle.gif`：预览用。
- `manifest.json`：行号、帧数、动作语义的唯一事实源，`atlas.file` 指向 `../motuan.webp`。

## 替换旧图时必须同步 bump（合并时处理，本 PR 未改代码）

同名替换 `sites-v23/public/motuan.webp` 后，以下两处不 bump 会继续吃旧缓存：

1. `sites-v23/app/globals.css`：两处 `url(/motuan.webp?v=21)` 改为 `?v=22`（`background-size: 800% 1100%` 不变）。注意 PR #124 也改 globals.css，合并顺序上等 #124 落地或 rebase 后再改，避免冲突。
2. `sites-v23/public/mou-sw.js`：缓存名 `mou-art-takeru-monogatari-v63-1` 改为 `mou-art-takeru-monogatari-v63-2`；预取清单里的 `/motuan.webp` 路径不变，无需改。

更新规则：改图集必须同步 manifest 并 bump version 与上面的 `?v=`/SW 缓存名；不要往仓库塞大视频和重复 GIF；不要恢复 `motuan/atlas.webp` 双份并存。
