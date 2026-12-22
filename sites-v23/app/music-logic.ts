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

// Button tap: off/paused/error -> start (or resume); playing or
// still loading -> pause/cancel the pending attempt.
export function nextMusicState(state: MusicState): MusicState {
  return state === "playing" || state === "loading" ? "paused" : "loading"
}

// What localStorage should remember: only actually playing counts
// as on; loading/pause/close/error all remember off so the next
// visit starts silent until tapped again, and a load that finishes
// after close can never rewrite the choice back to on.
export function prefForState(state: MusicState): MusicPref {
  return { on: state === "playing" }
}

export type MusicAudioHandle = {
  url: string
  play: () => Promise<void>
  pause: () => void
}

export type MusicControllerDeps = {
  loadAudio: () => Promise<MusicAudioHandle>
  loadCover: () => Promise<string>
  revoke: (url: string) => void
  remember: (on: boolean) => void
  onChange?: (state: MusicState, cover: string) => void
}

// Race-safe playback controller (Business #86 retest): every start
// attempt carries a generation token. Close, cancel-while-loading
// and dispose (unmount) bump the generation, so a load or play()
// that resolves afterwards is stale: it must not start playback,
// must not rewrite the remembered preference, and its object URLs
// are revoked on arrival. Close/dispose also release any already
// loaded audio and cover URLs; the next play refetches them.
export class MusicController {
  state: MusicState = "off"
  cover = ""
  private audio: MusicAudioHandle | null = null
  private generation = 0
  private disposed = false
  private deps: MusicControllerDeps

  constructor(deps: MusicControllerDeps) {
    this.deps = deps
  }

  // React StrictMode remounts effects in dev: allow reuse after a
  // cleanup dispose. A no-op in production's single mount.
  revive() {
    this.disposed = false
  }

  private emit() {
    if (!this.disposed) this.deps.onChange?.(this.state, this.cover)
  }

  private setState(next: MusicState) {
    this.state = next
    this.emit()
  }

  private releaseLoaded() {
    if (this.audio) {
      this.audio.pause()
      this.deps.revoke(this.audio.url)
      this.audio = null
    }
    if (this.cover) {
      this.deps.revoke(this.cover)
      this.cover = ""
    }
  }

  async toggle(): Promise<MusicState> {
    if (this.disposed) return this.state
    if (this.state === "playing") {
      this.audio?.pause()
      this.setState("paused")
      this.deps.remember(false)
      return this.state
    }
    if (this.state === "loading") {
      // Second tap cancels the pending attempt; its late arrival
      // is stale and gets revoked instead of playing.
      this.generation++
      this.setState("paused")
      this.deps.remember(false)
      return this.state
    }
    const attempt = ++this.generation
    const current = () => !this.disposed && attempt === this.generation
    this.setState("loading")
    if (!this.cover) {
      this.deps
        .loadCover()
        .then((url) => {
          if (!current()) {
            this.deps.revoke(url)
            return
          }
          this.cover = url
          this.emit()
        })
        .catch(() => {})
    }
    try {
      if (!this.audio) {
        const handle = await this.deps.loadAudio()
        if (!current()) {
          handle.pause()
          this.deps.revoke(handle.url)
          return this.state
        }
        this.audio = handle
      }
      await this.audio.play()
      if (!current()) {
        // Closed/cancelled/unmounted while play() was pending:
        // stay silent, keep the remembered choice as the user
        // last set it, and release if fully closed/disposed.
        this.audio?.pause()
        if (this.state === "off" || this.disposed) this.releaseLoaded()
        return this.state
      }
      this.setState("playing")
      this.deps.remember(true)
    } catch {
      if (!current()) return this.state
      this.setState("error")
      this.deps.remember(false)
    }
    return this.state
  }

  close() {
    this.generation++
    this.releaseLoaded()
    this.setState("off")
    this.deps.remember(false)
  }

  dispose() {
    this.generation++
    this.releaseLoaded()
    this.state = "off"
    this.disposed = true
    // No remember() here: unmount must not rewrite the choice,
    // and a stale load arriving later finds disposed and revokes.
  }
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
