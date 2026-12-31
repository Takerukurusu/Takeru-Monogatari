"use client"
import { useState } from "react"
import { useExpandableFocus } from "./expandable-focus-hook"
import { garageOutlook, type GarageInput } from "./garage-logic"
// 6.2 garage outlook for the garage page: read-only, derived only
// from real recorded entries via module-adapter garageData (bike()
// + maintenance() figures). Renders nothing until real data is
// loaded (same contract as ModulePanel / WeeklyReview). Spend
// amounts stay behind the collapsed line; the collapsed line shows
// only odometer and oil-change distance, which the garage key on
// the home screen already surfaces. ETA / consumption figures are
// labelled estimates from recorded entries, never promises.
export function GarageOutlook({
  data,
  today,
  ja = false,
  reveal = false,
  onReveal,
}: {
  data?: GarageInput
  today: string
  ja?: boolean
  reveal?: boolean
  onReveal?: (value:boolean)=>void
}) {
  const [open, setOpen] = useState(false)
  const {summaryRef,sectionRef,markRestore}=useExpandableFocus(open,reveal)
  if (!data) return null
  const v = garageOutlook(data, today)
  if (!v) return null
  const t = (c: string, j: string) => (ja ? j : c)
  const num = (a: number) => reveal ? a.toLocaleString("en-US") : "•••"
  const yen = (a: number) => "¥" + num(a)
  const oilLine =
    v.oilRemainKm > 0
      ? t(
          `距下次换油还剩 ${num(v.oilRemainKm)} km`,
          `次回オイル交換まで残り ${num(v.oilRemainKm)} km`,
        )
      : t(
          `已超过换油里程 ${num(-v.oilRemainKm)} km`,
          `オイル交換距離を ${num(-v.oilRemainKm)} km 超過`,
        )
  const summary = t(
    `车库展望 · 表显 ${num(v.km)} km · ${oilLine}`,
    `ガレージ見通し · 走行 ${num(v.km)} km · ${oilLine}`,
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
        {reveal ? summary : t("车库展望 · "+(v.maintAlerts>0?"有保养提醒":"暂无保养提醒")+" · 摘要已隐藏","ガレージ見通し · "+(v.maintAlerts>0?"整備通知あり":"整備通知なし")+" · 概要非表示")}
      </button>
    )
  if(!reveal)return <section ref={sectionRef} tabIndex={-1} aria-label={t("车库展望","ガレージ見通し")}><p>{v.maintAlerts>0?t("有保养提醒","整備通知あり"):t("暂无保养提醒","整備通知なし")}</p>{onReveal&&<button type="button" className="add" onClick={()=>onReveal(true)}>{t("显示摘要（统一隐私开关）","概要を表示（共通プライバシー切替）")}</button>}<button type="button" className="add" onClick={()=>{markRestore();setOpen(false)}}>{t("关闭","閉じる")}</button></section>
  return (
    <section ref={sectionRef} tabIndex={-1} aria-label={t("车库展望", "ガレージ見通し")}>
      <h3>
        {t("车库展望", "ガレージ見通し")}
        <em>
          {num(v.km)} km · {oilLine}
        </em>
      </h3>
      <p>
        {t(
          `上次换油表显 ${num(v.oilKm)} km，下次换油 ${num(v.oilDueKm)} km。`,
          `前回交換 ${num(v.oilKm)} km、次回交換 ${num(v.oilDueKm)} km。`,
        )}
        {v.kmPerDay !== null && v.oilEtaDays !== null
          ? t(
              `近 ${v.recentDays} 天骑了 ${num(v.recentKm as number)} km（日均约 ${v.kmPerDay} km），按此节奏约 ${v.oilEtaDays} 天后到换油里程。只是按已记表显估算。`,
              `直近 ${v.recentDays} 日で ${num(v.recentKm as number)} km（1日平均約 ${v.kmPerDay} km）。このペースでは約 ${v.oilEtaDays} 日後に交換距離へ到達します。記録済み分からの推定です。`,
            )
          : t(
              "近期表显记录还不足一周，暂不估算换油时间。",
              "直近の走行記録が1週間分に満たないため、交換時期は推定しません。",
            )}
      </p>
      {v.lastFill ? (
        <p>
          {t(
            `上次加油 ${v.lastFill.date} · ${v.lastFill.litres} L${v.lastFill.cost ? ` · ${yen(v.lastFill.cost)}` : ""}${v.lastFill.pricePerLitre ? `（约 ${yen(v.lastFill.pricePerLitre)}/L）` : ""}。`,
            `前回給油 ${v.lastFill.date} · ${v.lastFill.litres} L${v.lastFill.cost ? ` · ${yen(v.lastFill.cost)}` : ""}${v.lastFill.pricePerLitre ? `（約 ${yen(v.lastFill.pricePerLitre)}/L）` : ""}。`,
          )}
          {v.consumptionKmPerLitre !== null
            ? t(
                `最近一次满箱油耗约 ${v.consumptionKmPerLitre} km/L${v.consumptionAvgKmPerLitre !== null ? `，满箱平均约 ${v.consumptionAvgKmPerLitre} km/L` : ""}。`,
                `直近の満タン燃費は約 ${v.consumptionKmPerLitre} km/L${v.consumptionAvgKmPerLitre !== null ? `、満タン平均約 ${v.consumptionAvgKmPerLitre} km/L` : ""}。`,
              )
            : t(
                "满箱加油记录还不足两次，暂不计算油耗。",
                "満タン給油の記録が2回分に満たないため、燃費は計算しません。",
              )}
        </p>
      ) : (
        <p>
          {t(
            "还没有加油记录，暂不计算油耗。",
            "給油記録がないため、燃費は計算しません。",
          )}
        </p>
      )}
      <p>
        {t(
          `近 28 天车库支出 ${yen(v.spend28)}（${v.spend28Count} 笔），本月 ${yen(v.spendMonth)}。`,
          `直近28日のガレージ支出 ${yen(v.spend28)}（${v.spend28Count} 件）、今月 ${yen(v.spendMonth)}。`,
        )}
        {v.maintAlerts > 0
          ? t(
              `保养提醒 ${v.maintAlerts} 项${v.maintNearestLeftKm !== null ? `，最近一项还剩 ${num(v.maintNearestLeftKm)} km` : ""}${v.maintNearestDueDays !== null ? `，最近到期还剩 ${v.maintNearestDueDays} 天` : ""}。`,
              `整備リマインダー ${v.maintAlerts} 件${v.maintNearestLeftKm !== null ? `、最も近い項目まで残り ${num(v.maintNearestLeftKm)} km` : ""}${v.maintNearestDueDays !== null ? `、最も近い期限まで残り ${v.maintNearestDueDays} 日` : ""}。`,
            )
          : t("暂无保养提醒。", "整備リマインダーはありません。")}
      </p>
      <button type="button" className="add" aria-expanded={true} onClick={() => {markRestore();setOpen(false)}}>
        {t("关闭", "閉じる")}
      </button>
    </section>
  )
}
