#!/usr/bin/env bash
# One-click quality gate. Synthetic data only, no credentials, no production access.
# Usage: bash tools/run_gate.sh [--browser]
set -u
cd "$(dirname "$0")/.." || exit 3
fail=0
run() { echo "=== $* ==="; "$@"; rc=$?; echo "exit=$rc"; [ $rc -ne 0 ] && fail=1; }
run node --test labs/tests/privacy.test.mjs labs/tests/core.test.mjs labs/tests/hud.test.mjs labs/tests/mock-store.test.mjs labs/tests/ui.test.mjs labs/tests/offline.test.mjs
run node tools/test_privacy_recovery.mjs
run node tools/review_privacy.mjs
run node tools/test_stability.mjs
run node tools/test_muse_regression.mjs
run node tools/test_store_mock.mjs
run node tools/test_recovery_vehicle.mjs
run python3 -B tools/test_check.py
run python3 -B tools/test_delta.py
run node tools/test_history.mjs
run node tools/test_mcp_handshake.mjs
run node --test tools/test_maturity.mjs
run node --test tools/test_m07_m08.mjs
if [ -f sites-v23/node_modules/typescript/lib/typescript.js ]; then run node tools/check_ui.mjs; else echo "SKIP UI AST (TypeScript missing)"; fi
if [ "${1:-}" = "--browser" ]; then
  (cd labs && node tests/rpg-browser.cjs); rc=$?; echo "browser exit=$rc"; [ $rc -ne 0 ] && fail=1
fi
if [ -d sites-v23/node_modules ]; then
  (cd sites-v23 && npx tsc --noEmit && npm run lint); rc=$?; echo "tsc+lint exit=$rc"; [ $rc -ne 0 ] && fail=1
else
  echo "SKIP tsc+lint (sites-v23/node_modules not installed)"
fi
echo "GATE RESULT: $([ $fail -eq 0 ] && echo PASS || echo FAIL)"
exit $fail
