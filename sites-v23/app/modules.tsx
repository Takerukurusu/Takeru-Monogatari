"use client"
import { useState } from "react"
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
}: {
  data?: ModuleData
  ja?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [privacy, setPrivacy] = useState(false)
  if (!data) return null
  const t = (c: string, j: string) => (ja ? j : c)
  const v = panelView(data, new Date())
  if (!open)
    return (
      <button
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
  const maintenance =
    v.kmLeft === null
      ? t("车辆保养 未记录", "車両整備 未記録")
      : v.maintenance === "overdue"
        ? t(`车辆保养 已超期 ${-v.kmLeft} km`, `車両整備 ${-v.kmLeft} km 超過`)
        : v.maintenance === "due-soon"
          ? t(
              `车辆保养还剩 ${v.kmLeft} km（即将到期）`,
              `車両整備まで残り ${v.kmLeft} km（まもなく期限）`,
            )
          : t(`车辆保养还剩 ${v.kmLeft} km`, `車両整備まで残り ${v.kmLeft} km`)
  const backup =
    v.backup === "unknown"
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
  return (
    <section aria-label="modules">
      <button
        className="add"
        aria-pressed={privacy}
        onClick={() => setPrivacy(!privacy)}
      >
        {t("隐私模式", "プライバシーモード")}
        {privacy ? t(" 开", " オン") : t(" 关", " オフ")}
      </button>
      <div>{maintenance}</div>
      <div>
        {t("任务连击", "クエスト連続")} {v.streakDays} {t("天", "日")}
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
                {privacy ? "•••" : ja && r.jTitle ? r.jTitle : r.title} · {r.date}
                {r.level === "overdue"
                  ? t(`（已逾期 ${-r.daysLeft} 天）`, `（${-r.daysLeft} 日超過）`)
                  : r.level === "today"
                    ? t("（今天）", "（今日）")
                    : t(`（还有 ${r.daysLeft} 天）`, `（あと ${r.daysLeft} 日）`)}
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
      <button className="add" aria-expanded={true} onClick={() => setOpen(false)}>
        {t("关闭", "閉じる")}
      </button>
    </section>
  )
}

