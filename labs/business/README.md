# Business QA · index · 2026-12-23 JST

Latest / 最新 / 最新: [QA33](QA33.md) · 53 visible branches through 2026-12-22T22:08:57Z (Dec 23 JST).

- No new Muse/#123 implementation. [QA29](QA29.md) B01–B10 main handover matrix, five-minute checklist; [QA33](QA33.md) morning delta.
- New lab-only cache publication oracle 7/7 (complete pair, stale attempts/sessions, eviction/repair and explicit rollback). [QA25](QA25.md)/[QA28](QA28.md) cache HOLD remains; no product patch.
- [QA32](QA32.md) focus prefix oracle 6/6, 250 graphs; [QA31](QA31.md) picker validity oracle 5/5, 200 graphs; [QA30](QA30.md) pressure baseline. Device performance unverified.
- #123 `0bd826dcd46b61f43fe136d4360a3961b04e5ee1` public applied draft; [QA27](QA27.md) repin, [QA26](QA26.md) contract, [QA24](QA24.md) mixed wiring, [QA23](QA23.md) owner gate. [handover evidence](branch-retention-20261222.md).


---


进度 / Progress / 進捗 — #76 → #77 → #79 · checked through 2026-12-21T17:10:29Z (Issue #79). #78 separate scope. Node 24.24.0 · Git 2.56.1.

| 批次 / Batch / 対象 | SHA | 依赖与状态 / Dependency and status / 依存と状態 |
|---|---|---|
| #14 V29 | `662b3def28fbbbfadd3ed38d9f300fd6bbd06c70` | 已上线参照 / released reference / 公開済み基準 · assembled 6.1 · 174/174 |
| #76 | `33fe10a32545a912bda60ff695496aea2f92ae52` | 662b3def → tools only · 已验 / verified / 検証済み · prior 24/24 |
| #77 | `0ed712e475bba46ee4ee844ac7f6f0fc1a98cfe6` | 662b3def → weekly · HOLD · 19/20 |
| #79 | `40a7bd3f458e95d49f023bd763f4d059e06b4745` | #77 → level · HOLD · 27/28 · #76 gate 25/26 files |

## 中文

- 以 #14 回执为准。原始目录未叠加修复包。先保留 V29，单独取 #76 工具，再将 #77 的增量移植到组装版，最后接 #79。两者都改动页面和适配器，#79 已包含 #77。隔离三方试合时，两版相对组装版各有 4 处页面冲突。不要整页覆盖。适配器无文本冲突。未验证合入后的构建。失败时丢弃试合副本，回到组装版。
- 两版都卡在面板测试的固定导入列表和面板紧邻日历的假设。仅在副本中让两条断言精确匹配新增导入及周回顾位置，各 7/7。原门禁仍失败。#79 原始目录类型检查通过。原始基线和两候选 ESLint 均为 18 错误、57 警告，不能据此推断线上状态。
- B01/B02/B07 初测。模拟断网、双端丢回执重试，保留重复加分和旧快照丢失后续事件的反例。#79 只读逻辑验证东京跨周、快照后重放、10/20 年每日双投，分别只计 3653/7305 次。未测真实传输、旧格式导入或真机。B04 已定位门禁失败。下一步 B03 隐私与缓存。

## English

- Use the #14 receipt. The raw tree lacks applied patches. Keep V29, take #76 tooling separately, port #77 onto the assembled output, then apply #79. Both touch the page and adapter. #79 includes #77. Offline three-way probes against the assembly produced four page conflicts each and no textual adapter conflict. Avoid page replacement. No integrated build yet. Discard the trial copy to revert.
- Both fail the panel test on exact import names and calendar adjacency. Matching the new imports and intervening weekly view in temporary assertions yielded 7/7 each. The original gate remains red. Raw #79 passes type checking. Raw baseline and both candidates each show 18 ESLint errors and 57 warnings. This does not describe the live release.
- B01/B02/B07 initial probe. Two simulated clients retry after disconnection and lost acknowledgement. Negative controls retain double credit and stale snapshot loss. Read-only #79 logic covers Tokyo week rollover, snapshot replay and duplicate daily deliveries across 10/20 years with 3653/7305 credits. No transport, legacy file import or device test. B04 gate failure isolated. Next B03 privacy and cache.

## 日本語

- #14 の公開記録を基準とする。素のツリーには修正パッチが未適用。V29 を維持し、#76 のツールを別に取り込み、組立済みの版へ #77、次に #79 の差分を移植する。両方がページとアダプターを変更し、#79 は #77 を含む。隔離した三方向マージでは各版のページに競合が 4 件あり、アダプターのテキスト競合はゼロ。ページ全体の上書きを避ける。統合ビルドは未検証。試行用コピーを破棄して元に戻す。
- 両版でパネル試験の固定インポートとカレンダー隣接の条件が不一致。コピーで追加のインポートと週次表示の位置に合わせると各 7/7。元のゲートは失敗のまま。#79 の素のツリーは型検査に合格。素の基準と両候補は各 ESLint エラー 18 件、警告 57 件。公開版の結果とは区別する。
- B01/B02/B07 初回。通信断と応答消失後の二端末の再試行を模擬。二重加算と古いスナップショットによる後続記録の消失を反例として残した。#79 の読取ロジックで東京の週境界、復元後の再生、10/20 年の毎日二重配送を検証し、加算は各 3653/7305 回。実通信、旧形式の取込、実機は未検証。B04 の失敗箇所を特定。次は B03 のプライバシーとキャッシュ。

## 复现 / Reproduce / 再現

独立副本，已有依赖，禁止联网 / Separate offline copies with installed dependencies / 既存依存を使用する隔離コピー。  
#14 candidate → fresh output outside checkout

```sh
python3 -B packages/v61-warning-fix/verify.py ../assembled
# Run from a workspace containing raw, assembled and candidate copies.
git merge-file -p assembled/sites-v23/app/page.tsx raw/sites-v23/app/page.tsx candidate/sites-v23/app/page.tsx >/dev/null
```

#77 or #79 raw + #76 tools · targeted panel, adapter and new views

```sh
export TZ=Asia/Tokyo
node --import ./tools/ts-resolve-hook.mjs --test tools/test_module_adapter.mjs tools/test_panel_wire.mjs tools/test_v62_*.mjs
(cd sites-v23 && node_modules/.bin/eslint . --ignore-pattern dist --ignore-pattern .next)
# #79 only
node tools/run_v61_gate.mjs --json
(cd sites-v23 && node_modules/.bin/tsc --noEmit --incremental false)
```

[模拟器 / Simulator / シミュレーター](offline.test.mjs) · standalone 2/2 · copy into #79 at the same path for 6/6 per zone

```sh
node --test labs/business/offline.test.mjs
for zone in Asia/Tokyo UTC; do
  TZ=$zone QA_VIEWS=1 node --import ./tools/ts-resolve-hook.mjs --test labs/business/offline.test.mjs
done
```

## 5 分钟手机验收草案 / Five-minute mobile plan / 5 分間のスマホ確認案

仅限虚构数据，未执行 / Synthetic only, pending / 架空データ限定、未実施

| min | 中文 | English | 日本語 |
|---|---|---|---|
| 0–2 | 任务大厅展开再收起本周回顾。折叠不显示支出，标题不外露，日历可用。 | Expand and close the weekly view in quests. No collapsed spend or quest titles. Check calendar access. | クエストで週次表示を開閉。閉じたら支出は非表示。件名が出ずカレンダーが使える。 |
| 2–4 | 角色页检查升级展望。28 天无结算时不显示预计日期，进度不溢出。 | Open character outlook. Expect no date after 28 inactive days and no progress overflow. | キャラクターの見通しで 28 日間加算なしなら予測日は出ず、進捗がはみ出さない。 |
| 4–5 | 切换中日文，重进两页。重复加分、支出泄露或按钮被遮挡均暂停验收。 | Switch Chinese/Japanese and revisit. Stop for duplicate credit, exposed spending or obstructed buttons. | 中日切替後に再訪。二重加算、支出の露出、ボタンの隠れがあれば中止。 |
