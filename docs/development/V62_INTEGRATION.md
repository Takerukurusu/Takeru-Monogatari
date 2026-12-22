# 6.2 集成候选 / 6.2 integrated candidate / 6.2 統合候補

## 中文

- 分支 `muse/v62-integrate` 叠加在 `muse/v62-achieve`（#87）之上，把同基点的兄弟分支
  `muse/v62-music`（#88，基点 `muse/v62-explore`）的音乐播放器并入同一条线性链，
  消除两分支同时改 `page.tsx` 的合并冲突。合并时只需合这一条链的头，
  顺序：#77 → #79 → #80 → #81 → #82 → #83 → #85 → #87 → 本分支（#88 内容已含在内，
  不再单独合 `muse/v62-music`）。
- 本分支新增：音乐播放器全套文件（与 #88 逐字一致）、`page.tsx` 两行接线、
  集成断言测试 `tools/test_v62_integration.mjs`（八个展望 + 音乐共存、ready 后才派生、
  无 autoplay、6.2 版本标记）。
- 未合并、未发布；全量回归（tsc/build/门禁）仍需完整副本复跑后才谈 6.2 就绪。

## English

- `muse/v62-integrate` stacks on `muse/v62-achieve` (#87) and folds in the
  sibling branch `muse/v62-music` (#88, based on `muse/v62-explore`), removing
  the `page.tsx` merge conflict between them. Merge only this chain's head:
  #77 → #79 → #80 → #81 → #82 → #83 → #85 → #87 → this branch (#88 content is
  included; do not merge `muse/v62-music` separately).
- Adds the music player files verbatim from #88, two wiring lines in
  `page.tsx`, and `tools/test_v62_integration.mjs` asserting all eight
  outlooks plus music coexist, derive only after `ready`, never autoplay,
  and carry the 6.2 version marks.
- Not merged, not released; full regression (tsc/build/gate) still needs a
  complete-copy run before 6.2 can be called ready.

## 日本語

- `muse/v62-integrate` は `muse/v62-achieve`（#87）の上に積み、同基点の兄弟
  ブランチ `muse/v62-music`（#88、基点 `muse/v62-explore`）を取り込んで
  `page.tsx` のマージ競合を解消します。マージはこの一本の先端のみ：
  #77 → #79 → #80 → #81 → #82 → #83 → #85 → #87 → 本ブランチ
  （#88 の内容を含むため `muse/v62-music` は個別にマージしない）。
- 追加内容：#88 と同一の音楽プレーヤー一式、`page.tsx` の配線2行、
  統合テスト `tools/test_v62_integration.mjs`（展望8件と音楽の共存、
  ready 後のみ派生、autoplay なし、6.2 バージョン表示）。
- 未マージ・未公開。全量回帰（tsc/build/ゲート）は完全コピーでの再実行が
  済むまで 6.2 完了とは言いません。
