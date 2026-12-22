# 6.2 周日候选交接 / Sunday candidate / 日曜候補

Personal 额度恢复：2026-12-27（周日）07:20 JST。正式基准 6.1 V29，未发布 6.2。
Personal returns 2026-12-27 (Sun) 07:20 JST. Live baseline is 6.1 V29; 6.2 is unpublished.
Personal 復帰：2026-12-27（日）07:20 JST。本番基準は 6.1 V29、6.2 は未公開。

## 中文
- QA17 已修（待推树）：移除使待写失效、写入串行、旧 REV 不覆盖新 REV；阅读器收到移除事件清屏并取消待解锁。
- QA18 已纠正：44 件资产已在 main，勿再整批复制；第 45 件车辆照片待制作人确认公开前不带入。两处缺图已有 onError 自隐藏。旧实装说明的整批复制步骤作废，改为核对现状清单。
- QA19 已复核（只读）：残留是快照先写对象存储、后写引用行且跨存储无事务的必然产物，现在不删（误删被引用快照会使存档读不出，冲突后顺手删有竞态）；响应体积=事件行+Σ每个恢复行内嵌整份快照，周日只做只读量测、至多只展开最新快照，残留清理只到 dry-run 报告、删除另行批准。不动正式 DB/存档。
- 候选顺序：①final 待推树一次提交（相对 main 7bf38558：改 18/删 71/增 4，含 QA17、音乐去 base64、脚手架清理、周日交接文档；清单见本地 MANIFEST.json，完整克隆者推送）→ ②全量门禁/tsc/eslint/build 复跑 → ③Business 复验 QA17 strict → ④差异发布（制作人批准、Personal 执行，只把差异应用到正式工程）→ ⑤真机验音乐/键盘/读屏/离线移除。Dependabot #108 发布后单独评估。
- 测试证据（虚构数据、本地隔离自检，非正式环境实测、非独立验收）：QA17 新测试 3/3、全量门禁 175/175（overlay 树）；final 完整资产树含 QA17 后复验结果见本地 final-tree EVAL。真机与 Business strict 复验仍待做。
- 回退点：正式 6.1 V29 与 main 7bf38558。回退步骤：发布前丢弃候选即可；已合入未发布则 revert 该提交；已发布则由 Personal 把正式工程切回 V29 差异集。验证：门禁/tsc/build 复跑 + 真机冒烟（存档中心、离线副本、音乐开关）。不整树覆盖、不带 mock hosting/DB/BUCKET 绑定、不动 SAVE SLOT 001。

## English
- QA17 fixed in the pending tree: removal invalidates pending writes, writes serialize, stale REV cannot overwrite newer REV; the reader clears and cancels pending unlock on removal.
- QA18 corrected: 44 assets are already on main — do not bulk-copy again; the deferred 45th vehicle photo stays out until the producer confirms. Both missing-image spots self-hide on error. The old bulk-copy step is superseded by inventory verification.
- QA19 reviewed (read-only): unreferenced snapshots are inherent to writing the object before its reference row across stores with no transaction; delete nothing now (deleting a referenced snapshot breaks save reads, cleanup-on-conflict races). Reply size = event rows + sum of full snapshots embedded per restore row; Sunday: read-only measurement, at most expand only the latest snapshot, cleanup dry-run report only, deletion needs separate approval. No production DB/save changes.
- Order: final pending tree as one commit (vs main 7bf38558: 18 modified / 71 deleted / 4 added, incl. QA17, music de-base64, scaffold prune, this doc; local MANIFEST.json) → rerun gate/tsc/eslint/build → Business QA17 strict recheck → diff-only release (producer approval, Personal) → device checks (music/keyboard/screen reader/offline removal). #108 after release, separately.
- Evidence (synthetic data, local isolated self-check; not production, not independent review): QA17 tests 3/3, full gate 175/175 on the overlay tree; final full-asset tree re-verified with QA17 included (see local final-tree EVAL). Device and Business strict checks pending.
- Rollback points: live 6.1 V29 and main 7bf38558. Steps: pre-merge discard the candidate; merged-unreleased revert that commit; released, Personal restores the V29 diff set. Verify: rerun gate/tsc/build plus device smoke (save center, offline copy, music toggle). No whole-tree overwrite, no mock hosting/DB/BUCKET bindings, SAVE SLOT 001 untouched.

## 日本語
- QA17 は待推ツリーで修正済み：削除で進行中書き込みを無効化、直列化、古い REV は新しい REV を上書きしない。閲覧側は削除通知で消去し解除待ちを取消。
- QA18 訂正：44件は main に既存、一括コピー禁止。45件目の車両写真は制作人確認まで入れない。欠落画像2か所は onError で自動非表示。旧手順は現状照合に置換。
- QA19 確認済み（読み取り専用）：未参照スナップショットは、オブジェクトを先に書き参照行を後に書く跨ストア無トランザクションの必然的産物。今は何も削除しない（参照中を消すとセーブが読めず、競合直後の削除は競合する）。応答量=イベント行+復元行ごとに埋め込まれた全スナップショットの合計。日曜は読み取り専用計測と最大で最新のみ展開、整理は dry-run 報告まで、削除は別途承認。本番 DB/セーブは触らない。
- 順序：final 待推ツリーを1コミット（main 7bf38558 比：変更18/削除71/追加4、QA17・音楽 de-base64・脚手架整理・本文書含む、ローカル MANIFEST.json）→ 全門禁/tsc/eslint/build 再実行 → Business の QA17 strict 再確認 → 差分のみ公開（制作人承認、Personal）→ 実機確認（音楽/キーボード/読み上げ/オフライン削除）。#108 は公開後に個別評価。
- 証跡（架空データ、ローカル隔離自己確認。本番実測でも独立検収でもない）：QA17 テスト 3/3、全門禁 175/175（overlay ツリー）。final 全資産ツリーは QA17 込みで再検証（ローカル final-tree EVAL）。実機と Business strict は未実施。
- 切戻し点：本番 6.1 V29 と main 7bf38558。手順：マージ前は候補破棄、マージ済み未公開はそのコミットを revert、公開済みは Personal が V29 差分集へ戻す。検証：門禁/tsc/build 再実行と実機スモーク（セーブ画面、オフラインコピー、音楽切替）。全体上書き・mock hosting/DB/BUCKET バインディング・SAVE SLOT 001 変更なし。
