# 墨团 Motuan 共享素材

游戏、Muse、拾音三方共用同一套墨团形象与动作。

- `atlas.webp`：透明图集 1536×2288，单元格 192×208，11 行动作（见 manifest.json）。游戏用 CSS sprite 按行播放，不必再存 GIF。
- `static.webp`：静态形象 512×512。
- `typing.gif` / `idle.gif`：预览用。
- `manifest.json`：行号、帧数、动作语义的唯一事实源。

更新规则：改图集必须同步 manifest 并 bump version；不要往仓库塞大视频和重复 GIF。
