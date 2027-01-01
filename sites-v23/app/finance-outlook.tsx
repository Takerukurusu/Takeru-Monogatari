"use client"
import { useState } from "react"
import { useExpandableFocus } from "./expandable-focus-hook"
import { financeOutlook, type FinanceInput } from "./finance-logic"
import { budgetView, privateAmount } from "./practical-logic"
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
  reveal = false,
  budget,
  editBudget,
  budgetConflict = false,
  blocked = false,
}: {
  data?: FinanceInput
  today: string
  ja?: boolean
  reveal?: boolean
  budget?: number
  editBudget?: () => void
  budgetConflict?: boolean
  blocked?: boolean
}) {
  const [open, setOpen] = useState(false)
  const {summaryRef,sectionRef,markRestore}=useExpandableFocus(open)
  if (!data) return null
  const v = financeOutlook(data, today)
  if (!v) return null
  const t = (c: string, j: string) => (ja ? j : c)
  const yen = (a: number) => privateAmount(reveal,a)
  const cap = budgetView(budget??0,v.expense,v.projectedExpense)
  const budgetText = cap ? cap.level==="over" ? t("已超预算","予算超過") : cap.level==="at-limit" ? t("预算已用完","予算到達") : cap.level==="near" ? t("接近预算","予算間近") : t("预算内","予算内") : t("预算未设置","予算未設定")
  const summary = t(
    `本月财务展望 · ${v.month} 已过 ${v.dayOfMonth} / ${v.daysInMonth} 天`,
    `今月の家計見通し · ${v.month} ${v.dayOfMonth} / ${v.daysInMonth} 日経過`,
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
        {summary}{cap&&" · "+budgetText}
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
    <section ref={sectionRef} tabIndex={-1} aria-label={t("本月财务展望", "今月の家計見通し")}>
      <h3>
        {t("本月财务展望", "今月の家計見通し")}
        <em>
          {v.month} · {v.dayOfMonth} / {v.daysInMonth}
        </em>
      </h3>
      <div className="between"><strong>{t("月度预算","月間予算")} · {budgetText}</strong>{editBudget&&<button type="button" className="add" disabled={blocked} onClick={editBudget}>{t("设置","設定")}</button>}</div>
      {cap?.forecastOver&&<small>{t("按已记支出节奏，月末可能超预算（估算）","記録済み支出ペースでは月末に予算超過の可能性（推定）")}</small>}
      {cap&&<p>{reveal ? t(`预算 ${yen(cap.limit)} · 已记支出 ${yen(cap.expense)} · ${cap.remaining<0?"超出":"剩余"} ${yen(Math.abs(cap.remaining))}`,`予算 ${yen(cap.limit)} · 記録済み支出 ${yen(cap.expense)} · ${cap.remaining<0?"超過":"残り"} ${yen(Math.abs(cap.remaining))}`):t("预算金额已隐藏","予算金額は非表示")}</p>}
      {budgetConflict?<p role="alert">{t("预算记录冲突，请先核对存档。","予算記録が競合しています。セーブを確認してください。")}</p>:!cap&&<small>{t("可自行设定上限；不会自动扣款或修改余额。","上限を設定できます。自動引落や残高変更はありません。")}</small>}
      {reveal ? <>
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
      </> : <p>{t("金额已隐藏，使用资产页的眼睛按钮切换摘要隐私。","金額は非表示。資産画面の目のボタンで切替できます。")}</p>}
      <button type="button" className="add" aria-expanded={true} onClick={() => {markRestore();setOpen(false)}}>
        {t("关闭", "閉じる")}
      </button>
    </section>
  )
}
