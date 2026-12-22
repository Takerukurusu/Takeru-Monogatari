// Pure read-only logic for the 6.2 garage outlook. Never writes the
// save: it only reads recorded garage entries (section 7) plus the
// odometer / oil figures the adapter took from bike() and the
// maintenance alert summary from maintenance(), so every number here
// agrees with the Garage page itself.
//
// Estimates are labelled as such and only printed when the records
// support them: the oil-change ETA needs at least a week of odometer
// readings showing real distance gained, and fuel consumption is
// only computed between two full fills (km gained / litres of the
// later fill). Future or invalid dates never count, and no titles
// or notes are carried.
export type GarageEntry = {
  date: string
  kind: number // 0 里程 1 换油 2 加油 3 维修保养 4 改装 5 其他支出
  km: number
  cost: number
  litres: number
  full: boolean
}
export type GarageInput = {
  km: number
  oilKm: number
  oilDueKm: number
  entries: GarageEntry[]
  maintAlerts: number
  maintNearestLeftKm: number | null
  maintNearestDueDays: number | null
}
export type GarageOutlook = {
  km: number
  oilKm: number
  oilDueKm: number
  oilRemainKm: number
  recentKm: number | null
  recentDays: number | null
  kmPerDay: number | null
  oilEtaDays: number | null
  lastFill: { date: string; litres: number; cost: number; pricePerLitre: number | null } | null
  consumptionKmPerLitre: number | null
  consumptionAvgKmPerLitre: number | null
  spend28: number
  spend28Count: number
  spendMonth: number
  maintAlerts: number
  maintNearestLeftKm: number | null
  maintNearestDueDays: number | null
}
const DAY = 864e5
function dayNum(s: unknown): number | null {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
  const t = Date.parse(s + "T00:00:00Z")
  if (Number.isNaN(t)) return null
  return new Date(t).toISOString().slice(0, 10) === s ? t / DAY : null
}
const finite = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v)

export function garageOutlook(
  input: GarageInput,
  today: string,
): GarageOutlook | null {
  const t = dayNum(today)
  if (t === null || !input || !Array.isArray(input.entries)) return null
  const { km, oilKm, oilDueKm } = input
  if (!finite(km) || !finite(oilKm) || !finite(oilDueKm)) return null
  if (km <= 0 || oilKm <= 0) return null
  // Identity guard: bike() defines due = last oil km + 1500. If the
  // adapter figures ever disagree, refuse to render rather than
  // print a second, conflicting oil schedule.
  if (oilDueKm !== oilKm + 1500) return null
  const oilRemainKm = oilDueKm - km

  const entries = input.entries
    .filter((e) => {
      const n = dayNum(e?.date)
      return (
        n !== null &&
        n <= t &&
        Number.isInteger(e.kind) &&
        e.kind >= 0 &&
        e.kind <= 5
      )
    })
    .sort((a, c) => a.date.localeCompare(c.date) || a.km - c.km)

  // Recent riding pace from odometer-bearing entries (kind < 3 carry
  // a required km in the editor; later kinds may record 0).
  const readings = entries.filter((e) => e.kind < 3 && finite(e.km) && e.km > 0)
  let recentKm: number | null = null
  let recentDays: number | null = null
  let kmPerDay: number | null = null
  let oilEtaDays: number | null = null
  const windowStart = t - 27
  const inWindow = readings.filter((e) => {
    const n = dayNum(e.date)
    return n !== null && n >= windowStart && e.km < km
  })
  if (inWindow.length) {
    const first = inWindow[0]
    const span = t - (dayNum(first.date) as number)
    const gained = km - first.km
    if (span >= 7 && gained > 0) {
      recentKm = gained
      recentDays = span
      kmPerDay = Math.round((gained / span) * 10) / 10
      oilEtaDays =
        oilRemainKm <= 0 ? 0 : Math.ceil(oilRemainKm / (gained / span))
    }
  }

  // Fuel: last fill, and consumption between consecutive full fills.
  const fills = entries.filter(
    (e) => e.kind === 2 && finite(e.litres) && e.litres > 0,
  )
  const last = fills[fills.length - 1]
  const lastFill = last
    ? {
        date: last.date,
        litres: last.litres,
        cost: finite(last.cost) && last.cost > 0 ? last.cost : 0,
        pricePerLitre:
          finite(last.cost) && last.cost > 0
            ? Math.round(last.cost / last.litres)
            : null,
      }
    : null
  const fullFills = fills.filter((e) => e.full && finite(e.km) && e.km > 0)
  let consumptionKmPerLitre: number | null = null
  let totalKm = 0
  let totalLitres = 0
  for (let i = 1; i < fullFills.length; i++) {
    const diff = fullFills[i].km - fullFills[i - 1].km
    if (diff <= 0) continue
    consumptionKmPerLitre =
      Math.round((diff / fullFills[i].litres) * 10) / 10
    totalKm += diff
    totalLitres += fullFills[i].litres
  }
  const consumptionAvgKmPerLitre =
    totalLitres > 0 ? Math.round((totalKm / totalLitres) * 10) / 10 : null

  // Recorded garage spend (section 7 costs only; linked finance rows
  // are a separate ledger and are not added again here).
  let spend28 = 0
  let spend28Count = 0
  let spendMonth = 0
  const month = today.slice(0, 7)
  for (const e of entries) {
    if (!finite(e.cost) || e.cost <= 0) continue
    const n = dayNum(e.date) as number
    if (n >= windowStart) {
      spend28 += e.cost
      spend28Count++
    }
    if (e.date.startsWith(month)) spendMonth += e.cost
  }

  return {
    km,
    oilKm,
    oilDueKm,
    oilRemainKm,
    recentKm,
    recentDays,
    kmPerDay,
    oilEtaDays,
    lastFill,
    consumptionKmPerLitre,
    consumptionAvgKmPerLitre,
    spend28,
    spend28Count,
    spendMonth,
    maintAlerts:
      Number.isInteger(input.maintAlerts) && input.maintAlerts >= 0
        ? input.maintAlerts
        : 0,
    maintNearestLeftKm: finite(input.maintNearestLeftKm)
      ? input.maintNearestLeftKm
      : null,
    maintNearestDueDays: finite(input.maintNearestDueDays)
      ? input.maintNearestDueDays
      : null,
  }
}
