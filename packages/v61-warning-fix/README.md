# 《猛物語》6.1 · Warning cleanup · HOLD

Parent `f9700f04b31749df4c9915379ca30e4b5366b57b` (the #74 lint correction). Only this package is added to the branch. The patch applies to the **assembled lint-fixed output**, not the original `sites-v23`. `pins.json` pins the exact before/after bytes of 13 source files. No dependencies, lockfiles, lint configs, database schema, storage bindings or deployment configuration changed.

```sh
# Unbound checkout; existing Node 24, Python 3.12, Playwright/canvas toolchain
python3 -B packages/v61-warning-fix/verify.py ../candidate-warning
# After installing exact locked dependencies in that isolated output using existing tooling:
cd ../candidate-warning/sites-v23
./node_modules/.bin/eslint . --ignore-pattern dist --ignore-pattern .next --max-warnings 0
./node_modules/.bin/tsc --noEmit --incremental false
npm run build
# From the checkout root, with the isolated project as argument:
node packages/v61-warning-fix/image-ssr.mjs ../candidate-warning/sites-v23
```

## 中文
- 58 项警告全部修复：36 未使用变量、15 图片、6 Hook 依赖、1 ARIA。未禁用规则。15 处图片均使用现有框架的 `Image` 并明确 `unoptimized`，保留原 URL 和 eager/lazy 语义；静态图片声明尺寸，私有照片无已知尺寸，不强制比例。私人 `/media` 地址和本机纪念卡 data URL 不走优化端点，不新增付费服务。保留原 CSS、视觉及保存/鉴权规则。
- 动画音量更新不重新触发引擎，胜利动画依然由 win 变化触发；调整搜索 combobox/listbox 关联、语言和弹窗的依赖；MCP 保养摘要明确列出原有公开字段并排除 service 对象。
- 原 174 项在补丁输出重跑；旧 JSX 图片 mock 仅新增 `next/image` → img 映射，断言不变。专项验证图片直出、ARIA、Hook、MCP 字段；真实 vinext/React SSR 用虚构输入验证原始 URL、无优化端点/响应式变体。完整 ESLint `--max-warnings 0`、tsc、build 通过。真实浏览器、iPhone、视觉布局或实测网速仍待独立验收。
- 继续 HOLD。回退时从父提交重组 lint-fixed 候选，不应用当前包。无正式站点、真实存档、费用或部署操作。

## English
- Fix all 58 warnings: 36 unused variables, 15 images, 6 hook dependencies, 1 ARIA attribute, without rule suppression. Use existing `Image` with `unoptimized`; explicit dimensions for known assets, auto aspect for private photos. Preserve direct original URLs, loading intent and CSS. Private media and local PNG never enter the optimization endpoint. No new service or cost.
- Keep sound/animation trigger semantics, link search combobox/listbox, synchronize language and dialog, explicitly project unchanged MCP maintenance summary keys (exclude service). No save/auth changes.
- Repeat all 174 regressions on final output. Adapt the old mock only to model unoptimized Image as img; assertions unchanged. Focused tests and real vinext/React SSR assert direct URLs without optimizer or srcset. Strict ESLint (zero warnings), tsc, build pass. Browser, physical iPhone, visual and network measurement remain open. Rollback: regenerate parent lint-fixed candidate without this package. HOLD.

## 日本語
- 58件の警告（未使用36、画像15、Hook依存6、ARIA1）をルールの無効化なしで修正。既存 `Image` を `unoptimized` で使用し、元URL・読込方式・CSSを維持。寸法が不明な非公開写真は比率を固定しない。非公開画像と端末生成PNGは最適化サービスへ送らない。
- 音と勝利演出の起動条件を維持、検索のcombobox/listbox関連、言語・ダイアログ依存、MCP保守要約の既存公開キーのみを明示。保存・認証の規則は変更しない。
- 修正後174項目を再実行。旧画像モックの変換のみ追加し、テストのassertは変更なし。個別検証・実際のvinext/React SSR、厳格Lint（警告ゼロ）、tsc/build合格。実ブラウザー、iPhone、レイアウト・通信速度は未検証。戻す場合は親のLint修正版を再生成。HOLD、費用・公開・実セーブ操作なし。
