# 6.2 车库展望 / Garage outlook / ガレージ見通し

## 中文

- 车库页顶部新增只读「车库展望」：表显与距下次换油里程（超过则显示超出数）、近 28 天骑行节奏与按此节奏预计到换油里程的天数、上次加油与满箱油耗、近 28 天与本月车库支出、保养提醒汇总。默认折叠，折叠行只显示表显与换油余量，支出金额展开才看；不显示任何记录标题或备注。
- 口径与车库页本身一致：表显/上次换油/下次换油直接取 `bike()`，保养提醒取 `maintenance()`，记录只数 section 7 未归档行；关联的财务流水是另一本账，不在此重复计。若 `下次换油 ≠ 上次换油 + 1500 km`，整块拒绝渲染，避免出现第二套换油日程。
- 换油预计天数只在近 28 天内有至少一周跨度、且表显确实增长的记录时估算；油耗只在两次满箱加油之间计算（里程差 ÷ 后一次加油量），并给出满箱平均。两者都标注为按已记记录估算，不是承诺。未来/无效日期不计。
- 未加载真实存档时不渲染（与模块面板、本周回顾、升级展望、财务展望同一契约）；不写存档、不改规则。

## English

- The garage page gains a read-only garage outlook at the top: odometer and distance to the next oil change (or how far past it), recent 28-day riding pace with an ETA in days to the oil-change mileage, last fill and full-tank fuel consumption, garage spend for the last 28 days and this month, and the maintenance-reminder summary. It starts collapsed showing only odometer and oil distance; spend amounts appear on expand, and entry titles/notes never show.
- Same figures as the garage page itself: odometer / last oil / next oil come straight from `bike()`, maintenance alerts from `maintenance()`, entries are section 7 non-archived rows only; linked finance flows are a separate ledger and are not double-counted. If `next oil ≠ last oil + 1500 km`, the whole block refuses to render rather than print a second oil schedule.
- The oil ETA is estimated only when odometer readings inside the last 28 days span at least a week and show real distance gained; consumption is computed only between two full fills (km gained ÷ litres of the later fill), with a full-tank average. Both are labelled estimates from recorded entries, never promises. Future/invalid dates never count.
- Renders nothing until the real save has loaded, same contract as the module panel, weekly review, level outlook and finance outlook; never writes the save or changes rules.

## 日本語

- ガレージ画面の上部に読み取り専用の「ガレージ見通し」を追加：走行距離と次回オイル交換までの残り（超過時は超過分）、直近28日の走行ペースとそのペースでの交換距離到達までの推定日数、前回給油と満タン燃費、直近28日と今月のガレージ支出、整備リマインダーの概要。初期状態は折りたたみで走行距離と交換残りのみ表示し、支出金額は展開時に表示。記録タイトルやメモは出しません。
- 数値はガレージ画面自体と同一：走行距離・前回交換・次回交換は `bike()` から、整備リマインダーは `maintenance()` から取得し、記録は section 7 の未保管行のみ。連携した家計明細は別帳簿のため二重計上しません。`次回交換 ≠ 前回交換 + 1500 km` の場合は、第二の交換スケジュールを表示しないよう全体を表示しません。
- 交換までの推定日数は、直近28日以内の走行記録が1週間以上にわたり実際に距離が伸びている場合のみ推定します。燃費は満タン給油2回の間でのみ計算し（距離差 ÷ 後回の給油量）、満タン平均も出します。いずれも記録済み分からの推定と明記し、約束ではありません。未来・無効な日付は除外します。
- 実セーブ読込前は何も表示しません（モジュールパネル・今週の振り返り・レベルアップ見通し・家計見通しと同じ契約）。セーブ書き込みもルール変更も行いません。
