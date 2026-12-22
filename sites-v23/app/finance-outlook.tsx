"use client"
import { useState } from "react"
import { financeOutlook, type FinanceInput } from "./finance-logic"
// 6.2 monthly finance outlook for the assets page: read-only, derived
// only from real recorded flows via module-adapter financeData.
// Renders nothing until real data is loaded (same contract as
// ModulePanel / WeeklyReview). Amounts stay hidden behind the
// collapsed line, matching the Finance panel's default-hidden posture;
// the collapsed line shows only how far into the month we are. The
// month-end figure is labelled a pace estimate, never a budget.
export function FinanceOutlook({
  data,
  today,
  ja = false,
}: {
  data?: FinanceInput
  today: string
  ja?: boolean
}) {
  const [open, setOpen] = useState(false)
  if (!data) return null
  const v = financeOutlook(data, today)
  if (!v) return null
  const t = (c: string, j: string) => (ja ? j : c)
  const yen = (a: number) =>
    (a < 0 ? "-¥" : "¥") + Math.abs(a).toLocaleString("en-US")
  const summary = t(
    `本月财务展望 · ${v.month} 已过 ${v.dayOfMonth} / ${v.daysInMonth} 天`,
    `今月の家計見通し · ${v.month} ${v.dayOfMonth} / ${v.daysInMonth} 日経過`,
  )
  if (!open)
    return (
      <button
        className="add"
        aria-expanded={false}
        onClick={() => setOpen(true)}
      >
        {summary}
      </button>
    )
  const delta =
    v.expenseDelta === 0
      ? t("与上月同期持平", "先月同期と同額")
      : v.expenseDelta > 0
        ? t(
            `比上月同期多 ${yen(v.expenseDelta)}`,
            `先月同期より ${yen(v.expenseDelta)} 多い`,
          )
        : t(
            `比上月同期少 ${yen(-v.expenseDelta)}`,
            `先月同期より ${yen(-v.expenseDelta)} 少ない`,
          )
  return (
    <section aria-label={t("本月财务展望", "今月の家計見通し")}>
      <h3>
        {t("本月财务展望", "今月の家計見通し")}
        <em>
          {v.month} · {v.dayOfMonth} / {v.daysInMonth}
        </em>
      </h3>
      <p>
        {t(
          `已记收入 ${yen(v.income)} · 支出 ${yen(v.expense)}（${v.expenseCount} 笔）· 结余 ${yen(v.net)}`,
          `記録済み収入 ${yen(v.income)} · 支出 ${yen(v.expense)}（${v.expenseCount} 件）· 差引 ${yen(v.net)}`,
        )}
      </p>
      <p>
        {t(
          `支出${delta}（上月同期 ${yen(v.prevSameExpense)}，上月全月 ${yen(v.prevFullExpense)}）。`,
          `支出は${delta}（先月同期 ${yen(v.prevSameExpense)}、先月全月 ${yen(v.prevFullExpense)}）。`,
        )}
      </p>
      {v.projectedExpense !== null ? (
        <p>
          {t(
            `日均支出约 ${yen(v.dailyExpense)}；按此节奏，月末支出约 ${yen(v.projectedExpense)}，还剩 ${v.daysLeft} 天。只是按已记流水估算，不是预算。`,
            `1日平均の支出は約 ${yen(v.dailyExpense)}。このペースでは月末支出は約 ${yen(v.projectedExpense)}、残り ${v.daysLeft} 日。記録済み分からの推定であり、予算ではありません。`,
          )}
        </p>
      ) : (
        <p>
          {t(
            "本月已记支出还太少，暂不估算月末支出。",
            "今月の記録済み支出が少ないため、月末支出は推定しません。",
          )}
        </p>
      )}
      <button className="add" aria-expanded={true} onClick={() => setOpen(false)}>
        {t("关闭", "閉じる")}
      </button>
    </section>
  )
}
