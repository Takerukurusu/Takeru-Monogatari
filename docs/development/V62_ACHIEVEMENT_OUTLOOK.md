# 6.2 成就展望 / Achievement outlook / 実績見通し

## 中文

- 成就页（成就殿堂上方）新增只读「成就展望」：图鉴收录总数与四类分布（普通 / 可装备称号 / 系列 / 隐藏）、离下一个图鉴节点（10 / 20 / 30 / 50 / 75 / 100 / 150 / 200 / 300 条）还差几条、带等级记录数与占比、最高等级、系列组数 / 已集齐组数 / 系列进度合计与百分比、离集齐最近的一组还差多少、隐藏徽章已解锁 / 总数与还差枚数、站内已结算次数、近 28 天结算次数、上次结算距今天数、离下一个结算节点还差几次及按近 28 天节奏的估算日期（明确标注估算、不是目标；近 28 天无结算则不估算）、图鉴带日期条数与年份跨度。默认折叠，折叠行只显示图鉴总数、隐藏徽章与已结算次数。
- 口径与成就殿堂本身一致：记录取 section 3 且未归档的同一批行，全部数字由 `achievement-logic` 的 `achievementStats` / `badgeStates` 本身算出，结算日取与 `restore()` 一致的首次结算事件，因此与下方殿堂数字不会互相矛盾。适配器只输出计数、系列进度对与日期，不输出标题、备注或徽章名称。
- 快照不一致（分类合计不等于总数、等级合计超过总数、系列进度越界、徽章数越界、结算日在未来或乱序、带日期条数超过总数）时不渲染，不猜。
- 未加载真实存档时不渲染（与模块面板、本周回顾、升级展望、财务展望、车库展望、年度展望、存档展望、探索展望同一契约）；不写存档、不解锁徽章、不结算 EXP、不推荐下一个任务、不改规则。

## English

- The achievement page gains a read-only achievement outlook above the hall: collection total with the four-kind split (normal / equippable title / series / hidden), distance to the next collection milestone (10 / 20 / 30 / 50 / 75 / 100 / 150 / 200 / 300), ranked-record count and share, highest rank present, series group count / completed groups / combined series progress and percent, how far the closest series is from complete, hidden badges unlocked / total and remaining, in-site settlement count, settlements in the last 28 days, days since the last settlement, distance to the next settlement milestone with a pace-based estimate date from the last 28 days (labelled an estimate, not a target; no estimate when the window has no settlement), and dated-record count with year span. It starts collapsed showing only the collection total, badges and settlement count.
- Same figures as the hall itself: records are the same section-3, non-archived rows, every number comes from `achievement-logic`'s own `achievementStats` / `badgeStates`, and settlement days are the first-award events matching `restore()`, so the outlook cannot disagree with the hall below. The adapter emits only counts, series progress pairs and days, never titles, notes or badge names.
- An inconsistent snapshot (kind split not summing to the total, rank counts above the total, out-of-range series progress or badge counts, future or out-of-order settlement days, dated count above the total) renders nothing instead of guessing.
- Renders nothing until the real save has loaded, same contract as the module panel, weekly review, level outlook, finance outlook, garage outlook, annual outlook, save outlook and explore outlook; never writes the save, unlocks a badge, awards EXP, suggests the next quest, or changes rules.

## 日本語

- 実績画面（実績殿堂の上部）に読み取り専用の「実績見通し」を追加：図鑑収録総数と4分類（通常／装備可能／シリーズ／隠し）の内訳、次の図鑑節目（10／20／30／50／75／100／150／200／300件）までの残り、ランク付き記録の件数と割合、最高ランク、シリーズ組数／コンプリート組数／シリーズ進捗合計と割合、コンプリートに最も近い組の残り、隠しバッジの解放数／総数と残り、サイト内精算回数、直近28日の精算回数、前回精算からの日数、次の精算節目までの残りと直近28日のペースによる推定日（推定であり目標ではないと明示。直近28日に精算がなければ推定しません）、日付付き記録の件数と年の幅。初期状態は折りたたみで、図鑑総数・隠しバッジ・精算回数のみ表示します。
- 数値は殿堂自体と同一：記録は section 3・未アーカイブの同じ行で、全数値は `achievement-logic` の `achievementStats` / `badgeStates` 自体から算出し、精算日は `restore()` と一致する初回精算イベントのため、下の殿堂と矛盾しません。アダプターが出力するのは件数、シリーズ進捗の組、日付のみで、タイトル・メモ・バッジ名は出しません。
- スナップショットが不整合（分類合計が総数と不一致、ランク合計が総数超過、シリーズ進捗やバッジ数の範囲外、未来または順序の乱れた精算日、日付付き件数が総数超過）の場合は推測せず表示しません。
- 実セーブ読込前は何も表示しません（モジュールパネル・今週の振り返り・レベルアップ見通し・家計見通し・ガレージ見通し・年間見通し・セーブ見通し・探索見通しと同じ契約）。セーブ書き込み、バッジ解放、EXP 精算、次のクエストの提案、ルール変更は行いません。
