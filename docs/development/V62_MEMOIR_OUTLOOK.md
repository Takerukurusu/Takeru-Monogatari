# 6.2 回忆展望 / Memoir outlook / 思い出見通し

## 中文

- 回忆录页（编年史下方、回忆时间线之前）新增只读「回忆展望」：时间线总条数、手写回忆 / 任务完成与里程碑 / 带照片条数、离下一个时间线节点（10 / 25 / 50 / 75 / 100 / 150 / 200 / 300 / 500 条）还差几条、四章分布（来日前 / 初到成田 / 成家与搬迁 / 猛物語上线后）、覆盖月数与最密集月份、最早到最晚的日期与跨度天数、最长安静期、近 28 天新增条数、最近一条距今天数；日期在未来的条目单独计数、不计入近期、不会让距今天数变负。默认折叠，折叠行只显示总条数、手写与照片数，不露标题与备注。
- 口径与回忆时间线本身一致：事件集与 `collection.tsx` 的 `Memoir` 完全相同——手写 section 15 条目、已完成非周期任务（按首次完成日的东京日期计，种子已完成任务保留原记录日期）、以及无对应条目时的时间线内置里程碑（2026-09-02 购入 V125S、2026-12-19 猛物語 6.0 上线）；章节边界也与时间线相同，因此与下方时间线数字不会互相矛盾。适配器只输出日期与手写/照片标记，不输出标题、备注或媒体编号。推导日期不是真实日历日的条目不计入展望（时间线按原始字符串排序），不猜。
- 快照不一致（日期无效、手写/照片标记非布尔、非手写事件带照片标记）时不渲染。
- 未加载真实存档时不渲染（与模块面板、本周回顾及各展望同一契约）；不写存档、不新增回忆、不结算 EXP、不改规则。

## English

- The memoir page gains a read-only memoir outlook between the chronicle and the timeline: timeline total, hand-written memories / quest completions and marks / photo entries, distance to the next timeline milestone (10 / 25 / 50 / 75 / 100 / 150 / 200 / 300 / 500), the four-chapter split (before Japan / arrival in Narita / marriage and moving / after launch), months covered and the busiest month, earliest-to-latest dates with span in days, the longest quiet stretch, entries added in the last 28 days, and days since the latest entry. Future-dated entries are counted separately, never as recent, and never make the days-since figure negative. It starts collapsed showing only the total, hand-written and photo counts, never a title or note.
- Same figures as the timeline itself: the event set mirrors `collection.tsx` `Memoir` exactly — hand-written section-15 entries, completed non-recurring quests (dated by first transition into completed, Tokyo day; seed-completed quests keep their recorded date), and the timeline's two built-in marks when no matching entry exists (2026-09-02 V125S purchase, 2026-12-19 launch) — with the same chapter boundaries, so the outlook cannot disagree with the timeline below. The adapter emits only days and written/photo flags, never titles, notes or media ids. Entries whose derived day is not a real calendar day are excluded from the outlook (the timeline sorts them as raw strings) instead of being guessed.
- An inconsistent snapshot (invalid day, non-boolean flags, a photo flag on a non-written event) renders nothing.
- Renders nothing until the real save has loaded, same contract as the module panel, weekly review and the other outlooks; never writes the save, adds a memory, awards EXP, or changes rules.

## 日本語

- 思い出画面（年代記の下、タイムラインの前）に読み取り専用の「思い出見通し」を追加：タイムライン総件数、手書きの思い出／クエスト完了と節目／写真付きの件数、次の節目（10／25／50／75／100／150／200／300／500件）までの残り、4章の内訳（来日前／成田到着／結婚と引越し／公開以降）、対象月数と最も多い月、最古から最新までの日付と日数、最も長い空白、直近28日の追加件数、最新からの日数。未来の日付の記録は別に数え、直近には含めず、経過日数が負になることもありません。初期状態は折りたたみで、総件数・手書き・写真の数のみ表示し、タイトルやメモは出しません。
- 数値はタイムライン自体と同一：イベント集合は `collection.tsx` の `Memoir` と完全に同じで、手書きの section 15 記録、完了済みの非周期クエスト（初回完了の東京日付。初期完了クエストは記録日を保持）、対応記録がない場合の内蔵節目（2026-09-02 V125S購入、2026-12-19 公開）を含み、章の境界も同じため、下のタイムラインと矛盾しません。アダプターが出力するのは日付と手書き／写真の印のみで、タイトル・メモ・メディア番号は出しません。導出日が実在の日付でない記録は推測せず見通しから除きます（タイムラインでは文字列として並びます）。
- スナップショットが不整合（無効な日付、印が真偽値でない、手書きでない記録に写真の印）の場合は表示しません。
- 実セーブ読込前は何も表示しません（モジュールパネル・今週の振り返り・他の見通しと同じ契約）。セーブ書き込み、思い出の追加、EXP 精算、ルール変更は行いません。
