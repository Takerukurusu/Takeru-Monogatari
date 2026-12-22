# 6.2 升级展望 / Level outlook / レベルアップ見通し

## 中文

- 角色页新增只读「升级展望」：本级进度条、还差多少 EXP、近 7/28 天结算、按近 28 天节奏估算的升级日期、未结算任务预设 EXP 合计（不显示标题）。
- 等级状态直接取 `restore()`，与正式结算同一口径；`exp/lv/progress` 不满足 `exp = 50·lv·(lv−1) + progress` 时不渲染，宁缺勿错。
- 节奏只数首次结算（种子已完成预付、每项任务只计一次），未来/无效日期不计。近 28 天无结算或节奏慢到估算超过两年时，不给日期。估算不是目标，不催促、不发奖、不写存档。
- 未结算合计只含可一次性结算的任务：非归档、非已取消、未结算、非周常/每日（其结算为 0）；实际完成并由本人确认后才计入经验。
- 未加载真实存档时不渲染（与模块面板、本周回顾同一契约）。

## English

- The character page gains a read-only level outlook: progress bar, EXP remaining, settled EXP over the last 7/28 days, a pace-based level-up estimate, and the preset XP total of unsettled quests (no titles shown).
- Level state comes from `restore()` itself; if `exp/lv/progress` break the identity `exp = 50·lv·(lv−1) + progress`, nothing renders rather than a wrong remainder.
- Pace counts first awards only (seed-completed quests are pre-paid); future/invalid days never count. No recent awards, or a pace implying over two years, means no date is shown. The estimate is not a target; it never awards EXP or writes the save.
- The unsettled total covers only quests that can still settle once: not archived, not cancelled, not already paid, not recurring. EXP counts only after actual completion confirmed by the player.
- Renders nothing until the real save has loaded, same contract as the module panel and weekly review.

## 日本語

- キャラクター画面に読み取り専用の「レベルアップ見通し」を追加：進捗バー、残り EXP、直近7/28日の精算、直近28日のペースによる推定日、未精算クエストの設定 EXP 合計（タイトルは表示しません）。
- レベル状態は `restore()` そのものから取得します。`exp = 50·lv·(lv−1) + progress` を満たさない場合は誤表示を避けて何も表示しません。
- ペースは初回精算のみを数え（初期クリア済みは精算済み）、未来・無効な日付は除外します。直近28日に精算がない、または2年超の推定になる場合は日付を表示しません。推定は目標ではなく、EXP 付与もセーブ書き込みも行いません。
- 未精算合計は一度だけ精算できるクエストのみ（保管・中止・精算済み・繰り返しを除く）。実際に完了し本人が確認して初めて経験値になります。
- 実セーブ読込前は何も表示しません（モジュールパネル・今週の振り返りと同じ契約）。
