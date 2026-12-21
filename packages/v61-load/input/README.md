# 猛物語 · 6.1 · #73

**单分支候选 / Single-checkout candidate / 単一ブランチ候補 · HOLD**

## 复验与交付 / Verification and handoff / 検証と引き渡し

From this branch root with Python 3.12 and Node 24.24, in a clean unbound checkout. No credentials or installation needed for the standard run.

```sh
python3 -B packages/v61-compact/verify.py ../candidate-73
```

- 省略输出路径可只做验证。输出必须是仓库外的新目录。加 `--bench` 复跑性能对比。仅在已有 Playwright babelBundle 与 @napi-rs/canvas 时加 `--render`。输出是源码增量和校验清单。只把清单内的路径放入相同基线的未绑定副本，勿将整个研发包放进应用。
- Omit the destination to test only. Choose a new external directory. Add `--bench` for the CPU comparison. Optional `--render` requires existing Playwright babelBundle and @napi-rs/canvas. Apply only the listed overlay paths to a clean unbound copy at the same baseline. Keep the development bundle outside the application.
- 出力先を省くと検証のみ。リポジトリ外の新規ディレクトリを指定。性能比較は `--bench`、既存の Playwright babelBundle と @napi-rs/canvas がある場合のみ `--render` を追加。同じ基準の未接続コピーに一覧の差分だけを適用し、開発ツールは含めません。

## 使用方式 / Usage / 使い方

- 首页快捷面板把简报和预告合成一份。每项一行，区分计划与截止，按东京日期显示剩余或已过天数。保留逾期与优先项，预告至第30天。前5条直接显示，超出后再提供筛选和每次展开10条。点选仍进原编辑器。原月历、任务大厅与保存路径不变。
- The home quick sheet lists overdue and priority items plus dates through day 30. A task appears once with its next planned date or deadline and Tokyo day offset. Show five rows initially, offer filtering and reveal ten more at a time. The original editor, month calendar and save path remain in place.
- ホームのクイック記録で期限超過・優先項目と30日先までの予定を統合。予定日と期限を区別し、東京基準の残日数を表示。初期5件、以降は絞り込みと10件ずつの展開に対応。既存の編集・月間表示・保存処理を維持。

## 来源 / Inputs / 入力

The inputs directory references existing Git blobs. It is verification-only. No extra runtime packages, screens, notification permissions or network paths.

| Source | SHA |
| --- | --- |
| Muse | cf18a20d09ba0609e3a96aa3298d60eea3d5d5d7 |
| #70 | 4f7d51d0168cefd49eb7d98722ae7f00766a7257 |
| #71 | d07fea7402b5a70f158eed2d24240219d666cd7b |
| #72 | ad86a6ee87b96d168637c6f6e7bacf870173c21d |

## 验证结果 / Evidence / 結果

2026-12-21 JST · 174/174 (126 + 17 + 10 + 21). Original #70 reproduction excluded. Two inherited tests updated for the unified view and extended period. The original seven days remain covered. #71 save, quick undo and batch logic compared byte-for-byte. Optional simulated JSX checks passed. Two builds matched.

- Manifest SHA-256 · `b87455b83690e0c80b0fbdf77792987bf8b447dc9aec5e57411cea0e4d91f094`
- Three changed application sources combined · 67,267 → 68,253 bytes · gzip 25,894 → 26,261 (+367). This measures source only.
- 5,000 invented tasks with matching plan and due dates, 10,000 date entries. Warm-up then 7 paired trials. Median #72 → #73 382.68 → 9.50 ms. Compares list preparation only, excluding common agenda setup, browser layout and network.

待验 / Pending / 未検証 · full lint, tsc, Sites build, real React browser, mobile and platform checks.

回退时弃用此候选或使用已带 #71 保护的 #72。不得跳过 #71。合并发布仍等制作人批准。
Discard this candidate or revert to guarded #72. Keep #71. Producer approval and Personal release remain required.
戻す場合は候補を破棄するか #71 適用済みの #72 に戻します。承認まで統合・公開を保留します。
