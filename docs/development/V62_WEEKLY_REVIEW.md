# 6.2 本周回顾 / Weekly review / 今週の振り返り

任务大厅模块面板旁新增只读「本周回顾」：本周（周一至周日，东京日）完成数与逐日分布、活跃天数、获得 EXP、本周支出及与上周同期的差额。数据全部来自真实记录（`module-adapter.weeklyData`），未加载存档时不渲染；折叠行只显示完成数与 EXP，支出金额展开后才显示，不显示任务标题。EXP 按 `restore()` 语义计算：种子已完成任务预付、每项任务只计首次结算。未来日期不计入。站内版本号随 6.2 候选更新为 6.2（未发布）。

A read-only weekly review next to the module panel in the quest hall: completions this Tokyo week (Mon–Sun) with per-day counts, active days, EXP gained, and expense versus the same elapsed span last week. All figures derive from real records (`module-adapter.weeklyData`); nothing renders before the save loads. The collapsed line shows counts and EXP only; expense appears after expanding; no quest titles. EXP mirrors `restore()`: seed-completed quests are pre-paid and only the first award per quest counts. Future-dated rows never count. The in-site version moves to 6.2 with this candidate (not released).

クエストホールのモジュールパネル横に読み取り専用の「今週の振り返り」を追加。今週（月〜日、東京日）のクリア数と日別分布、活動日数、獲得 EXP、今週の支出と先週同期との差額を表示。すべて実記録（`module-adapter.weeklyData`）由来で、セーブ未読込時は表示しない。折りたたみ行は件数と EXP のみ、支出は展開後に表示し、クエスト名は出さない。EXP は `restore()` と同じ意味論（シード完了済みは支払済み、各クエスト初回のみ）。未来日は数えない。サイト内バージョンは 6.2 候補に合わせて 6.2（未公開）。

## 验证 / Verification / 検証

```sh
TZ=Asia/Tokyo node --import ./tools/ts-resolve-hook.mjs --test tools/test_v62_weekly_review.mjs tools/test_module_adapter.mjs
# 13/13 pass (invented data only)
node tools/run_v61_gate.mjs   # full gate in a complete copy before merge
```
