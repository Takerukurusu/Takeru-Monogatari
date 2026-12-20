# Contributing to the auxiliary repository

中文摘要：先核对私有仓库和授权范围，独立分支开发，只暂存已审查路径，附测试证据和回退提交。正式工程另行授权。

1. Read [the boundaries](DEVELOPMENT_RULES.md) and [language policy](LANGUAGES.md). Confirm the private remote, base SHA and approved scope. For exported code follow [source intake](docs/development/SOURCE_IMPORT.md) first.
2. Branch from that SHA using feature/, fix/ or integration/ as appropriate. Use synthetic fixtures only. Never contact production, read a live save, add credentials or configure deployment.
3. Stage reviewed paths individually. Check `git diff --cached --stat`, inspect the staged diff locally and run [offline checks](TESTING.md). Keep raw logs and exports out of Git.
4. Use an English commit title. Record scope, test results, gaps and rollback SHA in the review. Update all three changelogs for a release. Obtain owner approval before merging or publishing. Recover on a separate branch without rewriting shared history.
