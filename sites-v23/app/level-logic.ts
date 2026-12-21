// Pure read-only logic for the 6.2 level outlook. Never writes the save
// and never awards EXP: it only reads the level state restore() already
// computed plus the real first-award events and the preset XP of quests
// that have not settled yet.
//
// Rules mirrored from data.ts restore(): reaching level lv takes
// 50*lv*(lv-1) total EXP, and the next level needs lv*100 more, of
// which `progress` is already earned. If the caller's exp/lv/progress
// do not satisfy that identity the outlook refuses to render rather
// than show a wrong remainder.
//
// The ETA is a pace estimate, not a target or a promise: it divides the
// remainder by the average daily first-award EXP of the last 28 Tokyo
// days (today included). No recent awards -> no estimate at all, and a
// pace so slow the date would land over two years out shows no date.
export type LevelInput = {
  lv: number
  exp: number
  progress: number
  awards: { day: string; amount: number }[]
  potential: number
  potentialCount: number
}
export type LevelOutlook = {
  lv: number
  nextLv: number
  progress: number
  need: number
  remaining: number
  pct: number
  recent7: number
  recent28: number
  etaDays: number | null
  etaDate: string | null
  potential: number
  potentialCount: number
  potentialCovers: boolean
}
const DAY = 864e5
function dayNum(s: unknown): number | null {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
  const t = Date.parse(s + "T00:00:00Z")
  if (Number.isNaN(t)) return null
  return new Date(t).toISOString().slice(0, 10) === s ? t / DAY : null
}
const dayStr = (n: number) => new Date(n * DAY).toISOString().slice(0, 10)

export function levelOutlook(
  input: LevelInput,
  today: string,
): LevelOutlook | null {
  const t = dayNum(today)
  if (t === null || !input) return null
  const { lv, exp, progress } = input
  if (!Number.isInteger(lv) || lv < 1) return null
  if (!Number.isFinite(exp) || !Number.isFinite(progress)) return null
  const need = lv * 100
  if (progress < 0 || progress >= need) return null
  if (exp !== 50 * lv * (lv - 1) + progress) return null
  const remaining = need - progress
  let recent7 = 0
  let recent28 = 0
  for (const a of Array.isArray(input.awards) ? input.awards : []) {
    const n = dayNum(a?.day)
    if (n === null || n > t || !Number.isFinite(a.amount) || a.amount <= 0)
      continue
    if (n > t - 28) recent28 += a.amount
    if (n > t - 7) recent7 += a.amount
  }
  const etaDays =
    recent28 > 0 ? Math.ceil(remaining / (recent28 / 28)) : null
  const potential =
    Number.isFinite(input.potential) && input.potential > 0
      ? input.potential
      : 0
  const potentialCount =
    Number.isInteger(input.potentialCount) && input.potentialCount > 0
      ? input.potentialCount
      : 0
  return {
    lv,
    nextLv: lv + 1,
    progress,
    need,
    remaining,
    pct: Math.floor((progress / need) * 100),
    recent7,
    recent28,
    etaDays,
    etaDate: etaDays !== null && etaDays <= 730 ? dayStr(t + etaDays) : null,
    potential,
    potentialCount,
    potentialCovers: potential >= remaining,
  }
}
