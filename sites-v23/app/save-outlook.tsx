"use client"
import { useState } from "react"
import { useExpandableFocus } from "./expandable-focus-hook"
import { saveOutlook, type SaveInput } from "./save-logic"
// 6.2 save outlook for the save centre: read-only, derived only from
// the real event log, the real backup list and audit() via
// module-adapter saveData, so REV and the audit state agree with the
// slot card above it. Renders nothing until real data is loaded
// (same contract as ModulePanel / WeeklyReview). Backup age is a
// plain reading of the latest real backup day, never a promise that
// a backup exists when none was recorded.
export function SaveOutlook({
  data,
  today,
  ja = false,
}: {
  data?: SaveInput
  today: string
  ja?: boolean
}) {
  const [open, setOpen] = useState(false)
  const {summaryRef,sectionRef,markRestore}=useExpandableFocus(open)
  if (!data) return null
  const v = saveOutlook(data, today)
  if (!v) return null
  const t = (c: string, j: string) => (ja ? j : c)
  const backupText =
    v.backupAgeDays === null
      ? t("备份未记录", "バックアップ未記録")
      : v.backupAgeDays === 0
        ? t("今天已有备份", "本日バックアップ済み")
        : t(
            `最近备份 ${v.backupAgeDays} 天前`,
            `最新バックアップは ${v.backupAgeDays} 日前`,
          )
  const summary = t(
    `存档展望 · REV ${v.rev} · ${backupText}`,
    `セーブ見通し · REV ${v.rev} · ${backupText}`,
  )
  if (!open)
    return (
      <button
        type="button"
        ref={summaryRef}
        className="add"
        aria-expanded={false}
        onClick={() => setOpen(true)}
      >
        {summary}
      </button>
    )
  const auditText = v.auditReset
    ? t(
        "恢复后核对回执已失效，等下一次核对。",
        "復元により照合記録は無効です。次回照合待ちです。",
      )
    : v.auditCurrent
      ? t("今日的核对已完成且无待核变更。", "本日の照合は完了し、未確認の変更はありません。")
      : v.auditCheckedDay
        ? t(
            `上次核对在 ${v.auditCheckedDay}，之后有 ${v.auditPending} 条记录变更待核。`,
            `前回照合は ${v.auditCheckedDay}、以降 ${v.auditPending} 件の変更が未確認です。`,
          )
        : t("尚未收到核对记录。", "照合記録はまだありません。")
  return (
    <section ref={sectionRef} tabIndex={-1} aria-label={t("存档展望", "セーブ見通し")}>
      <h3>
        {t("存档展望", "セーブ見通し")}
        <em>REV {v.rev}</em>
      </h3>
      <p>
        {v.backupDay
          ? t(
              `最近一次真实备份在 ${v.backupDay}（${backupText}）。`,
              `最新の実バックアップは ${v.backupDay}（${backupText}）。`,
            )
          : t(
              "备份列表里还没有真实备份记录，这里不推测备份状态。",
              "バックアップ一覧に実記録がまだないため、状態は推測しません。",
            )}
        {v.backupState === "stale" &&
          t(
            "已超过一周，可在下方存档区确认备份。",
            "1週間以上経過しています。下のセーブ欄で確認できます。",
          )}
      </p>
      <p>{auditText}</p>
      <p>
        {t(
          `存档共 ${v.events} 条事件、涉及 ${v.records} 条记录；近 7 天写入 ${v.events7} 条，近 28 天写入 ${v.events28} 条（活跃 ${v.activeDays28} 天）。`,
          `セーブには ${v.events} 件のイベント、${v.records} 件の記録があります。直近7日で ${v.events7} 件、28日で ${v.events28} 件（活動 ${v.activeDays28} 日）書き込まれました。`,
        )}
        {v.lastEventDay &&
          t(
            `最近一次写入在 ${v.lastEventDay}${v.daysSinceLastEvent ? `（${v.daysSinceLastEvent} 天前）` : "（今天）"}。`,
            `最新の書き込みは ${v.lastEventDay}${v.daysSinceLastEvent ? `（${v.daysSinceLastEvent} 日前）` : "（本日）"}です。`,
          )}
      </p>
      <button type="button" className="add" aria-expanded={true} onClick={() => {markRestore();setOpen(false)}}>
        {t("关闭", "閉じる")}
      </button>
    </section>
  )
}
