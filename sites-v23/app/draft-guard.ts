// Unsaved-edit draft guard.
//
// The editor's beforeunload warning never fires when iOS backgrounds or
// kills the page, so an unsaved edit used to vanish with the process.
// This module only adds flush triggers (pagehide / visibilitychange to
// hidden, plus the existing beforeunload) that synchronously copy the
// in-memory edit into a dedicated localStorage key. It never posts to
// /api, never settles EXP, and never touches the save format or
// SAVE SLOT 001: the stored copy is restored into the editor for the
// owner to review and save (or discard) deliberately.
//
// Storage policy (v2 container, one entry per task id):
// - At most DRAFT_MAX drafts are kept; flushing a new one beyond the cap
//   evicts the oldest, never the just-written draft. Editing task B can
//   no longer silently overwrite a pending draft for task A.
// - Drafts expire after DRAFT_TTL_MS and are pruned on the next write;
//   expired drafts are never restored.
// - A draft is only restored while the saved task still matches the
//   base it was edited from, and only cleared by save/discard calls
//   presenting that same base, so another account (or the demo fixture,
//   which the page gates out entirely) opening a same-id task with
//   different content can neither see nor delete it.
// - Stored snapshots are structurally validated against their own base:
//   same fields, same primitive types, immutable id/section, plus the
//   client-safe field ranges mirrored from the server schema (store.ts,
//   not imported: it pulls in server-only modules) and locks on fields
//   this editor cannot change. Corrupt entries are dropped, never
//   spread over a real task.
// - Text fields must pass the shared safeText rule (app/safe-text.ts,
//   the same pure function store.ts applies on save) before anything
//   is written locally, and again before restore: a draft must never
//   park sensitive-shaped text in localStorage that the server would
//   refuse. An unsafe flush writes nothing and keeps the previous
//   safe draft. Blank/incomplete ordinary text is still kept.
// - Flushing the same task id again replaces that id's draft: that is
//   the same account actively editing, including a new unsaved task
//   (id "") replacing the previous new-task draft. Cross-base drafts
//   for one id are therefore not both kept; different ids never
//   overwrite each other.

import { safeText } from "./safe-text"

export const DRAFT_STORAGE_KEY = "mou-draft-v1"
export const DRAFT_MAX = 5
export const DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000

export interface DraftTaskLike {
  id: string
  section: number
}

export interface DraftSnapshot<T extends DraftTaskLike = DraftTaskLike> {
  task: T
  // JSON of the task as it was when editing started. A draft is only
  // restorable while the saved task still matches this base; once the
  // save has moved on (settled or edited elsewhere) the draft is stale
  // and must not overwrite newer data.
  initial: string
  link: boolean
  initialLink: boolean
  savedAt: number
}

export interface DraftStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export function draftChanged(
  task: DraftTaskLike,
  original: string,
  linked: boolean,
  wasLinked: boolean,
): boolean {
  return JSON.stringify(task) !== original || (task.section === 7 && linked !== wasLinked)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

// A stored task must be the same shape as the base it was edited from:
// identical field set (the optional prerequisiteId may be added or
// removed as a string), identical primitive type per field, finite
// numbers, and immutable id/section.
function validTaskShape(task: unknown, initial: string): boolean {
  if (!isRecord(task)) return false
  let base: unknown
  try {
    base = JSON.parse(initial)
  } catch {
    return false
  }
  if (!isRecord(base)) return false
  if (typeof base.id !== "string" || typeof base.section !== "number") return false
  if (task.id !== base.id || task.section !== base.section) return false
  for (const key of Object.keys(task)) {
    if (key === "prerequisiteId") {
      if (task[key] !== undefined && typeof task[key] !== "string") return false
      continue
    }
    if (!(key in base)) return false
    const value = task[key]
    if (typeof value !== typeof base[key]) return false
    if (typeof value === "number" && !Number.isFinite(value)) return false
    if (value !== null && typeof value === "object") return false
  }
  for (const key of Object.keys(base)) {
    if (key !== "prerequisiteId" && !(key in task)) return false
  }
  return validFieldRanges(task, base)
}

// Client-safe mirror of the server schema ranges (store.ts). Only
// fields present are checked (shape above already pins the field set),
// so partial records stay valid. Fields the editor cannot change on an
// existing task are locked to the base: xp is preset-only, arch flips
// through its own save button, and a section-0 code is read-only once
// set. A tampered draft must not smuggle any of those into the editor.
const XP_VALUES = [0, 10, 30, 80, 200, 500, 2000]
const INT_RANGES: Record<string, [number, number]> = {
  cat: [0, 7],
  status: [0, 3],
  action: [0, 2],
  kind: [0, 7],
  section: [0, 16],
  km: [0, 999999],
  cost: [0, 99999999],
}
const TEXT_MAX: Record<string, number> = {
  title: 80,
  code: 50,
  next: 1400,
  note: 1400,
  jTitle: 1400,
  jNext: 1400,
  jNote: 1400,
}

function validDateField(value: unknown): boolean {
  if (value === "") return true
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split("-").map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

function validFieldRanges(
  task: Record<string, unknown>,
  base: Record<string, unknown>,
): boolean {
  for (const [key, [min, max]] of Object.entries(INT_RANGES)) {
    if (!(key in task)) continue
    const value = task[key]
    if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
      return false
    }
  }
  if ("litres" in task) {
    const value = task.litres
    if (typeof value !== "number" || value < 0 || value > 100) return false
  }
  for (const [key, max] of Object.entries(TEXT_MAX)) {
    if (!(key in task)) continue
    if (
      typeof task[key] !== "string" ||
      (task[key] as string).length > max ||
      !safeText(task[key] as string)
    ) {
      return false
    }
    // The stored base is persisted too; it must be safe as well.
    if (typeof base[key] === "string" && !safeText(base[key] as string)) return false
  }
  for (const key of ["date", "due", "period"]) {
    if (key in task && !validDateField(task[key])) return false
  }
  if ("xp" in task) {
    if (typeof task.xp !== "number") return false
    // Existing task: xp is locked to its base (even a legacy value).
    // New task: only the preset values the server accepts.
    if (base.id !== "" ? task.xp !== base.xp : !XP_VALUES.includes(task.xp)) return false
  }
  if ("arch" in task && task.arch !== base.arch) return false
  if (
    task.section === 0 &&
    typeof base.code === "string" &&
    base.code !== "" &&
    task.code !== base.code
  ) {
    return false
  }
  const prerequisiteId = task.prerequisiteId
  if (prerequisiteId !== undefined && prerequisiteId !== "") {
    if (
      typeof prerequisiteId !== "string" ||
      !/^[a-z0-9-]{1,50}$/.test(prerequisiteId) ||
      prerequisiteId === task.id ||
      task.section !== 0
    ) {
      return false
    }
  }
  return true
}

function validSnapshot<T extends DraftTaskLike>(
  value: unknown,
  now: number,
): DraftSnapshot<T> | null {
  if (!isRecord(value)) return null
  if (
    typeof value.initial !== "string" ||
    typeof value.link !== "boolean" ||
    typeof value.initialLink !== "boolean" ||
    typeof value.savedAt !== "number" ||
    !Number.isFinite(value.savedAt) ||
    value.savedAt > now ||
    now - value.savedAt > DRAFT_TTL_MS ||
    !validTaskShape(value.task, value.initial)
  ) {
    return null
  }
  return value as unknown as DraftSnapshot<T>
}

// All currently valid drafts by task id. Reads never write: expired or
// corrupt entries are filtered here and pruned from storage on the next
// flush/clear. A legacy v1 single-draft entry is migrated in memory and
// persisted as v2 on that next write.
export function readDrafts<T extends DraftTaskLike = DraftTaskLike>(
  storage: DraftStorage,
  now: number = Date.now(),
): Record<string, DraftSnapshot<T>> {
  let raw: string | null
  try {
    raw = storage.getItem(DRAFT_STORAGE_KEY)
  } catch {
    return {}
  }
  if (!raw) return {}
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return {}
  }
  if (!isRecord(parsed)) return {}
  const drafts: Record<string, DraftSnapshot<T>> = {}
  if (parsed.v === 1) {
    const snapshot = validSnapshot<T>(parsed, now)
    if (snapshot) drafts[snapshot.task.id] = snapshot
    return drafts
  }
  if (parsed.v !== 2 || !isRecord(parsed.drafts)) return {}
  for (const [id, value] of Object.entries(parsed.drafts)) {
    const snapshot = validSnapshot<T>(value, now)
    if (snapshot && snapshot.task.id === id) drafts[id] = snapshot
  }
  return drafts
}

export function readDraft<T extends DraftTaskLike = DraftTaskLike>(
  storage: DraftStorage,
  id: string,
  now: number = Date.now(),
): DraftSnapshot<T> | null {
  return readDrafts<T>(storage, now)[id] ?? null
}

function writeDrafts<T extends DraftTaskLike>(
  storage: DraftStorage,
  drafts: Record<string, DraftSnapshot<T>>,
  keepId?: string,
): boolean {
  const entries = Object.entries(drafts).sort(
    (a, b) => a[1].savedAt - b[1].savedAt || a[0].localeCompare(b[0]),
  )
  while (entries.length > DRAFT_MAX) {
    const evict = entries.findIndex(([id]) => id !== keepId)
    if (evict < 0) break
    entries.splice(evict, 1)
  }
  try {
    if (!entries.length) storage.removeItem(DRAFT_STORAGE_KEY)
    else storage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ v: 2, drafts: Object.fromEntries(entries) }))
    return true
  } catch {
    return false
  }
}

// Clear stored drafts. With an id, only that task's draft is cleared,
// and when a base (`initial`) is presented it must match the stored
// base, so saving/discarding a same-id task from different content
// cannot delete another draft. Without an id, all drafts are cleared.
// A corrupt container is always removed.
export function clearDraft(
  storage: DraftStorage,
  id?: string,
  initial?: string,
  now: number = Date.now(),
): boolean {
  try {
    if (id === undefined) {
      if (!storage.getItem(DRAFT_STORAGE_KEY)) return false
      storage.removeItem(DRAFT_STORAGE_KEY)
      return true
    }
    const drafts = readDrafts(storage, now)
    const stored = drafts[id]
    if (!stored) {
      // Nothing valid for this id; drop only a truly corrupt container
      // (expired/filtered entries are pruned on the next write instead).
      const raw = storage.getItem(DRAFT_STORAGE_KEY)
      if (raw) {
        let corrupt = false
        try {
          const parsed: unknown = JSON.parse(raw)
          corrupt = !isRecord(parsed) || (parsed.v !== 1 && parsed.v !== 2)
        } catch {
          corrupt = true
        }
        if (corrupt) {
          storage.removeItem(DRAFT_STORAGE_KEY)
          return true
        }
      }
      return false
    }
    if (initial !== undefined && stored.initial !== initial) return false
    delete drafts[id]
    return writeDrafts(storage, drafts)
  } catch {
    return false
  }
}

export type FlushResult = "saved" | "cleared" | "noop" | "failed"

// Synchronously persist the current edit, if it differs from its base.
// Idempotent: pagehide and visibilitychange often fire back to back, and
// a repeat flush of identical content performs no second write. When no
// edit is open this is a no-op, so stored drafts awaiting restore are
// never wiped by backgrounding the page. An edit reverted back to its
// base clears its own stale draft. Other tasks' drafts are preserved.
export function flushDraft<T extends DraftTaskLike>(
  storage: DraftStorage,
  edit: T | null,
  initial: string,
  link: boolean,
  initialLink: boolean,
  now: number = Date.now(),
): FlushResult {
  if (!edit) return "noop"
  if (!draftChanged(edit, initial, link, initialLink)) {
    return clearDraft(storage, edit.id, initial, now) ? "cleared" : "noop"
  }
  // Never write a snapshot the restore path would reject (shape,
  // ranges, safeText): unsafe text must not reach localStorage, and
  // the previous safe draft for this id stays untouched.
  if (!validTaskShape(edit, initial)) return "failed"
  const drafts = readDrafts<T>(storage, now)
  const stored = drafts[edit.id]
  if (
    stored &&
    stored.initial === initial &&
    stored.link === link &&
    stored.initialLink === initialLink &&
    JSON.stringify(stored.task) === JSON.stringify(edit)
  ) {
    return "noop"
  }
  drafts[edit.id] = { task: edit, initial, link, initialLink, savedAt: now }
  return writeDrafts(storage, drafts, edit.id) ? "saved" : "failed"
}

// The draft to restore when opening `task`, or null. Drafts for other
// tasks are left in place. A draft whose base no longer matches the
// saved task (settled/edited elsewhere, or a same-id task from other
// content) is not restored and not deleted here; it expires or is
// evicted under the storage policy. For section 7, the linked-record
// state must also still match the base (`currentLink`), so an external
// link change is never silently overwritten by restoring.
export function restorableDraft<T extends DraftTaskLike>(
  storage: DraftStorage,
  task: T,
  currentLink?: boolean,
  now: number = Date.now(),
): DraftSnapshot<T> | null {
  const stored = readDraft<T>(storage, task.id, now)
  if (!stored) return null
  if (
    stored.initial !== JSON.stringify(task) ||
    !draftChanged(stored.task, stored.initial, stored.link, stored.initialLink) ||
    (task.section === 7 && currentLink !== undefined && stored.initialLink !== currentLink)
  ) {
    return null
  }
  return stored
}

export interface DraftGuardWindow {
  addEventListener(type: "pagehide", listener: () => void): void
  removeEventListener(type: "pagehide", listener: () => void): void
}

export interface DraftGuardDocument {
  hidden: boolean
  addEventListener(type: "visibilitychange", listener: () => void): void
  removeEventListener(type: "visibilitychange", listener: () => void): void
}

// Register the backgrounding triggers iOS actually delivers. Returns an
// uninstall function that removes exactly these listeners.
export function installDraftGuard(
  win: DraftGuardWindow,
  doc: DraftGuardDocument,
  flush: () => void,
): () => void {
  const onPageHide = () => flush()
  const onVisibilityChange = () => {
    if (doc.hidden) flush()
  }
  win.addEventListener("pagehide", onPageHide)
  doc.addEventListener("visibilitychange", onVisibilityChange)
  return () => {
    win.removeEventListener("pagehide", onPageHide)
    doc.removeEventListener("visibilitychange", onVisibilityChange)
  }
}
