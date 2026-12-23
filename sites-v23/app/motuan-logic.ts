// Pure state -> atlas mapping for the Motuan (墨团) status companion (6.4).
// Row/frame numbers mirror sites-v23/public/motuan/manifest.json v1.1.1,
// the single source of truth for the shared atlas (/motuan.webp, 8 cols x
// 11 rows, cell 192x208). This module never reads or writes a save and
// never awards EXP; it only decides which existing atlas row the UI shows
// for app state the page already computed (busy / reward / uncertain /
// offline). Street.tsx keeps its ambient pose cycle unchanged.
export type MotuanState = "idle" | "typing" | "celebrate" | "review" | "waiting"

export type MotuanRow = {
  /** Atlas row in /motuan.webp (manifest.json). */
  row: number
  /** Frames in the loop; the idle neutral frame (column 6) is excluded. */
  frames: number
  label: string
  labelJa: string
}

export const MOTUAN_ROWS: Record<MotuanState, MotuanRow> = {
  // manifest "idle": row 0, 6-frame loop, column 6 is the neutral frame.
  idle: { row: 0, frames: 6, label: "墨团待机", labelJa: "墨団は待機中" },
  // manifest "typing": row 7, 敲键盘工作.
  typing: { row: 7, frames: 6, label: "墨团敲键盘保存中", labelJa: "墨団が保存中" },
  // manifest "jump": row 4. The atlas has no dedicated level-up row, so
  // the jump loop is the celebration; a future atlas can remap this one
  // entry without touching callers.
  celebrate: { row: 4, frames: 5, label: "墨团庆祝升级", labelJa: "墨団がお祝い中" },
  // manifest "review": row 8, 思考复核 (save outcome needs checking).
  review: { row: 8, frames: 6, label: "墨团复核中", labelJa: "墨団が確認中" },
  // manifest "waiting": row 6, 开心等待 (offline / not yet synced).
  waiting: { row: 6, frames: 6, label: "墨团等待同步", labelJa: "墨団は同期待ち" },
}

export type MotuanInput = {
  /** A reward / LEVEL UP banner is showing. */
  celebrating?: boolean
  /** A save or receipt check is in flight. */
  busy?: boolean
  /** Save outcome is uncertain and must be re-checked, not retried blind. */
  reviewing?: boolean
  /** Offline or the last read is stale. */
  waiting?: boolean
}

/**
 * Priority: celebrate > typing > review > waiting > idle. A celebration
 * outranks everything because it is the shortest-lived signal; typing
 * outranks review/waiting because an in-flight save is the live action.
 * Anything falsy or malformed falls back to idle, never to a wrong row.
 */
export function resolveMotuanState(input: MotuanInput | null | undefined): MotuanState {
  if (!input || typeof input !== "object") return "idle"
  if (input.celebrating) return "celebrate"
  if (input.busy) return "typing"
  if (input.reviewing) return "review"
  if (input.waiting) return "waiting"
  return "idle"
}

export type MotuanFrame = {
  state: MotuanState
  row: number
  frame: number
  /** CSS background-position for background-size: 800% 1100%. */
  backgroundPosition: string
}

/**
 * Frame for a tick counter. With motion off (or reduced motion) the
 * companion holds still: idle shows the manifest neutral frame (column
 * 6), other states hold their first frame so the state stays readable.
 */
export function motuanFrame(
  state: MotuanState,
  tick: number,
  motion: boolean,
): MotuanFrame {
  const spec = MOTUAN_ROWS[state] ?? MOTUAN_ROWS.idle
  const safeState = MOTUAN_ROWS[state] ? state : "idle"
  let frame = 0
  if (!motion) {
    frame = safeState === "idle" ? 6 : 0
  } else if (Number.isFinite(tick)) {
    frame = ((Math.floor(tick) % spec.frames) + spec.frames) % spec.frames
  }
  return {
    state: safeState,
    row: spec.row,
    frame,
    backgroundPosition: `${(frame * 100) / 7}% ${spec.row * 10}%`,
  }
}

export function motuanLabel(state: MotuanState, ja: boolean): string {
  const spec = MOTUAN_ROWS[state] ?? MOTUAN_ROWS.idle
  return ja ? spec.labelJa : spec.label
}
