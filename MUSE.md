# Muse · Development and independent review

[协作中心 / Team hub / 共同開発](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/PROJECT_STATUS.md) · [任务 / Tasks / 作業](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/TASK_BOARD.md) · [协议 / Protocol / 手順](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/AI_PROTOCOL.md)

每次开工，先读最新工单与 coordination/live，核对目标 SHA 和交接，再认领。未回读成功前不要开始写入。 / Check the Issue, handoff and SHA. Confirm the remote claim before editing. / 最新の Issue、引継ぎ、SHA を照合し、担当の登録を確認してから着手します。

中文摘要：首次接入只读。核对仓库与提交，区分能查看文件、完整获取、能构建、能运行测试四种能力。只使用虚构数据。旧 Space 保持冻结，每日刷新关闭。

过渡期约十几天，Business 牵头，和 Muse 共同开发、交叉验收。一项工单一位写入人，另一位复核。过渡结束后由 Muse 全面负责研发、维护、任务分配和集成。交接按制作人确认或实际可用性记录，不预设截止日。每项移交须核对工单、最新分支与完整 SHA、未完成项、测试和回退点。接手人确认后再继续。原复核人接手改代码须另指定复核人。无人可独立复核时保留待验。制作人分别批准合并与发布，Personal 执行正式发布。

Business leads for roughly the next two weeks. Business and Muse both develop and review one another’s changes. Use one writer per task. Muse then takes over development, maintenance, allocation and integration. Record the actual handoff and confirm each Issue, branch, SHA, outstanding checks and rollback point. A new author needs a different reviewer. Leave unverified work in review. The producer approves merges and releases separately. Personal publishes.

十数日間は Business が主導し、Muse と分担して開発・相互検証します。各作業の変更者は一人です。その後は Muse が開発、保守、割当、統合を引き継ぎます。移管時に Issue、ブランチ、完全な SHA、残件、試験と復旧点を確認します。変更者本人による承認は不可。別の検証者がいない場合は保留。統合と公開は制作者が個別に承認し、Personal が公開します。

## First connection

- Read [shared rules](AGENTS.md) and [workflow](WORKFLOW.md) on main. Confirm the repository is private and named Takerukurusu/Takeru-Monogatari. Verify the [assigned commit](QA.md) by full SHA. Report any branch drift.
- Record tools and versions actually available, including Node, Git, Python, Playwright and browser binaries. File access alone does not establish a complete checkout. For a clone, compare git rev-parse HEAD with the assigned SHA and check git status --short. For an export, verify paths and blob identities or mark completeness unknown.
- Review scripts, lockfiles, dependencies and network targets before execution. Separate approved setup from offline tests. Use a disposable working copy without production bindings, credentials or network. If isolation cannot be established, stop at static inspection.
- Return a private onboarding report covering access, checkout completeness, available checks, blockers and next steps. Do not test writes by creating branches, issues or comments during read-only onboarding.

## Subsequent assigned checks

Use [QA.md](QA.md) for the test matrix and evidence format. Report desktop emulation and physical devices separately. Never substitute personal records, existing Space tasks or screenshots for fixtures. Do not connect messaging, enable reminders or reactivate the test Space.

Post a sanitized report only with write approval. Put future test code on muse/* when assigned. Do not edit the candidate to make a failing test pass. No polling, webhook, automatic retry, subscription or deployment is enabled by this guide. If monitoring is later approved, deduplicate by repository, SHA and suite.
