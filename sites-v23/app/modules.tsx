"use client"
import { useState } from "react"
import { useExpandableFocus } from "./expandable-focus-hook"
import { panelView, type ModuleData } from "./modules-logic"
// V28 modules: read-only, default off, no sample data. Renders only with
// a real data prop; all figures come from modules-logic (Asia/Tokyo
// month boundary, streak anchored to today, backup freshness).
// Wired into page.tsx quests view via module-adapter (real records only);
// `ja` follows the app language so the panel matches the rest of the UI.
export type { ModuleData }
export function ModulePanel({
  data,
  ja = false,
  reveal = false,
  onReveal,
}: {
  data?: ModuleData
  ja?: boolean
  reveal?: boolean
  onReveal?: (value: boolean) => void
}) {
  const [open, setOpen] = useState(false)
  const {summaryRef,sectionRef,markRestore}=useExpandableFocus(open)
  const [localReveal, LocalReveal] = useState(false)
  const privacy = !(onReveal ? reveal : localReveal)
  const setPrivacy = (value:boolean) => { if(onReveal)onReveal(!value);else LocalReveal(!value) }
  if (!data) return null
  const t = (c: string, j: string) => (ja ? j : c)
  const v = panelView(data, new Date())
  if (!open)
    return (
      <button
        type="button"
        ref={summaryRef}
        className="add"
        aria-expanded={false}
        aria-label={
          v.alerts.total > 0
            ? t(
                `模块，${v.alerts.total} 项待处理提醒`,
                `モジュール、要対応 ${v.alerts.total} 件`,
              )
            : undefined
        }
        onClick={() => setOpen(true)}
      >
        {t("模块 / Modules", "モジュール / Modules")}
        {v.alerts.total > 0 &&
          t(` · 提醒 ${v.alerts.total}`, ` · リマインダー ${v.alerts.total}`)}
      </button>
    )
  // Privacy mode masks exact figures, not urgency: expense and reminder
  // titles were already masked, but exact km, backup day/age and reminder
  // dates/days stayed readable, so a screenshot still leaked them.
  // Status words (overdue / due-soon / stale) and counts stay visible.
  const km = (n: number) => (privacy ? "•••" : String(n))
  const maintenance =
    v.kmLeft === null
      ? t("车辆保养 未记录", "車両整備 未記録")
      : v.maintenance === "overdue"
        ? t(`车辆保养 已超期 ${km(-v.kmLeft)} km`, `車両整備 ${km(-v.kmLeft)} km 超過`)
        : v.maintenance === "due-soon"
          ? t(
              `车辆保养还剩 ${km(v.kmLeft)} km（即将到期）`,
              `車両整備まで残り ${km(v.kmLeft)} km（まもなく期限）`,
            )
          : t(`车辆保养还剩 ${km(v.kmLeft)} km`, `車両整備まで残り ${km(v.kmLeft)} km`)
  const backup =
    privacy && data.lastBackupAt
      ? t(
          v.backup === "stale"
            ? "存档备份 •••（建议重新备份）"
            : "存档备份 •••",
          v.backup === "stale"
            ? "セーブのバックアップ •••（再バックアップ推奨）"
            : "セーブのバックアップ •••",
        )
      : v.backup === "unknown"
        ? t(
            `存档备份 ${data.lastBackupAt ?? "未记录"}`,
            `セーブのバックアップ ${data.lastBackupAt ?? "未記録"}`,
          )
        : v.backup === "stale"
          ? t(
              `存档备份 ${data.lastBackupAt}（${v.backupAgeDays} 天前，建议重新备份）`,
              `セーブのバックアップ ${data.lastBackupAt}（${v.backupAgeDays} 日前、再バックアップ推奨）`,
            )
          : t(
              `存档备份 ${data.lastBackupAt}（${v.backupAgeDays} 天前）`,
              `セーブのバックアップ ${data.lastBackupAt}（${v.backupAgeDays} 日前）`,
            )
  const reminderWhen = (r: (typeof v.reminders)[number]) =>
    privacy
      ? r.level === "overdue"
        ? t("（已逾期）", "（超過）")
        : r.level === "today"
          ? t("（今天）", "（今日）")
          : t("（7 天内）", "（7 日以内）")
      : r.level === "overdue"
        ? t(`（已逾期 ${-r.daysLeft} 天）`, `（${-r.daysLeft} 日超過）`)
        : r.level === "today"
          ? t("（今天）", "（今日）")
          : t(`（还有 ${r.daysLeft} 天）`, `（あと ${r.daysLeft} 日）`)
  return (
    <section ref={sectionRef} tabIndex={-1} aria-label={t("模块", "モジュール")}>
      <button
        type="button"
        className="add"
        aria-pressed={privacy}
        onClick={() => setPrivacy(!privacy)}
      >
        {t("摘要隐私", "概要プライバシー")}
        {privacy ? t(" 开", " オン") : t(" 关", " オフ")}
      </button>
      <div>{maintenance}</div>
      <div>
        {t("任务连击", "クエスト連続")} {v.streakDays} {t("天", "日")}
        {v.streakDays > 0 &&
          (v.streakAtRisk
            ? t("（今天还没续上）", "（今日はまだ）")
            : t("（今天已续上）", "（今日達成済み）"))}
      </div>
      <div>
        {t("本月支出", "今月の支出")} {privacy ? "•••" : "¥" + v.monthExpense}
      </div>
      <div>{backup}</div>
      {v.reminders.length > 0 && (
        <div>
          <div>{t("到期提醒", "期限リマインダー")}</div>
          <ul>
            {v.reminders.map((r, i) => (
              <li key={r.date + "-" + i}>
                {privacy ? "•••" : ja && r.jTitle ? r.jTitle : r.title} ·{" "}
                {privacy ? "•••" : r.date}
                {reminderWhen(r)}
              </li>
            ))}
          </ul>
          {v.remindersHidden > 0 && (
            <div>
              {t(
                `还有 ${v.remindersHidden} 条未显示（共 ${v.remindersTotal} 条）`,
                `他 ${v.remindersHidden} 件は未表示（全 ${v.remindersTotal} 件）`,
              )}
            </div>
          )}
        </div>
      )}
      <button type="button" className="add" aria-expanded={true} onClick={() => {markRestore();setOpen(false)}}>
        {t("关闭", "閉じる")}
      </button>
    </section>
  )
}

