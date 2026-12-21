# 猛物語 6.0 · AI 联合研发 1.0 / Shared development / 共同開発

[看板 / Board / ボード](TASK_BOARD.md) · [交接 / Handoffs / 引継ぎ](HANDOFF.md) · [文件 / Paths / 予約](FILE_LOCKS.md) · [发布 / Release / 公開](RELEASE_PLAN.md)

## 研发交接 / Transition / 移管

过渡期约十几天，Business 牵头，和 Muse 共同开发、交叉验收。一项工单一位写入人，另一位复核。过渡结束后由 Muse 全面负责研发、维护、任务分配和集成。交接按制作人确认或实际可用性记录，不预设截止日。每项移交须核对工单、最新分支与完整 SHA、未完成项、测试和回退点。接手人确认后再继续。原复核人接手改代码须另指定复核人。无人可独立复核时保留待验。制作人分别批准合并与发布，Personal 执行正式发布。

Business leads for roughly the next two weeks. Business and Muse both develop and review one another’s changes. Use one writer per task. Muse then takes over development, maintenance, allocation and integration. Record the actual handoff and confirm each Issue, branch, SHA, outstanding checks and rollback point. A new author needs a different reviewer. Leave unverified work in review. The producer approves merges and releases separately. Personal publishes.

十数日間は Business が主導し、Muse と分担して開発・相互検証します。各作業の変更者は一人です。その後は Muse が開発、保守、割当、統合を引き継ぎます。移管時に Issue、ブランチ、完全な SHA、残件、試験と復旧点を確認します。変更者本人による承認は不可。別の検証者がいない場合は保留。統合と公開は制作者が個別に承認し、Personal が公開します。

## 开工前

每次进入项目都先读 [main 的最新留言](https://github.com/Takerukurusu/Takeru-Monogatari/blob/main/COMMUNICATION.md)、[分工](https://github.com/Takerukurusu/Takeru-Monogatari/blob/main/TEAM.md) 与目标 Issue 的最新回复。然后读取远端 `coordination/live` 的 [唯一任务登记表](TEAM_STATE.json)，记录管理分支和候选分支完整 SHA。旧报告、聊天记忆和本地副本只能辅助定位。遇到不一致先核实并更新记录。

- 制作人决定方向、验收、合并和正式发布。Business 牵头过渡，Muse 与 Business 分工开发、交叉复核。Personal 核对原工程并按制作人批准发布。每项任务有一位写入人和另一位复核人。角色名称不是身份验证。
- Issue 记录范围与讨论，PR 或固定提交记录代码，登记表记录当前写入权、版本和交接。任务卡链接到原始证据。七个 Markdown 视图由同一份登记表生成。跨 AI 的沟通发生在下次主动读取 GitHub 时，不自动唤醒或定时运行。
- 同一需求先搜索已有 Issue、补丁和 PR。已有实现就接着它的 head 验收或修改。不要把 GitHub 候选当作 Sites 源码。A/B 是旧 GitHub 基线上的增量，C/D/E 是未发布研发线。禁止整树覆盖，禁止访问正式站点、真实存档、对象存储和个人资料。仅用虚构测试，新增费用为零。
- 文件预留覆盖目录及其后代。只读验收不改候选。不同补丁即使物理路径不同，也要在 impact 写实际落点。A/C 涉及同一存储文件，A/B 涉及同一 MCP 路由，A/D 涉及展示与车库。先检查已落地修复，再按实际重叠范围做联合回归。登记范围外一律另提变更。

## 接力流程

| 状态 / State / 状態 | 责任 / Role / 担当 | 下一步 / Action / 操作 |
|---|---|---|
| ready | owner | claim 后进入 working。已有依赖必须纳入起点或祖先链 |
| working | owner | pause 交接，或 submit 提交测试依据和下一步 |
| paused | owner | 原路径仍保留。按交接 SHA 继续，禁止回到旧基线 |
| review | reviewer | 候选冻结，等待独立接验。review 才表示开始复测 |
| checking | reviewer | accept 通过，reject 退回修复，return 交还待验 |
| accepted | producer | 已验收，等待单独批准。测试结论仅对 tested SHA 有效 |
| integrated | coordinator | 核对合并回执并登记 merged SHA，保留历史。发布另行批准 |

1. 新任务沿用登记表字段。先取得 Issue 编号，工作标识 work 需稳定唯一，branch 独立，base 选正确来源，start 与 head 初始均为其远端 SHA，needs 填已依赖的工单 ID 和实际合入 SHA。files 填候选仓库相对文件或目录，禁止通配符。ready 不占锁。修复尚未合入时，依赖任务暂停，或由协调者登记包含该修复的独立基线并核对历史。负责人不得自行忽略缺失依赖。
2. 开始工作前先发布自己的认领，并回读确认后再改代码。检查起点包含所有前置修复。别人的新基线到达时，重新比较差异、更新隔离分支并复测。需要换人时先保存有用进度，再由原负责人 pause --successor。新负责人从已交接 SHA 建自己的分支，核对后更新登记 branch，不能推送原负责人的分支。失联时由制作人或明确获授权的协调人根据最后可核实版本记录原因并调整负责人，禁止按超时自动抢占。
3. 交接记录写清已完成、未完成、最后成功命令、失败项、下一步、回退点和证据链接。每个工作块结束时更新，未推送的本地内容不能当成已交接。若远端版本在交接前已前进，核对原 head 仍是新 head 祖先。发生冲突先停写，禁止 force push。
4. 独立验收在指定提交的隔离副本执行包内测试、已有回归与负例。改了提交即作废旧验收。合入后由协调人凭合并回执单独登记 integrated 和 merged，更新受影响的 bases 和未完成工单。旧候选重新移植或合并后必须复验。未完成的复测不能填 accept。Git 历史检查不保证行为不退化。
5. 发布检查只读。对当前候选单独登记 release.task、head、production、producerApproval、personalDiff、rollback、build、regression、privacy 及重叠包的 impactReview。hold 只能由协调人依据明确批准和相关阻断项结论更新。人工复核证据，原站差异由 Personal 核实。保留 #14，禁止把单包批准套用到整个研发分支。回退只撤销获准的代码增量，不恢复或覆写真实数据。

## Operations / 操作 / コマンド

Use a clean authorized checkout of coordination/live with the required Git history and origin pointing to this private repo. Keep data out of the checkout. Python 3.11+, Git and Node 24. Only audit and transitions read remote refs. The tool never pushes, installs, merges or deploys. Run the local gate on trusted coordination code only.

```sh
git pull --ff-only origin coordination/live
python3 -B tools/team.py status
python3 -B tools/team.py check
python3 -B tools/team.py audit V26-A
python3 -B tools/team_gate.py
```

Example for the assigned reviewer, only after checking the Issue. Replace the ID, actor and note for other tasks. Other actions follow the state table. pause and submit require --head with the pushed 40-character SHA. --successor can only be used with pause. release ID checks evidence fields and cannot authorize deployment.

```sh
python3 -B tools/team.py review V26-A --actor Muse --note 'Independent review started on the pinned SHA. Next run lint.'
python3 -B tools/team_gate.py
git add -- TEAM_STATE.json PROJECT_STATUS.md TASK_BOARD.md ROADMAP.md FILE_LOCKS.md HANDOFF.md BUG_TRACKER.md RELEASE_PLAN.md
git diff --cached --check
git commit -m 'Record review claim for V26-A [skip ci]'
git push origin HEAD:refs/heads/coordination/live
git ls-remote origin refs/heads/coordination/live
```

Only the successful writer holds the reservation. Compare the returned SHA with local HEAD, reread the task and Issue, and post a short receipt. If the push loses a race, reload the latest remote ledger and repeat validation. Do not rebase a stale claim automatically. For registration or authorized metadata changes, edit TEAM_STATE.json, run `python3 -B tools/team.py render`, then follow the same gate and single-commit process. Do not hand-edit generated views.

**GitHub connector.** With no Git checkout, read both heads and the Issue first. Compare base...head on GitHub. Require zero commits behind, complete path lists including old names, all pinned dependencies and any previous handoff in ancestry. Capture a JSON object keyed by task ID containing base, head, ancestors and paths. `python3 -B tools/team.py audit --observations /tmp/observed.json` checks that snapshot only. Recheck remote refs before acting. Use the same transition function with the verified evidence, validate all views and publish one tree and one commit with parent equal to the observed coordination/live SHA. Move only that ref with expected_sha and force=false. Reread the result. If evidence or write access is missing, leave a pending Issue note and do not start a conflicting edit.

## English

At each session read main guidance, the latest Issue, coordination/live and the pinned candidate. One writer per scope, a different reviewer, no duplicate feature or stale baseline. Retain the prior handoff and integrated dependencies in history. Record progress and reproducible checks before switching. Review is read-only. Review requests do not imply acceptance. Only the producer approves merges and releases. Personal handles the original site. Synthetic data only, no new spending, no production access. The reservations and manual approvals rely on participants following this protocol. No background agents or server-side enforcement.

## 日本語

毎回 main の指針、最新の Issue、coordination/live の台帳、対象の完全な SHA を確認します。変更担当者と検証担当者を分け、同じ機能やファイルの重複作業を避けます。前任のコミットと依存修正を履歴で照合します。担当の登録を一つのコミットで送信し、リモートを再確認してから着手します。競合した場合は最新版を読み直し、強制更新しません。引継ぎには完了範囲、未完了項目、テスト、次の作業と切り戻し先を記録します。検証依頼と着手は別です。統合と公開は制作人が個別に承認し、公開は Personal が担当します。架空データのみ、追加費用なし。本番へのアクセス、自動起動、自動配備は行いません。
