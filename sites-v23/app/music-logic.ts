// Pure logic for the 6.2 homepage background music (producer's own
// Suno 8-bit 《夜行成田》). Never touches the save: the on/off choice
// lives only in localStorage under MUSIC_STORAGE_KEY, defaults to
// off, and nothing autoplays — browsers require a tap anyway, and
// the producer asked for default-off.
//
// Assets ship as base64 text under public/ because the GitHub
// connector route can only push UTF-8 files, not binaries. The
// player lazily fetches and decodes them to Blob URLs on first
// play. When a full clone is available, drop the real
// yoru-narita-8bit.mp3 / yoru-narita-cover.webp into public/ and
// point these constants at them (and drop the decode step).
export const MUSIC_STORAGE_KEY = "mou-music"
export const MUSIC_AUDIO_SRC = "/yoru-narita-8bit.mp3.b64.txt"
export const MUSIC_COVER_SRC = "/yoru-narita-cover.webp.b64.txt"
export const MUSIC_TITLE = "夜行成田 8-BIT REMIX"
export const MUSIC_ARTIST = "クルス タケル"

export type MusicPref = { on: boolean }

// Anything unreadable, missing or malformed means off (the default).
export function parseMusicPref(raw: string | null | undefined): MusicPref {
  if (!raw) return { on: false }
  try {
    const v = JSON.parse(raw)
    return { on: v?.on === true }
  } catch {
    return { on: false }
  }
}

export function serializeMusicPref(pref: MusicPref): string {
  return JSON.stringify({ on: pref.on === true })
}

export type MusicState = "off" | "loading" | "playing" | "paused" | "error"

// Button tap: off/paused/error -> start (or resume); playing -> pause.
export function nextMusicState(state: MusicState): MusicState {
  return state === "playing" ? "paused" : "loading"
}

// What localStorage should remember: only a deliberate playing
// choice counts as on; pause/close/error all remember off so the
// next visit starts silent until tapped again.
export function prefForState(state: MusicState): MusicPref {
  return { on: state === "playing" || state === "loading" }
}

// Decode base64 text (possibly wrapped in newlines) into bytes.
// Returns null on anything that is not plausible base64.
export function decodeBase64(text: string): Uint8Array | null {
  const clean = text.replace(/\s+/g, "")
  if (!clean || clean.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(clean))
    return null
  try {
    const bin = atob(clean)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return bytes
  } catch {
    return null
  }
}
