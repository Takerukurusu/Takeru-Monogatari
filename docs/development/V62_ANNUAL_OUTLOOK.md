# 6.2 年度展望 / Annual outlook / 年間見通し

## 中文

- 年度回顾页「年度足迹」下方新增只读「年度展望」：该年完成总数、逐月分布与最活跃月份、活跃天数、最长连续完成天数、主攻类别、与上一年的对比，以及当前年份按目前节奏估算的全年完成数与剩余天数。默认折叠，折叠行显示总数与最活跃月份；不显示任何任务标题或备注。
- 口径与年度回顾页本身一致：完成记录直接取 `annualCompletions()`（逐年调用），展望总数与同页「年度足迹」计数必然相同；适配器只输出完成日期与类别。未来年份不做同比与估算；无效日期不计。
- 同比口径：当前年份与去年同期（同月日截止，2 月 29 日在平年钳到 2 月 28 日）对比；往年与上一年全年对比。全年估算只在当前年份已过至少 30 天且已有完成记录时出现，按已过天数等比放大，并标注为按已记完成估算、不是目标。
- 未加载真实存档时不渲染（与模块面板、本周回顾、升级展望、财务展望、车库展望同一契约）；不写存档、不改规则、不结算 EXP。

## English

- The annual review page gains a read-only annual outlook under the year summary: total completions for the selected year, monthly distribution with the most active month, active days, longest completion streak, top category, comparison with the previous year, and for the current year a pace-based year-end estimate with days remaining. It starts collapsed showing the total and most active month; quest titles/notes never show.
- Same figures as the annual page itself: completions come straight from `annualCompletions()` (run per year), so the outlook total always matches the year-summary count on the same page; the adapter emits only completion day and category. Future years get no comparison or estimate; invalid dates never count.
- Comparison rules: the current year compares against the same period last year (same month-day cutoff, Feb 29 clamping to Feb 28 in non-leap years); past years compare against the full previous year. The year-end estimate appears only once at least 30 days of the current year have elapsed with completions recorded, scaled by elapsed days and labelled an estimate from recorded completions, not a target.
- Renders nothing until the real save has loaded, same contract as the module panel, weekly review, level outlook, finance outlook and garage outlook; never writes the save, changes rules, or awards EXP.

## 日本語

- 年間記録画面の年間サマリーの下に読み取り専用の「年間見通し」を追加：選択年のクリア総数、月別分布と最も活発な月、活動日数、最長連続クリア日数、中心カテゴリ、前年との比較、そして今年については現在のペースによる年間推定と残り日数。初期状態は折りたたみで総数と最も活発な月のみ表示。任務タイトルやメモは出しません。
- 数値は年間記録画面自体と同一：完了記録は `annualCompletions()` から直接取得（年ごとに実行）するため、見通しの総数は同画面の年間サマリーと必ず一致します。アダプターが出力するのは完了日とカテゴリのみ。未来の年には比較も推定も出さず、無効な日付は除外します。
- 比較ルール：今年は昨年同期（同月日まで、2月29日は平年では2月28日に丸め）と比較し、過去の年は前年全体と比較します。年間推定は今年が30日以上経過し完了記録がある場合のみ、経過日数で比例換算して表示し、記録済み分からの推定であり目標ではないと明記します。
- 実セーブ読込前は何も表示しません（モジュールパネル・今週の振り返り・レベルアップ見通し・家計見通し・ガレージ見通しと同じ契約）。セーブ書き込み、ルール変更、EXP 精算は行いません。
