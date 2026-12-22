# 6.2 主页背景音乐《夜行成田 8-BIT REMIX》

## 中文

- 右下角固定音乐按钮（底部导航上方），点击播放制作人自制 Suno 8bit 版《夜行成田》，循环播放；再次点击暂停，封面小卡上的 × 关闭。
- 播放时显示封面小卡：封面图 +「夜行成田 8-BIT REMIX」+ クルス タケル + 播放状态，中日双语。
- 默认关闭、不自动播放（浏览器策略 + 制作人要求）；开关状态只记在 localStorage `mou-music`，不写存档、不动 SAVE SLOT 001。下次打开若上次为开，封面卡会展开待播，仍需点按才出声。
- 全局渲染，切页不中断播放。
- 音频（96kbps 转码）与封面（640px webp）以 base64 文本放在 `sites-v23/public/*.b64.txt`，首次播放时懒加载解码为 Blob。原因：GitHub 连接器只能推 UTF-8 文本、不能推二进制。将来有完整克隆时，把真 `yoru-narita-8bit.mp3` / `yoru-narita-cover.webp` 放进 public/ 并改 `music-logic.ts` 常量即可替换。
- 测试：`node --import ./tools/ts-resolve-hook.mjs --test tools/test_v62_music.mjs`（虚构数据、本地隔离）。

## English

- Fixed bottom-right music button (above the bottom nav) plays the producer's own Suno 8-bit 《夜行成田》 on loop; tap again to pause, × on the cover card to close.
- While open, a cover card shows the artwork, "夜行成田 8-BIT REMIX", クルス タケル and playback state (zh/ja).
- Default off, never autoplays; the toggle is remembered only in localStorage `mou-music`, never in the save (SAVE SLOT 001 untouched). If it was on last visit, the card reopens ready-to-play but still needs a tap.
- Rendered globally so playback survives page switches.
- Audio (96 kbps transcode) and cover (640px webp) ship as base64 text in `sites-v23/public/*.b64.txt`, lazily decoded to Blob URLs on first play, because the GitHub connector can only push UTF-8 text, not binaries. With a full clone, drop the real mp3/webp into public/ and update the constants in `music-logic.ts`.
- Tests: `node --import ./tools/ts-resolve-hook.mjs --test tools/test_v62_music.mjs` (invented data, local isolation).

## 日本語

- 右下固定の音楽ボタン（下部ナビの上）で、制作人自作の Suno 8bit 版『夜行成田』をループ再生。もう一度タップで一時停止、カバーカードの × で閉じる。
- 表示中はカバーカードにジャケット＋「夜行成田 8-BIT REMIX」＋クルス タケル＋再生状態（中日両言語）。
- デフォルト OFF、自動再生なし。オン/オフは localStorage `mou-music` のみに記録し、セーブ（SAVE SLOT 001）には書かない。前回オンだった場合はカードが開いた状態で待機し、再生にはタップが必要。
- 全ページ共通表示で、画面遷移しても再生は続く。
- 音声（96kbps）とジャケット（640px webp）は base64 テキストとして `sites-v23/public/*.b64.txt` に置き、初回再生時に Blob へデコードする。GitHub コネクタが UTF-8 テキストしか push できないため。完全なクローンがあれば実ファイルを public/ に置き、`music-logic.ts` の定数を差し替えればよい。
- テスト：`node --import ./tools/ts-resolve-hook.mjs --test tools/test_v62_music.mjs`（架空データ、ローカル隔離）。

## 2026-12-22 竞态修复（#86，中文记录）

- 播放控制抽为 `music-logic.ts` 的 `MusicController`（代次令牌）：加载中关闭、再次点按取消、或组件卸载后，迟到的音频/封面加载与 `play()` 完成都视为过期——不播放、不把偏好回写为开启、对象 URL 到达即释放；关闭/卸载同时释放已加载的音频与封面 URL，下次播放重新懒加载。偏好只在真正播放时记为开启。
- 回归测试在 `tools/test_v62_music.mjs` 用虚构延迟加载复现 #86 三种时序（关闭/卸载/play() 待定）与正常播放，Business 待复验；真机 iPhone 播放/循环/安全区仍待验。
