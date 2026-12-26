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

export const DRAFT_STORAGE_KEY = "mou-draft-v1"

export interface DraftTaskLike {
  id: string
  section: number
}

export interface DraftSnapshot<T extends DraftTaskLike = DraftTaskLike> {
  v: 1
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

export function readDraft<T extends DraftTaskLike = DraftTaskLike>(
  storage: DraftStorage,
): DraftSnapshot<T> | null {
  let raw: string | null
  try {
    raw = storage.getItem(DRAFT_STORAGE_KEY)
  } catch {
    return null
  }
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<DraftSnapshot<T>>
    if (
      parsed.v !== 1 ||
      !parsed.task ||
      typeof parsed.task !== "object" ||
      typeof parsed.task.id !== "string" ||
      typeof parsed.task.section !== "number" ||
      typeof parsed.initial !== "string" ||
      typeof parsed.link !== "boolean" ||
      typeof parsed.initialLink !== "boolean"
    ) {
      return null
    }
    return parsed as DraftSnapshot<T>
  } catch {
    return null
  }
}

// Clear the stored draft. With an id, only clear when the stored draft
// belongs to that task, so saving/discarding one edit cannot delete a
// pending draft for another task. Corrupt entries are always cleared.
export function clearDraft(storage: DraftStorage, id?: string): boolean {
  try {
    if (id !== undefined) {
      const stored = readDraft(storage)
      if (stored && stored.task.id !== id) return false
      if (!stored && !storage.getItem(DRAFT_STORAGE_KEY)) return false
    }
    storage.removeItem(DRAFT_STORAGE_KEY)
    return true
  } catch {
    return false
  }
}

export type FlushResult = "saved" | "cleared" | "noop" | "failed"

// Synchronously persist the current edit, if it differs from its base.
// Idempotent: pagehide and visibilitychange often fire back to back, and
// a repeat flush of identical content performs no second write. When no
// edit is open this is a no-op, so a stored draft awaiting restore is
// never wiped by backgrounding the page. An edit reverted back to its
// base clears its own stale draft.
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
    return clearDraft(storage, edit.id) ? "cleared" : "noop"
  }
  const stored = readDraft<T>(storage)
  if (
    stored &&
    stored.initial === initial &&
    stored.link === link &&
    stored.initialLink === initialLink &&
    JSON.stringify(stored.task) === JSON.stringify(edit)
  ) {
    return "noop"
  }
  const snapshot: DraftSnapshot<T> = {
    v: 1,
    task: edit,
    initial,
    link,
    initialLink,
    savedAt: now,
  }
  try {
    storage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(snapshot))
    return "saved"
  } catch {
    return "failed"
  }
}

// The draft to restore when opening `task`, or null. Drafts for other
// tasks are left in place; a draft whose base no longer matches the
// saved task (or that no longer differs from it) is stale and cleared
// instead of being restored over newer data.
export function restorableDraft<T extends DraftTaskLike>(
  storage: DraftStorage,
  task: T,
): DraftSnapshot<T> | null {
  const stored = readDraft<T>(storage)
  if (!stored || stored.task.id !== task.id) return null
  if (
    stored.initial !== JSON.stringify(task) ||
    !draftChanged(stored.task, stored.initial, stored.link, stored.initialLink)
  ) {
    clearDraft(storage)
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
