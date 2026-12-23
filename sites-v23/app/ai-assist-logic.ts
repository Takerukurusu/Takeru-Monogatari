// 6.5 AI assist core (Muse ②③): voice/text goal splitting + chapter
// narrative drafts. Pure, rule/template based, zero cost, no external API.
// Safety contract: everything here produces DRAFTS only. A draft task enters
// the hall only after the owner confirms it; EXP settles only after the
// owner confirms actual completion; a narrative draft takes effect only
// after owner confirmation. Nothing here reads or writes a save, and no
// function awards EXP by itself.

export type DraftRank = "D" | "C" | "B" | "A" | "S" | "SS"

// Settlement table shared with the game (D10 C30 B80 A200 S500 SS2000).
export const RANK_EXP: Record<DraftRank, number> = {
  D: 10, C: 30, B: 80, A: 200, S: 500, SS: 2000,
}

export type DraftTask = {
  title: string
  rank: DraftRank
  exp: number
  source: "voice" | "text"
  confirmed: false // drafts are never pre-confirmed
}

const MAX_DRAFTS = 12
const MAX_TITLE = 80

// Split a spoken/typed goal into daily-task drafts. Separators cover
// Chinese/Japanese/English dictation habits; leading filler verbs from
// speech recognition ("我要", "帮我", "请") are trimmed. Empty, duplicate
// (case/space-insensitive) and overlong fragments never become drafts.
export function splitGoal(
  input: unknown,
  source: "voice" | "text" = "text",
): DraftTask[] {
  if (typeof input !== "string") return []
  const parts = input
    .split(/[，。；;、\n]|然后|还有|另外|and then|,/i)
    .map((p) =>
      p
        .trim()
        .replace(/^(我要|我想|帮我|请帮我|请|记得|今天|明天)\s*/u, "")
        .trim(),
    )
    .filter((p) => p.length >= 2 && p.length <= MAX_TITLE)
  const seen = new Set<string>()
  const drafts: DraftTask[] = []
  for (const title of parts) {
    const key = title.toLowerCase().replace(/\s+/g, "")
    if (seen.has(key)) continue
    seen.add(key)
    const rank = suggestRank(title)
    drafts.push({ title, rank, exp: RANK_EXP[rank], source, confirmed: false })
    if (drafts.length >= MAX_DRAFTS) break
  }
  return drafts
}

// Conservative rank suggestion: longer/heavier phrasing ranks higher, but
// voice drafts cap at B — big ranks stay a deliberate owner decision.
export function suggestRank(title: string): DraftRank {
  const t = typeof title === "string" ? title : ""
  if (/考试|面试|签证|申请|搬家|手术|exam|interview|visa/i.test(t)) return "B"
  if (t.length >= 24) return "C"
  return "D"
}

// Settlement guard: EXP may settle only when the owner confirmed actual
// completion AND this draft was not settled before (no double awards).
export function canSettle(draft: {
  ownerConfirmedDone?: unknown
  settledAt?: unknown
} | null | undefined): boolean {
  if (!draft || typeof draft !== "object") return false
  return draft.ownerConfirmedDone === true && !draft.settledAt
}

export type NarrativeDraft = {
  title: string
  body: string
  confirmed: false
}

// Chapter narrative draft from completed titles (template based). Only
// non-empty titles the caller passes in are used; nothing is invented
// beyond connective phrasing, and the draft needs owner confirmation.
export function chapterNarrative(
  chapter: unknown,
  completedTitles: unknown,
): NarrativeDraft | null {
  if (!Array.isArray(completedTitles)) return null
  const titles = completedTitles
    .filter((t): t is string => typeof t === "string" && t.trim().length > 0)
    .map((t) => t.trim().slice(0, MAX_TITLE))
    .slice(0, MAX_DRAFTS)
  if (titles.length === 0) return null
  const name =
    typeof chapter === "string" && chapter.trim()
      ? chapter.trim().slice(0, 40)
      : "新章"
  const body =
    `这一章，来栖完成了${titles.length}件事：${titles.join("、")}。` +
    `每一步都不大，但都算数——猛物語就是这样一页一页写下去的。`
  return { title: name, body, confirmed: false }
}
