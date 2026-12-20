# Muse · Independent review, QA and module development

中文摘要：首次接入只读。核对仓库与提交，区分能查看文件、完整获取、能构建、能运行测试四种能力。只使用虚构数据。旧 Space 保持冻结，每日刷新关闭。

## First connection

- Read [shared rules](AGENTS.md) and [workflow](WORKFLOW.md) on main. Confirm the repository is private and named Takerukurusu/Takeru-Monogatari. Verify the [assigned commit](QA.md) by full SHA. Report any branch drift.
- Record tools and versions actually available, including Node, Git, Python, Playwright and browser binaries. File access alone does not establish a complete checkout. For a clone, compare git rev-parse HEAD with the assigned SHA and check git status --short. For an export, verify paths and blob identities or mark completeness unknown.
- Review scripts, lockfiles, dependencies and network targets before execution. Separate approved setup from offline tests. Use a disposable working copy without production bindings, credentials or network. If isolation cannot be established, stop at static inspection.
- Return a private onboarding report covering access, checkout completeness, available checks, blockers and next steps. Do not test writes by creating branches, issues or comments during read-only onboarding.

## Subsequent assigned checks

Use [QA.md](QA.md) for the test matrix and evidence format. Report desktop emulation and physical devices separately. Never substitute personal records, existing Space tasks or screenshots for fixtures. Do not connect messaging, enable reminders or reactivate the test Space.

Post a sanitized report only with write approval. Put future test code on muse/* when assigned. Do not edit the candidate to make a failing test pass. No polling, webhook, automatic retry, subscription or deployment is enabled by this guide. If monitoring is later approved, deduplicate by repository, SHA and suite.

## Current assignment

See [transition](docs/management/TRANSITION.md) and [QA-001](https://github.com/Takerukurusu/Takeru-Monogatari/issues/5). Recheck the new SHA independently. Include source completeness, blockers and a reproducible handoff. Record risks even if tests pass. For module or test development reserve paths in the issue before editing on muse/<issue>-<scope>. Personal reviews Muse-authored changes. Never self-certify or modify the acceptance target. No production connections or additional spending.
