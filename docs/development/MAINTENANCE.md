# Takeru Monogatari 6.0 · 2026-12-21 · HOLD #14

Base integration/v24-stability @ a66bf969fa4f4af61a969a1985c3cc62aca17321. Separate from #18 and #19.
Read main COMMUNICATION.md, HANDOVER.md, QA.md and docs/development/RELEASE_BATCH_01.md first.

## 操作 / Commands / 手順
Node 24, Python 3, Git. Run from repository root in an isolated checkout without credentials.
~~~sh
bash tools/run_gate.sh
node tools/check_ui.mjs
python3 tools/delta.py "$BASE_SHA" "$HEAD_SHA" "$NEW_PRIVATE_DIRECTORY"
~~~
BASE_SHA = reviewed GitHub source corresponding to the accepted site export. HEAD_SHA = approved combined GitHub candidate descendant. NEW_PRIVATE_DIRECTORY = new private path outside checkout. UI check requires project TypeScript installed in sites-v23. Never treat SKIP as PASS.

## 中文
- 审查覆盖 app 的 30 个 TS/TSX 文件语法和定向逻辑，排除 owner.ts、server-profile.ts。page.tsx 历史页逐行复制日志，改为反向查找并在最近快照停止。存储受限时跳过通知去重读取失败的提醒。data.ts 的 paid 集合、等级与 SP 规则未改。read-state.ts 校验增量偏移，reconcile.ts 汇报并发字段冲突。媒体路由维持 private/no-store。
- 6012 次历史对照、5 万条虚构日志末尾 30 项、增量生成与拒绝用例通过。369 组静态中日文案未见空值，12 处动态调用需人工检查。未发现此语言函数支持第三种语言。仅维护文档三语。剩余工作包括真机滚动与通知权限、资产输出检查。M01.1 依原计划先验证 HUD 变量，再考虑加载占位与离线提示。没有替换素材或启用离线写入。
- Muse 按提交独立测试，记录命令、跳过项和脱敏结果。Business 退出后由 Muse 提分支，Personal 复核差异，制作人分别批准合并和发布。先核实正式导出对应的 GitHub 基线，漂移就停。增量工具仅允许部分 app 源码与依赖文件，遇到其他路径须人工复核。临时索引回放后比较整个 sites-v23 树。manifest.json 记录路径、提交和补丁 SHA256。source.patch 可能含隐私上下文，仅限私有审阅，不上传原始补丁。Personal 应复核补丁摘要、实站差异、绑定与测试后再接收。异常时停止，另开分支撤回代码并复测，保留存档、数据库与对象。
## English
- Parsed 30 app TS/TSX files excluding owner.ts and server-profile.ts, with targeted logic review. History now searches backwards to the latest snapshot without copying each prefix. Denied storage skips the reminder. Reward deduplication, levels, SP, delta offset checks, field conflicts and private media caching remain unchanged.
- 6,012 equivalence checks, 30 lookups over 50k fictional rows and delta tests passed. 369 static Chinese/Japanese pairs were nonempty. Review 12 dynamic calls manually. The language helper is bilingual. Documentation is trilingual. Device scrolling, notification permissions and asset output remain open. Check HUD tokens before M01.1 placeholders and offline notices. Keep offline writes out of production.
- Muse records independent evidence and skipped checks by SHA and proposes branches after Business exits. Personal verifies the real source delta. Producer approves merges and releases separately. Stop on baseline drift. The tool accepts selected app and package files only, replays via temporary index and compares the entire sites-v23 tree. Review manifest.json paths, commits and SHA256. Keep source.patch private as context can contain personal data. Verify bindings and tests before intake. On failure stop, revert code on a separate branch and retest without touching saves, databases or objects.
## 日本語
- owner.ts と server-profile.ts を除くアプリの TS/TSX 30件の構文と主要処理を確認。履歴は毎回の複製を避け、直近のスナップショットまで逆順検索する。ストレージ拒否時は通知を見送る。報酬重複防止、レベル、SP、差分位置、競合判定、非公開メディアのキャッシュ設定は変更なし。
- 履歴比較6012件、架空5万件の末尾30件、差分テストに合格。中日固定文言369組に空欄なし。動的12件は要確認。言語関数は二言語、文書は三言語。実機スクロール、通知権限、実素材出力は未確認。M01.1 は HUD 変数確認後に読み込み表示とオフライン通知を検討。オフライン書込みは導入しない。
- Muse は SHA ごとに結果と未実施項目を記録し、Business 終了後もブランチで提案する。Personal は正式ソースとの差分を確認し、制作責任者がマージと公開を個別承認する。基準が違えば中止。対象は一部のアプリと依存ファイルのみ。一時インデックスで再現し sites-v23 全体を照合する。manifest.json のパス、コミット、SHA256 を確認。source.patch は個人情報を含み得るため非公開で扱う。受入前にバインドとテストを確認。障害時は別ブランチでコードのみ戻し再検証する。セーブ、DB、オブジェクトは保持する。
