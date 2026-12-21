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

[ZIP screening](../development/SOURCE_IMPORT.md) is a separate mode. Never run tests from an unreviewed export. These checks do not verify browser rendering, Git history, licensing, production compatibility or live data. For an optional offline HUD check use `cd labs && node tests/rpg-browser.cjs` only with Playwright and Chromium already installed.

## 6.1 · V29

在已有依赖的隔离环境按候选说明组装到空目录。核对补丁顺序，再验证类型、构建、回归和模拟界面。不要将原始目录与组装产物的结果混用。

For the 6.1 candidate only, use an unbound offline checkout and a new sibling directory. The main branch does not contain this assembler.

```sh
python3 -B packages/v61-warning-fix/verify.py ../candidate-61
```

6.1 の候補版に限り、既存の依存関係を使って隔離環境で組み立てます。実機と読み上げは別途確認します。

## Historical candidate · 历史用例 v24

Use a separate offline checkout of the [pinned candidate](QA.md) on integration/v24-stability. Inspect the scripts and confirm isolation first. From its root with Node 24:

```sh
node tools/test_stability.mjs
node --test labs/tests/*.test.mjs
node tools/test_privacy_recovery.mjs
node tools/review_privacy.mjs
```

Record each result separately. The review script skips compiled checks when output is missing. Then run `env -i PATH="$PATH" node tools/check_owner.mjs` separately on Linux. Expect exit 2 and HOLD without identity bindings. Do not supply real values. A successful negative test does not authorize release.

The main Python checks target only the auxiliary tree. Do not disable their restrictions to scan the imported project.

候选应用已接入权限与快照检查。模拟测试不证明平台身份一致、构建安全或完整恢复。详见[验收清单](QA.md)。
