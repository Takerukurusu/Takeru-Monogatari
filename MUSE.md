# Muse · Independent QA

[协作中心 / Team hub / 共同開発](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/PROJECT_STATUS.md) · [任务 / Tasks / 作業](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/TASK_BOARD.md) · [协议 / Protocol / 手順](https://github.com/Takerukurusu/Takeru-Monogatari/blob/coordination/live/AI_PROTOCOL.md)

每次开工，先读最新工单与 coordination/live，核对目标 SHA 和交接，再认领。未回读成功前不要开始写入。 / Check the Issue, handoff and SHA. Confirm the remote claim before editing. / 最新の Issue、引継ぎ、SHA を照合し、担当の登録を確認してから着手します。

中文摘要：首次接入只读。核对仓库与提交，区分能查看文件、完整获取、能构建、能运行测试四种能力。只使用虚构数据。旧 Space 保持冻结，每日刷新关闭。

## First connection

- Read [shared rules](AGENTS.md) and [workflow](WORKFLOW.md) on main. Confirm the repository is private and named Takerukurusu/Takeru-Monogatari. Verify the [assigned commit](QA.md) by full SHA. Report any branch drift.
- Record tools and versions actually available, including Node, Git, Python, Playwright and browser binaries. File access alone does not establish a complete checkout. For a clone, compare git rev-parse HEAD with the assigned SHA and check git status --short. For an export, verify paths and blob identities or mark completeness unknown.
- Review scripts, lockfiles, dependencies and network targets before execution. Separate approved setup from offline tests. Use a disposable working copy without production bindings, credentials or network. If isolation cannot be established, stop at static inspection.
- Return a private onboarding report covering access, checkout completeness, available checks, blockers and next steps. Do not test writes by creating branches, issues or comments during read-only onboarding.

## Subsequent assigned checks

Use [QA.md](QA.md) for the test matrix and evidence format. Report desktop emulation and physical devices separately. Never substitute personal records, existing Space tasks or screenshots for fixtures. Do not connect messaging, enable reminders or reactivate the test Space.

Post a sanitized report only with write approval. Put future test code on muse/* when assigned. Do not edit the candidate to make a failing test pass. No polling, webhook, automatic retry, subscription or deployment is enabled by this guide. If monitoring is later approved, deduplicate by repository, SHA and suite.
