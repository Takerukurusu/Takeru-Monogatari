// Pure logic for the 6.5 music live / vinyl collection wall.
// Only tracks already shipped in MUSIC_TRACKS are playable; the
// remaining album slots stay locked placeholders with no invented
// titles. Landmark playback reuses the same catalog: a landmark
// names a preferred track id, and anything unknown falls back to
// the first shipped track instead of fabricating audio.
import type { MusicTrack } from "./music-logic"

export const PLAY_TRACK_EVENT = "mou:play-track"

export type WallSlot =
  | { kind: "track"; index: number; track: MusicTrack }
  | { kind: "locked"; index: number }

const cleanGoal = (goal: number) =>
  Number.isFinite(goal) ? Math.min(99, Math.max(0, Math.floor(goal))) : 0

export function wallSlots(
  tracks: readonly MusicTrack[],
  albumGoal: number,
): WallSlot[] {
  const shipped = (Array.isArray(tracks) ? tracks : []).filter(
    t => t && typeof t.id === "string" && t.id,
  )
  const total = Math.max(shipped.length, cleanGoal(albumGoal))
  return Array.from({ length: total }, (_, i) =>
    i < shipped.length
      ? { kind: "track" as const, index: i, track: shipped[i] }
      : { kind: "locked" as const, index: i },
  )
}

// Narita map landmarks (6.5 phase-2 set) -> preferred track id.
// Empty preference means "catalog default"; add an id here when a
// landmark gets its own shipped track. No private addresses.
export const LANDMARK_TRACKS: Readonly<Record<string, string>> = {
  station: "",
  omotesando: "",
  airport: "",
  home: "",
  "aeon-town": "",
  "kozu-no-mori": "",
  "naritasan-park": "",
}

// Same landmark ids and names as the phase-2 map (map-logic
// LANDMARKS); kept here so the wall can offer an explicit
// landmark play entry without importing map geometry.
export const LANDMARK_NAMES: readonly { id: string; zh: string; ja: string }[] = [
  { id: "station", zh: "成田站", ja: "成田駅" },
  { id: "omotesando", zh: "新胜寺表参道", ja: "新勝寺表参道" },
  { id: "airport", zh: "成田机场", ja: "成田空港" },
  { id: "home", zh: "桥贺台", ja: "橋賀台" },
  { id: "aeon-town", zh: "AEON TOWN", ja: "イオンタウン" },
  { id: "kozu-no-mori", zh: "公津の杜", ja: "公津の杜" },
  { id: "naritasan-park", zh: "成田山公园", ja: "成田山公園" },
]

export function landmarkTrack(
  landmarkId: string,
  tracks: readonly MusicTrack[],
): MusicTrack | null {
  const shipped = (Array.isArray(tracks) ? tracks : []).filter(
    t => t && typeof t.id === "string" && t.id,
  )
  if (!shipped.length) return null
  const preferred = LANDMARK_TRACKS[landmarkId]
  return shipped.find(t => t.id === preferred) ?? shipped[0]
}

// Validate a mou:play-track event detail before the player acts:
// only a non-empty string id that exists in the catalog passes.
export function parsePlayTrackDetail(
  detail: unknown,
  tracks: readonly MusicTrack[],
): string | null {
  if (!detail || typeof detail !== "object") return null
  const id = (detail as { trackId?: unknown }).trackId
  if (typeof id !== "string" || !id) return null
  return (Array.isArray(tracks) ? tracks : []).some(t => t?.id === id)
    ? id
    : null
}

