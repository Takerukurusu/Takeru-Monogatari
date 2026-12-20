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
