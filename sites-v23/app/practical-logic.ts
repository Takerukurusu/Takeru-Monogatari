// Small, storage-agnostic helpers for the existing task editor, home card and ledger.
export type LinkedTask = {
  id: string; section: number; kind: number; status: number; arch: boolean
  action: number; priority: boolean; date: string; due: string; prerequisiteId?: string
}
const ordinary = (t: LinkedTask) => t.section === 0 && ![1,2,7].includes(t.kind)
const active = (t: LinkedTask) => t.section === 0 && t.kind !== 7 && !t.arch && t.status !== 2
type Dependency<T> = { state: "ready" | "waiting" | "review"; prerequisite?: T }
export function dependency<T extends LinkedTask>(task: T, index: ReadonlyMap<string,T>): Dependency<T> {
  if (!task.prerequisiteId) return { state: "ready" }
  if (!ordinary(task)) return { state: "review" }
  const seen = new Set([task.id])
  let id = task.prerequisiteId
  let waiting: T | undefined
  while (id) {
    if (seen.has(id)) return { state: "review" }
    seen.add(id)
    const t = index.get(id)
    if (!t || !ordinary(t)) return { state: "review" }
    // A completed archived task still satisfies a prerequisite.
    // An archived unfinished prerequisite is not silently treated as complete.
    if (t.status !== 2) waiting = t
    id = t.prerequisiteId || ""
  }
  return waiting ? { state: "waiting", prerequisite: waiting } : { state: "ready" }
}
export function canLink<T extends LinkedTask>(task: T, candidate: T, index: ReadonlyMap<string,T>) {
  if (!ordinary(task) || !ordinary(candidate) || !candidate.id || candidate.id === task.id) return false
  return dependency({ ...task, prerequisiteId: candidate.id }, index).state !== "review"
}
export function linkChoices<T extends LinkedTask>(task: T, tasks: readonly T[], index: ReadonlyMap<string,T>) {
  return tasks.filter(t => (!t.arch || t.status === 2) && canLink(task,t,index))
    .sort((a,b) => Number(a.status===2)-Number(b.status===2) || a.id.localeCompare(b.id))
}

type ScheduleRow<T> = { t:T; day:string; due:string; bucket:number }
export type FocusRow<T> = ScheduleRow<T> & { dependency: Dependency<T>; actionTask: T }
// Reuse the existing briefing order. Undated, actionable work is only a fallback;
// never bury an overdue target behind an undated suggestion or a non-actionable item.
export function homeFocus<T extends LinkedTask>(rows: readonly ScheduleRow<T>[], live: readonly T[], index: ReadonlyMap<string,T>): FocusRow<T>[] {
  const seen = new Set<string>()
  const result: FocusRow<T>[] = []
  const add = (r: ScheduleRow<T>) => {
    if (!active(r.t) || seen.has(r.t.id)) return
    seen.add(r.t.id)
    const dep = dependency(r.t,index)
    const actionTask = dep.state==="waiting" && dep.prerequisite && active(dep.prerequisite) ? dep.prerequisite : r.t
    result.push({...r,dependency:dep,actionTask})
  }
  for (const r of rows) if(r.bucket<4) add(r)
  const undated = live.filter(t=>active(t)&&t.action>0&&!t.date&&!t.due&&!seen.has(t.id))
    .sort((a,b)=>Number(b.priority)-Number(a.priority)||a.id.localeCompare(b.id))
  for (const t of undated) add({t,day:"",due:"",bucket:5})
  for (const r of rows) if(r.bucket>=4) add(r)
  return result.slice(0,3)
}

export const MAX_BUDGET = 99999999
const prefix = "monthly-budget-"
export const budgetMonth = (month: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(month)
export const isBudgetId = (id: string) => id.startsWith(prefix)
type BudgetRecord = {
  id:string; section:number; kind:number; cost:number; date:string; title:string; jTitle:string
  arch:boolean; xp:number; status:number; action:number; code:string; priority:boolean
}
export const isBudgetRecord = (t:BudgetRecord) => t.section===9 && t.code==="BUDGET-V63"
export function validBudgetRecord(t: BudgetRecord) {
  const month=t.id.slice(prefix.length)
  return isBudgetId(t.id)&&budgetMonth(month)&&isBudgetRecord(t)&&t.kind===0&&t.xp===0&&
    t.status===0&&t.action===0&&!t.arch&&!t.priority&&t.date===month+"-01"&&
    Number.isInteger(t.cost)&&t.cost>=0&&t.cost<=MAX_BUDGET
}
export function budgetDraft<T extends BudgetRecord>(blank:T, all:readonly T[], month:string): T|undefined {
  if (!budgetMonth(month)) return
  const id=prefix+month, found=all.filter(t=>t.id===id)
  if(found.length) return found.length===1&&validBudgetRecord(found[0])?found[0]:undefined
  return {...blank,id,section:9,kind:0,cost:0,date:month+"-01",title:"月度预算",jTitle:"月間予算",
    arch:false,xp:0,status:0,action:0,code:"BUDGET-V63",priority:false}
}
export function budgetView(limit:number, expense:number, projectedExpense?:number|null) {
  if (!Number.isInteger(limit)||limit<=0||limit>MAX_BUDGET||!Number.isSafeInteger(expense)||expense<0) return undefined
  const remaining=limit-expense
  return {remaining,limit,expense,level:remaining<0?"over":remaining===0?"at-limit":expense/limit>=0.8?"near":"ok",forecastOver:remaining>0&&typeof projectedExpense==="number"&&Number.isFinite(projectedExpense)&&projectedExpense>limit} as const
}
// Amounts and exact record details are masked before rendering summaries, not via CSS.
export function privateAmount(reveal:boolean, amount:number) {
  return reveal ? (amount<0?"-¥":"¥")+Math.abs(amount).toLocaleString("en-US") : "•••"
}
