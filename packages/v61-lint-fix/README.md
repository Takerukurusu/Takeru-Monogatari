# 《猛物語》6.1 · Lint correction · HOLD

Base #74 `9c2047644eff79a21e2e6ed9d09065a6abf3307a`. Original overlay manifest `360dcb5a67033042ed3cc371bfa229841d0f7c660d4661132685f2eee7d0e061`. The correction applies to the **assembled output**, not directly to `sites-v23` in the source branch. `pins.json` verifies the before/after bytes of all 11 touched files. No dependency, rule configuration, database schema or deployment changes.

```sh
# From this unbound checkout; Node 24 + Python 3.12, existing Playwright/canvas tools
python3 -B packages/v61-lint-fix/verify.py ../candidate-lint
# In candidate-lint/sites-v23, install the exact locked dependencies using the existing approved local tooling:
npm run lint
npm run build
./node_modules/.bin/tsc --noEmit --incremental false
```

## 中文
- 修正全部 19 个 Lint 错误，不禁用规则。API/MCP、照片和备份路径只补类型描述；搜索查询重置与索引限幅、隐私展示使用外部存储订阅、动画回调可取消、累计经验使用纯前缀求和。保留保存、加密、鉴权、恢复规则和原有缓存边界。
- 完整 #74 源树验证后，另在修复输出上重新运行原有 174 项（126+17+10+21）、中日文模拟 JSX、PNG、按需入口，以及新增的年度累计/搜索/隐私门/动画取消契约测试；均通过。完整 lint：0 错误、58 警告；tsc 与 build 均通过。未运行真实浏览器或 iPhone，不把模拟结果当真机结论。
- 仅隔离副本与虚构数据，无额外服务费用。回退：重新生成原 #74，不应用本补丁。保留 #71 并发撤销保护。等待 Muse 独立复验、制作人批准和 Personal 正式发布。

## English
- Resolve all 19 lint errors without disabling rules. Typed request/backup/photo data, clamp/reset search selection, external-store privacy gate, cancellable animation callbacks, pure annual prefix totals. No changes to save/auth/crypto/recovery rules or cache boundaries.
- Original #74 and patched 174/174 regressions passed, plus mock CN/JA rendering, PNG, deferred loader and focused annual/search/privacy/animation contracts. Full lint: 0 errors, 58 warnings; tsc and build passed. No real browser or iPhone measurement.
- Fictional fixtures and an unbound checkout only. No added paid services. To roll back, regenerate #74 without this patch. Retain #71; HOLD pending Muse review, producer approval and Personal release.

## 日本語
- ルールを無効化せず、Lint エラー19件を解消。型注釈、検索選択位置、外部ストアによる展示モード、取消可能なアニメーション、年間累計の純粋計算を修正。保存・認証・暗号化・復元の規則とキャッシュ境界を維持。
- 元の #74 と修正後の174項目を再検証し、全て合格。中日文モック、PNG、遅延読込、累計・検索・展示ゲート・アニメーション取消の追加検証も合格。Lint 0エラー・58警告、tsc・build 合格。実ブラウザー・iPhoneは未検証。
- 未接続のコピーと架空データのみ。追加費用なし。元に戻す場合はパッチを適用せず #74 を再生成。#71 を維持し、Muse の確認・制作者の承認・Personal の公開待ち。
