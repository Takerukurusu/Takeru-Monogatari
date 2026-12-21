// Pure read-only logic for the 6.2 monthly finance outlook. Never
// writes the save and never touches balances: it only reads recorded
// income/expense flow rows (section 10, kind 6/7) the adapter extracted
// with the same archived/linked rules funds().cashflow uses, so the
// month totals here agree with the Finance panel's 月度收支.
//
// The month-end figure is a pace estimate, not a budget or a promise:
// recorded expense so far scaled by days-in-month / days-elapsed. It
// is only shown once at least 3 days have elapsed and some expense is
// recorded; earlier than that the pace is too noisy to print. Future
// or invalid dates never count, and no titles or notes are carried.
export type FlowRow = { date: string; kind: 6 | 7; amount: number }
export type FinanceInput = { flows: FlowRow[] }
export type FinanceOutlook = {
  month: string
  dayOfMonth: number
  daysInMonth: number
  daysLeft: number
  income: number
  expense: number
  net: number
  expenseCount: number
  dailyExpense: number
  projectedExpense: number | null
  prevSameIncome: number
  prevSameExpense: number
  prevFullExpense: number
  expenseDelta: number
}
const DAY = 864e5
function dayNum(s: unknown): number | null {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
  const t = Date.parse(s + "T00:00:00Z")
  if (Number.isNaN(t)) return null
  return new Date(t).toISOString().slice(0, 10) === s ? t / DAY : null
}
const daysIn = (y: number, m: number) =>
  new Date(Date.UTC(y, m, 0)).getUTCDate() // m is 1-based here

export function financeOutlook(
  input: FinanceInput,
  today: string,
): FinanceOutlook | null {
  const t = dayNum(today)
  if (t === null || !input || !Array.isArray(input.flows)) return null
  const [y, m, d] = today.split("-").map(Number)
  const dim = daysIn(y, m)
  const prevY = m === 1 ? y - 1 : y
  const prevM = m === 1 ? 12 : m - 1
  const prevDim = daysIn(prevY, prevM)
  const prevSameEnd = Math.min(d, prevDim)
  const month = today.slice(0, 7)
  const prevMonth =
    prevY + "-" + String(prevM).padStart(2, "0")
  let income = 0
  let expense = 0
  let expenseCount = 0
  let prevSameIncome = 0
  let prevSameExpense = 0
  let prevFullExpense = 0
  for (const f of input.flows) {
    const n = dayNum(f?.date)
    if (n === null || n > t) continue
    if (f.kind !== 6 && f.kind !== 7) continue
    if (!Number.isFinite(f.amount) || f.amount <= 0) continue
    const day = Number(f.date.slice(8, 10))
    if (f.date.startsWith(month)) {
      if (f.kind === 6) income += f.amount
      else {
        expense += f.amount
        expenseCount++
      }
    } else if (f.date.startsWith(prevMonth)) {
      if (f.kind === 7) prevFullExpense += f.amount
      if (day <= prevSameEnd) {
        if (f.kind === 6) prevSameIncome += f.amount
        else prevSameExpense += f.amount
      }
    }
  }
  return {
    month,
    dayOfMonth: d,
    daysInMonth: dim,
    daysLeft: dim - d,
    income,
    expense,
    net: income - expense,
    expenseCount,
    dailyExpense: Math.round(expense / d),
    projectedExpense:
      d >= 3 && expense > 0 ? Math.round((expense * dim) / d) : null,
    prevSameIncome,
    prevSameExpense,
    prevFullExpense,
    expenseDelta: expense - prevSameExpense,
  }
}
