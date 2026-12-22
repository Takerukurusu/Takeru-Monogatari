# 6.2 本月财务展望 / Monthly finance outlook / 今月の家計見通し

## 中文

- 资产页在「月度收支」下方新增只读「本月财务展望」：本月已记收入/支出/结余、支出笔数、与上月同期及上月全月的支出对比、日均支出与按节奏估算的月末支出。默认折叠，折叠行只显示月份进度，不显示金额，与财务面板默认隐藏金额一致；展开才看数字，不显示任何流水标题或备注。
- 口径与 `funds().cashflow` 一致：只数已记流水（section 10、kind 6 收入 / 7 支出），归档行排除、仍关联的车辆支出保留；账户余额行不进入，不自动增减余额，车辆消费不重复计。
- 月末数字只是按已记流水的节奏估算（已记支出 × 本月天数 ÷ 已过天数），不是预算；本月前两天或尚无已记支出时不估算。未来/无效日期不计。
- 附带修复：适配器 `validDay` 对 `2026-13-01` 这类月份越界日期原先会抛错，现返回无效并跳过（旧支出路径同样受益），有回归测试覆盖。
- 未加载真实存档时不渲染（与模块面板、本周回顾、升级展望同一契约）；不写存档、不改规则。

## English

- The assets page gains a read-only monthly finance outlook under 月度收支: recorded income/expense/net this month, expense count, comparison with the same period last month and last month in full, daily average expense, and a pace-based month-end expense estimate. It starts collapsed showing only month progress, no amounts, matching the Finance panel's default-hidden posture; expanding reveals figures, never flow titles or notes.
- Same rules as `funds().cashflow`: recorded flows only (section 10, kind 6 income / 7 expense), archived rows excluded except still-linked garage rows; balance rows never enter, balances are untouched, vehicle spending is not double-counted.
- The month-end figure is only a pace estimate from recorded flows (expense so far × days in month ÷ days elapsed), not a budget; it is withheld in the first two days or when no expense is recorded yet. Future/invalid dates never count.
- Also fixed: the adapter's `validDay` used to throw on out-of-range months such as `2026-13-01`; it now returns invalid and skips the row (the older expense path benefits too), covered by a regression test.
- Renders nothing until the real save has loaded, same contract as the module panel, weekly review and level outlook; never writes the save or changes rules.

## 日本語

- 資産画面の「月間収支」の下に読み取り専用の「今月の家計見通し」を追加：今月の記録済み収入・支出・差引、支出件数、先月同期および先月全月との比較、1日平均支出とペースによる月末支出の推定。初期状態は折りたたみで月の進捗のみ表示し金額は出しません（家計パネルの初期非表示と統一）。展開しても明細タイトルやメモは表示しません。
- 集計は `funds().cashflow` と同じ：記録済み入出金のみ（section 10、kind 6 収入 / 7 支出）、保管行は除外し連携中の車両費は保持。残高行は含めず、残高は変更せず、車両費の二重計上もありません。
- 月末の数字は記録済み分からのペース推定（支出累計 × 月の日数 ÷ 経過日数）であり予算ではありません。月初2日間、または支出記録がない場合は推定しません。未来・無効な日付は除外します。
- あわせて修正：アダプタの `validDay` が `2026-13-01` のような範囲外の月で例外を投げていた問題を、無効として読み飛ばすよう直しました（従来の支出経路も対象）。回帰テスト付き。
- 実セーブ読込前は何も表示しません（モジュールパネル・今週の振り返り・レベルアップ見通しと同じ契約）。セーブ書き込みもルール変更も行いません。
