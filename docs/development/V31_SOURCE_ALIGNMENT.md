# V31 source alignment / V31 源码对齐 / V31 ソース整合

**HOLD — candidate only; no merge or deployment.** 2026-12-22.

## 中文

- 基线：PR #113 的 Muse head `3c963d59d028c434224d60b6b8040b46b3b84528`；实际线上 6.2 V31 源码提交 `b3cd4cc4d654e75ed3d54c3e0a3bf4eadd8c1f30`。V30 回退点 `23796d1831546b5d908fd100120c8c6563fc5505`。
- 对齐候选从 Muse head 开独立分支；仅应用逐文件差异，V31 HUD 的 `app/music-player.tsx` / `app/globals.css` 精确一致，保留 V29/V30 的移动端、路线卡、视觉模块、异步车库/年度面板、类型化备份和回执保护。保留 Muse 的 QA20 `music-logic.ts`、`public/reader.js` 原字节；`vault.tsx` 将跨窗代次键、双 reader 资源检查、串行及旧 REV 保护合入 V31 的类型化恢复和状态更新。三个 Muse 其他相关文件（包括原专项测试及交接记录）不覆盖。
- 69 个未用脚手架文件移除；两个已公开 base64 传输文件替换为与实际 V31 哈希一致的 MP3/WebP。44 个既有美术资产不重传。真实车辆照片 `public/v161s.jpg` 不上传；两处已有缺图隐藏。
- 与实际 V31 的源码差异：`app/vault.tsx`、`app/music-logic.ts`、`public/reader.js` 为未发布 QA20；公开候选的 README、package.json（额外 test 命令）和既有脱敏本地 hosting 配置保留原仓库版本，生产身份/DB/R2/BUCKET 配置不复制。无真实存档或运行数据。候选不用于直接部署。原有 Garage 静态门禁改为检查实际 `GaragePanel`。
- 隔离测试（Node 24，虚构数据）：常规门禁 37/37、Muse 专项 20/20、tsc、eslint（0 errors/0 warnings）、build PASS。独立行为测试 `node --test tools/qa20_independent_check.mjs` **6/8**，不混入常规门禁、不标独立验收通过。Vault 实际保存函数 4/4；reader 切后台旧解锁不显示、不同音频句柄快速重开各通过。两个 reader 竞态仍失败：(1) 旧解锁挂起，移除后重建快照，再完成旧请求，会隐藏新解锁表单；(2) 切后台后启动并完成新解锁，旧请求随后完成会清空新结果。未发现旧明文泄露，非真机或真实并发事务验收。
- 建议独立后续修复：以每次 submit 的代次作界面写入权限，旧请求直接退出且不得清新口令/结果；移除/重建/切后台重锁仅由当前代次处理。本次不静默修改 Muse QA20 reader，留待交叉复核；两个失败回归测试已附。
- 仓库安全自检工具 test_check.py 4/4；check.py 仍在 5 个既有受限路径类别停止（相对基线无新增）；新改文件路径与凭据初筛通过，不代表完整安全认证。
- iPhone 音乐播放/循环、键盘/安全区、读屏、离线移除、真实跨窗和持久化同步仍待实际验收。原 Sites V31 与其 V30 回退点未变。制作人分别批准合并与发布；拾音维护仓库和原 Sites 发布，Muse 联合开发/独立复核，Business 交接，Personal 不再发布。

## English

The isolated alignment branch is based on Muse's PR #113 head above and the exact deployed V31 source. It retains the V31 music HUD verbatim, adds the missing V31 mobile/visual modules and preserves typed restore/receipt handling. QA20 music logic and reader are byte-identical to Muse; vault combines the two implementations explicitly. Existing local-only public configuration and test script are retained; actual hosting identity, production bindings, runtime data and vehicle photo are excluded. The two public transport assets are converted to verified identical binaries; 69 unused scaffold files are removed. No live Site change. Repository check.py stops on the same five pre-existing restricted path categories (no new path); test_check.py 4/4, changed-file path/credential scan passed.

Regression 37/37, original targeted 20/20, tsc, lint (0/0) and build pass. Independent synthetic behavior check: **6/8; HOLD**. A stale reader unlock can hide the recreated-copy form or clear a newly unlocked result after a background transition. No old plaintext exposure observed. Proposed follow-up: stale submit generations must not mutate any later UI or PIN. The additional check is deliberately invoked separately; no false independent acceptance. V30 is the rollback point above; iPhone and real persistence/concurrency/assistive-technology acceptance remain pending. Producer approves merge and release separately.

## 日本語

Muse の PR #113 最新 head と本番 V31 の正確なソースを比較し、独立候補へ差分のみ適用。V31 音楽 HUD は同一、モバイル・視覚モジュールと型付き復元・受領保護を維持。QA20 music logic と reader は Muse 版のまま、vault は明示的に統合した。既存の公開用ローカル設定は維持し、本番識別子・DB/R2・実データおよび車両写真は公開しない。既に公開済みの素材2点を一致するバイナリに変換、未使用69ファイル削除。本番変更なし。check.py は既存の5件の制限パス分類で停止（追加なし）、test_check.py 4/4、変更ファイルのパス・資格情報初期確認合格。

通常門禁37/37、元の专项20/20、tsc、lint（0/0）、build PASS。独立した合成テストは **6/8、HOLD**。古い解除処理が再作成したコピーのフォームを隠す、またはバックグラウンド復帰後の新しい解除結果を消す。古い平文の露出は確認されなかった。世代が古い処理は新しい UI と合言葉を変更しない修正を別途推奨。iPhone 実機、永続化・実際の並行操作・読み上げの検収は未完。切戻しは上記 V30。マージと公開は制作人が個別に承認する。
