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

## Candidate branch · 候选分支

The root Python checks above target the main documentation and lab tree. The full source snapshot includes paths excluded by the ZIP intake policy. Keep those protections enabled. On integration/v24-stability use the dedicated Node 24 checks below with synthetic data only.

```sh
node tools/test_stability.mjs
node tools/test_privacy_recovery.mjs
node tools/review_privacy.mjs
```

候选测试不调用正式接口。完整源码分支含需要隔离的指定路径，根目录 ZIP 和辅助树规则保持原样。身份映射的预检属于发布前独立检查，缺少受信证据时必须暂停。检查结果不代表真机、完整构建或正式恢复通过。
