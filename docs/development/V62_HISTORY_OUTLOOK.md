# 6.2 历史展望 / History outlook / 履歴見通し

## 中文

- 历史记录页顶部（筛选栏之前）新增只读「历史展望」：记录总条数、任务 / 车库 / 财务 / 存档 / 其他五类分布、带 EXP 结算条数、离下一个记录节点（100 / 250 / 500 / 1000 / 2000 / 5000 / 10000 条）还差几条、覆盖月数与活跃天数、最密集月份与单日最多、最古到最新日期与跨度、最长安静期、近 7 / 28 天条数、连续记录天数、最近一条距今天数。默认折叠，折叠行只显示总条数、活跃天数与近 28 天条数，不露标题、备注与金额。
- 口径与历史页本身一致：页面列的是原始事件日志，展望也数原始日志（不做 effective() 折叠）；分类与 `history-page.ts` 的 `historyIndices` 完全相同——任务 section 0、车库 section 7/11/16、财务 section 10、存档 section 9/14、其余为其他，因此与下方筛选计数不会互相矛盾。适配器只输出东京日期、分类编号与结算标记，不输出标题、备注或金额。时间戳无法识别的行只计入总数并单独标注，不猜日期；日期在未来的行单独计数、不计入近期、不会让距今天数变负。
- 快照不一致（日期无效、分类越界、结算标记非布尔、有日期条数超过原始总数）时不渲染。
- 未加载真实存档时不渲染（与模块面板、本周回顾及各展望同一契约）；不写存档、不新增记录、不结算 EXP、不改规则。

## English

- The history page gains a read-only history outlook at the top, above the filter rail: total records, the five-way split (quests / garage / finance / save / other), rows carrying an EXP award, distance to the next record milestone (100 / 250 / 500 / 1000 / 2000 / 5000 / 10000), months covered and active days, the busiest month and busiest single day, earliest-to-latest dates with span, the longest quiet stretch, rows in the last 7 / 28 days, the current recording streak, and days since the latest row. It starts collapsed showing only the total, active days and last-28-days count, never a title, note or amount.
- Same figures as the page itself: the page lists the raw event log, so the outlook counts the raw log too (no effective() collapsing), with categories identical to `historyIndices` in `history-page.ts` — quests section 0, garage sections 7/11/16, finance section 10, save sections 9/14, everything else other — so it cannot disagree with the filter counts below. The adapter emits only the Tokyo day, category number and award flag, never titles, notes or amounts. Rows with an unusable stamp count toward the total only and are labelled as such instead of being guessed into a date; future-dated rows are counted separately, never as recent, and never make the days-since figure negative.
- An inconsistent snapshot (invalid day, out-of-range category, non-boolean award flag, more dated rows than the raw total) renders nothing.
- Renders nothing until the real save has loaded, same contract as the module panel, weekly review and the other outlooks; never writes the save, adds a record, awards EXP, or changes rules.

## 日本語

- 履歴画面の上部（フィルタ欄の前）に読み取り専用の「履歴見通し」を追加：記録総件数、任務／車庫／家計／セーブ／その他の内訳、EXP 精算付き件数、次の節目（100／250／500／1000／2000／5000／10000件）までの残り、対象月数と活動日数、最も多い月と1日最多、最古から最新までの日付と日数、最も長い空白、直近7／28日の件数、連続記録日数、最新からの日数。初期状態は折りたたみで、総件数・活動日数・直近28日の件数のみ表示し、タイトル・メモ・金額は出しません。
- 数値は画面自体と同一：画面が表示するのは生のイベントログなので、見通しも生ログを数えます（effective() の畳み込みなし）。分類は `history-page.ts` の `historyIndices` と完全に同じで、任務 section 0、車庫 section 7/11/16、家計 section 10、セーブ section 9/14、その他はその他です。そのため下のフィルタ件数と矛盾しません。アダプターが出力するのは東京日付・分類番号・精算の印のみで、タイトル・メモ・金額は出しません。時刻を判別できない行は総数にのみ数えて明示し、日付を推測しません。未来の日付の行は別に数え、直近には含めず、経過日数が負になることもありません。
- スナップショットが不整合（無効な日付、分類が範囲外、精算の印が真偽値でない、日付付き件数が総数を超過）の場合は表示しません。
- 実セーブ読込前は何も表示しません（モジュールパネル・今週の振り返り・他の見通しと同じ契約）。セーブ書き込み、記録の追加、EXP 精算、ルール変更は行いません。
