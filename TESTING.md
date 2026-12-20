# Offline verification

中文摘要：在已审核的辅助仓库根目录执行以下命令。只用模拟数据，初筛通过仍需人工检查。

Use Node.js 24 (.nvmrc) and Python 3.11+ with Git. No dependency installation or credentials are needed for these checks.

```sh
node --version
python3 --version
git diff --cached --check
python3 -B tools/check.py
python3 -B tools/test_check.py
```

Expect zero exit codes, a tracked file count, no failed Node tests and Python OK. The first script inspects working copies of indexed files, local Markdown targets and README navigation, then runs lab unit tests. Verify no unstaged changes. The second creates temporary synthetic ZIPs and checks classification and rejection. Stop on failure and report only sanitized findings.

[ZIP screening](docs/development/SOURCE_IMPORT.md) is a separate mode. Never run tests from an unreviewed export. These checks do not verify browser rendering, Git history, licensing, production compatibility or live data. For an optional offline HUD check use `cd labs && node tests/rpg-browser.cjs` only with Playwright and Chromium already installed.

## Private integration branch · [Release hold](docs/development/STABILITY_02.md)

Use Node 24 from the repository root, offline, with synthetic inputs only.

- `node tools/test_privacy_recovery.mjs` exercises isolated handlers and recovery checks.
- `node tools/review_privacy.mjs` checks selected source patterns and inspects client output only when present. This is not a build or browser test.
- `env -i PATH="$PATH" node tools/check_owner.mjs` must return 2 (hold). Never put identity values in the repository.
- Run `node tools/test_stability.mjs` and `node --test labs/tests/*.test.mjs` for regression coverage.
