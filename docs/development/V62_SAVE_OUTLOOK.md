# 6.2 存档展望 / Save outlook / セーブ見通し

## 中文

- 存档中心 SAVE SLOT 001 卡片下方新增只读「存档展望」：最近一次真实备份的日期与距今天数、核对回执状态（今日已核对 / 待核变更数 / 恢复后失效 / 尚无记录）、事件与记录总数、近 7 天与近 28 天写入条数和活跃天数、最近一次写入日期。默认折叠，折叠行只显示 REV 与备份新旧；不显示任何任务标题、备注或记录编号。
- 口径与存档中心本身一致：REV 为原始日志长度（与卡片相同），事件天数与记录数取 `effective(log)`（恢复后视图），核对状态直接取 `audit()`，备份日期取页面已从 `/api?backups=1` 读到的真实最新备份日（`latestBackupDay`）。适配器只输出天数与计数。
- 备份新旧只是年龄读数：今天或昨天为「新」，一周内为「渐旧」，超过一周为「偏旧」并提示到下方存档区确认；备份列表无真实记录、或日期无效/在未来时显示「未记录」，绝不推测备份存在。输入与真实日志对不上（事件数与天数不一致）时不渲染。
- 未加载真实存档时不渲染（与模块面板、本周回顾、升级展望、财务展望、车库展望、年度展望同一契约）；不写存档、不触发备份、不改规则、不结算 EXP。

## English

- The save centre gains a read-only save outlook under the SAVE SLOT 001 card: latest real backup day and its age, audit receipt state (checked today / pending changes / invalidated by a restore / no record yet), total events and records, writes in the last 7 and 28 days with active days, and the most recent write day. It starts collapsed showing only REV and backup age; quest titles, notes and record ids never show.
- Same figures as the save centre itself: REV is the raw log length (as on the card), event days and the record count come from `effective(log)` (the post-restore view), the audit state comes straight from `audit()`, and the backup day is the real latest backup day the page already read from `/api?backups=1` (`latestBackupDay`). The adapter emits only days and counts.
- Backup freshness is a plain age reading: today/yesterday is fresh, within a week is aging, over a week is stale with a pointer to the vault below; with no real backup record, or an invalid/future day, it says unrecorded and never guesses a backup exists. Input that does not match the real log (event count vs day count) renders nothing.
- Renders nothing until the real save has loaded, same contract as the module panel, weekly review, level outlook, finance outlook, garage outlook and annual outlook; never writes the save, triggers a backup, changes rules, or awards EXP.

## 日本語

- セーブ画面の SAVE SLOT 001 カードの下に読み取り専用の「セーブ見通し」を追加：最新の実バックアップ日と経過日数、照合記録の状態（本日照合済み／未確認の変更数／復元により無効／記録なし）、イベントと記録の総数、直近7日・28日の書き込み件数と活動日数、最新の書き込み日。初期状態は折りたたみで REV とバックアップの新旧のみ表示。任務タイトル・メモ・記録番号は出しません。
- 数値はセーブ画面自体と同一：REV は生ログ長（カードと同値）、イベント日と記録数は `effective(log)`（復元後ビュー）、照合状態は `audit()` から直接取得し、バックアップ日は画面が `/api?backups=1` から読んだ実最新日（`latestBackupDay`）を使います。アダプターが出力するのは日付と件数のみです。
- バックアップの新旧は単なる経過日数の読みです：本日・昨日は新しい、1週間以内はやや古い、1週間超は古いとして下のセーブ欄での確認を案内します。実記録がない、または日付が無効・未来の場合は「未記録」と表示し、バックアップの存在を推測しません。実ログと一致しない入力（イベント数と日数の不一致）は表示しません。
- 実セーブ読込前は何も表示しません（モジュールパネル・今週の振り返り・レベルアップ見通し・家計見通し・ガレージ見通し・年間見通しと同じ契約）。セーブ書き込み、バックアップ実行、ルール変更、EXP 精算は行いません。
