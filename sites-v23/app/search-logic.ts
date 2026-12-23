// Pure read-only global search over the real records (6.1 suite: search).
// Searches every section the player can see, in both languages, and ranks
// exact code / title hits above note hits. Never writes the save, never
// renders note text or amounts in the result list: hits carry the record
// itself so the UI can open it on pick, while the list shows only
// title + section + date (finance figures stay masked behind the
// existing reveal toggles).
import type { Task } from "./data"

// Sections that are internal bookkeeping, not player-facing records:
// 8 = SP plan / focus picks, 14 = save-operation markers. Linked garage
// expense rows duplicate their garage record, so they are skipped too.
const HIDDEN_SECTIONS = new Set([8, 14])

// NFKC folds full-width Latin/digits (Ｔ０４ -> T04) and half-width kana;
// lower-casing covers Latin. CJK text is unaffected.
export function normalizeQuery(s: string): string {
  return (typeof s === "string" ? s : "").normalize("NFKC").toLowerCase().trim()
}

export type SearchHit = { task: Task; score: number; field: string }

// Field weights: an exact quest code beats a title prefix, which beats a
// title substring, which beats next/note mentions.
function fieldScore(value: string, token: string, exact: number, prefix: number, inside: number): number {
  const v = normalizeQuery(value)
  if (!v || !token) return 0
  if (v === token) return exact
  if (v.startsWith(token)) return prefix
  return v.includes(token) ? inside : 0
}

function scoreRecord(t: Task, tokens: string[]): SearchHit | null {
  let total = 0
  let bestField = ""
  let bestScore = -1
  for (const token of tokens) {
    // Finance rows (section 10) match on title/code/date only: their note
    // can hold a balance figure, and searching digits must not surface it.
    const fields: [string, string, number, number, number][] = [
      ["code", t.code, 100, 60, 40],
      ["code", t.id, 90, 50, 30],
      ["title", t.title, 80, 70, 55],
      ["title", t.jTitle, 80, 70, 55],
      ["date", t.date, 45, 45, 25],
      ["date", t.due, 45, 45, 25],
    ]
    if (t.section !== 10) {
      fields.push(
        ["next", t.next, 35, 35, 30],
        ["next", t.jNext, 35, 35, 30],
        ["note", t.note, 25, 25, 20],
        ["note", t.jNote, 25, 25, 20],
      )
    }
    let tokenBest = 0
    let tokenField = ""
    for (const [name, value, exact, prefix, inside] of fields) {
      const s = fieldScore(value, token, exact, prefix, inside)
      if (s > tokenBest) {
        tokenBest = s
        tokenField = name
      }
    }
    if (!tokenBest) return null // every token must match somewhere (AND)
    total += tokenBest
    if (tokenBest > bestScore) {
      bestScore = tokenBest
      bestField = tokenField
    }
  }
  // Open, unarchived records first among near-equal hits; archived and
  // completed records stay findable (history is part of the game).
  if (t.arch) total -= 5
  if (t.section === 0 && t.status === 2) total -= 3
  return { task: t, score: total, field: bestField }
}

export function searchRecords(records: Task[], query: string, limit = 30): SearchHit[] {
  const tokens = [...new Set(normalizeQuery(query).split(/\s+/).filter(Boolean))]
  if (!tokens.length || !Array.isArray(records)) return []
  const hits: SearchHit[] = []
  for (const t of records) {
    if (!t || typeof t.id !== "string" || !t.id) continue
    if (HIDDEN_SECTIONS.has(t.section)) continue
    if (t.id.startsWith("linked-")) continue
    const hit = scoreRecord(t, tokens)
    if (hit) hits.push(hit)
  }
  hits.sort(
    (a, b) =>
      b.score - a.score ||
      (b.task.date || "").localeCompare(a.task.date || "") ||
      a.task.title.localeCompare(b.task.title),
  )
  return hits.slice(0, Math.max(0, limit))
}
