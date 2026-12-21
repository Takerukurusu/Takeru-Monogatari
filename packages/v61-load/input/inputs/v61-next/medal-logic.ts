import type { Task } from "./data"

type Entry = Pick<Task, "id" | "section" | "kind" | "xp" | "cat">
export type Filter = "all" | "earned" | "pending"

// paid is authoritative even after a recurring task resets or a task is archived.
export function gallery(tasks: readonly Entry[], paid: ReadonlySet<string>, dates: readonly string[], today: string) {
  const ids = new Set<string>()
  const categories = new Set<number>()
  for (const t of tasks) {
    if (!t.id || t.section || t.kind === 7 || !(t.xp > 0) || !paid.has(t.id) || ids.has(t.id)) continue
    ids.add(t.id)
    if (Number.isInteger(t.cat) && t.cat >= 0 && t.cat < 8) categories.add(t.cat)
  }
  // The adapter supplies ISO completion days. Count distinct days, not streaks.
  const days = new Set(dates.filter(d => d <= today && /^\d{4}-\d\d-\d\d$/.test(d)
    && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10) === d))
  const groups = [
    { key: "quests", value: ids.size, targets: [1, 10, 30] },
    { key: "days", value: days.size, targets: [3, 7, 30] },
    { key: "categories", value: categories.size, targets: [2, 4, 8] },
  ] as const
  const cards = groups.flatMap(({key, value, targets}) => targets.map((goal, tier) => ({
    key, tier, goal, value: Math.min(value, goal), earned: value >= goal,
  })))
  const pending = cards.filter(c => !c.earned)
  const next = pending.reduce<typeof cards[number] | undefined>((best, c) =>
    !best || c.value * best.goal > best.value * c.goal ||
    (c.value * best.goal === best.value * c.goal && c.goal - c.value < best.goal - best.value) ? c : best, undefined)
  return { cards, next, count: cards.length - pending.length }
}

export function visible(cards: ReturnType<typeof gallery>["cards"], filter: Filter) {
  return cards.filter(c => filter === "all" || c.earned === (filter === "earned"))
}
