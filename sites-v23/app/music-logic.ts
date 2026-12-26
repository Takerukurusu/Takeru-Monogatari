// Pure logic for the 6.2 homepage background music (producer's own
// Suno 8-bit 《夜行成田》). Never touches the save: the on/off choice
// lives only in localStorage under MUSIC_STORAGE_KEY, defaults to
// off, and nothing autoplays — browsers require a tap anyway, and
// the producer asked for default-off.
//
// Assets ship as real binary files under public/ (restored with
// the 44-asset recovery; previously base64 text because the
// GitHub connector route could only push UTF-8). The player
// lazily fetches them to Blob URLs on first play.
export const MUSIC_STORAGE_KEY = "mou-music"
export type MusicTrack = Readonly<{
  id: string
  title: string
  subtitle?: string
  artist: string
  audioSrc: string
  audioType: string
  coverSrc: string
  coverType: string
}>

// Single catalog: add each future track here with a unique stable id and
// its shipped audio/cover assets. UI, record artwork and playback all
// consume the selected entry; no fabricated songs or duplicate assets.
export const MUSIC_TRACKS: readonly MusicTrack[] = [
  { id: "yoru-narita-8bit", title: "夜行成田", subtitle: "8-BIT REMIX", artist: "クルス タケル",
    audioSrc: "/yoru-narita-8bit.mp3", audioType: "audio/mpeg",
    coverSrc: "/yoru-narita-cover.webp", coverType: "image/webp" },
]
const firstTrack = MUSIC_TRACKS[0]
// Compatibility exports for the original music contract.
export const MUSIC_AUDIO_SRC = firstTrack.audioSrc
export const MUSIC_COVER_SRC = firstTrack.coverSrc
export const MUSIC_TITLE = [firstTrack.title, firstTrack.subtitle].filter(Boolean).join(" ")
export const MUSIC_ARTIST = firstTrack.artist

export type MusicPref = { on: boolean; trackId?: string }

// Anything unreadable, missing or malformed means off (the default).
export function parseMusicPref(raw: string | null | undefined): MusicPref {
  if (!raw) return { on: false }
  try {
    const v = JSON.parse(raw)
    return { on: v?.on === true, ...(typeof v?.trackId === "string" && v.trackId ? { trackId: v.trackId } : {}) }
  } catch {
    return { on: false }
  }
}

export function serializeMusicPref(pref: MusicPref): string {
  return JSON.stringify({ on: pref.on === true, ...(pref.trackId ? { trackId: pref.trackId } : {}) })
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

export type MusicInterrupt = "paused" | "error"

export type MusicAudioHandle = {
  url: string
  play: () => Promise<void>
  pause: () => void
  // Optional: report pauses/errors the controller did not cause
  // (iOS audio interruption, another app taking the session, a
  // media error) so the HUD never claims "looping" while silent.
  // Returns an unsubscribe function.
  watch?: (notify: (kind: MusicInterrupt) => void) => () => void
  // Live paused flag, when known: pause events are dispatched
  // asynchronously, so a queued event can arrive after playback
  // already resumed; such a stale event must be ignored.
  paused?: () => boolean
}

export type MusicControllerDeps = {
  loadAudio: (track: MusicTrack) => Promise<MusicAudioHandle>
  loadCover: (track: MusicTrack) => Promise<string>
  revoke: (url: string) => void
  remember: (on: boolean, track: MusicTrack) => void
  onChange?: (state: MusicState, cover: string, track: MusicTrack) => void
  tracks?: readonly MusicTrack[]
  initialTrackId?: string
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
  track: MusicTrack
  private readonly tracks: readonly MusicTrack[]
  private audio: MusicAudioHandle | null = null
  private generation = 0
  // Which attempt last called play() on the retained handle. A
  // stale play() resolution may only pause the handle while it is
  // still the latest caller; after a rapid reopen the newer
  // attempt owns the handle and must not be stopped (QA10/QA20).
  private playOwner = 0
  private unwatch: (() => void) | null = null
  // True only while the controller itself calls pause(), so the
  // resulting pause event is not mistaken for an interruption.
  private selfPause = false
  private disposed = false
  private deps: MusicControllerDeps

  constructor(deps: MusicControllerDeps) {
    this.deps = deps
    this.tracks = deps.tracks?.length ? deps.tracks : MUSIC_TRACKS
    this.track = this.tracks.find(track => track.id === deps.initialTrackId) ?? this.tracks[0]
  }

  // React StrictMode remounts effects in dev: allow reuse after a
  // cleanup dispose. A no-op in production's single mount.
  revive() {
    this.disposed = false
    this.emit()
  }

  private emit() {
    if (!this.disposed) this.deps.onChange?.(this.state, this.cover, this.track)
  }

  private setState(next: MusicState) {
    this.state = next
    this.emit()
  }

  private pauseHandle(handle: MusicAudioHandle) {
    this.selfPause = true
    try { handle.pause() } finally { this.selfPause = false }
  }

  private adopt(handle: MusicAudioHandle) {
    this.audio = handle
    this.unwatch = handle.watch?.((kind) => {
      if (this.disposed || this.selfPause || this.audio !== handle) return
      if (kind === "error") {
        // A real media error kills the handle in every state that
        // still holds one — including "loading" (play() still
        // pending: its later rejection must not leave a dead
        // handle that every retry replays) and "error" (play()
        // rejected first, the error event arrived after). A plain
        // play() rejection without a media error (e.g. NotAllowed)
        // never reaches here, so that handle stays reusable.
        if (this.state === "off") return
        const wasPlaying = this.state === "playing"
        // Invalidate the pending attempt and any in-flight cover
        // load: late resolutions must be revoked on arrival, not
        // refill the released HUD or rewrite the state.
        this.generation++
        this.setState("error")
        if (wasPlaying) this.deps.remember(false, this.track)
        this.releaseLoaded()
        this.emit()
      } else {
        if (this.state !== "playing") return
        // Stale queued pause event: playback already resumed.
        if (handle.paused?.() === false) return
        this.setState("paused")
        this.deps.remember(false, this.track)
      }
    }) ?? null
  }

  private releaseLoaded() {
    this.unwatch?.()
    this.unwatch = null
    if (this.audio) {
      this.pauseHandle(this.audio)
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
      if (this.audio) this.pauseHandle(this.audio)
      this.setState("paused")
      this.deps.remember(false, this.track)
      return this.state
    }
    if (this.state === "loading") {
      // Second tap cancels the pending attempt; its late arrival
      // is stale and gets revoked instead of playing.
      this.generation++
      this.setState("paused")
      this.deps.remember(false, this.track)
      return this.state
    }
    const selected = this.track
    const attempt = ++this.generation
    const current = () => !this.disposed && attempt === this.generation
    this.setState("loading")
    if (!this.cover) {
      this.deps
        .loadCover(selected)
        .then((url) => {
          if (!current()) {
            if (url !== this.cover) this.deps.revoke(url)
            return
          }
          this.cover = url
          this.emit()
        })
        .catch(() => {})
    }
    try {
      if (!this.audio) {
        const handle = await this.deps.loadAudio(selected)
        if (!current()) {
          // Only clean up a handle no newer attempt has adopted.
          if (this.audio !== handle) {
            this.pauseHandle(handle)
            this.deps.revoke(handle.url)
          }
          return this.state
        }
        this.adopt(handle)
      }
      const handle = this.audio
      if (!handle) return this.state
      this.playOwner = attempt
      await handle.play()
      if (!current()) {
        // Closed/cancelled/unmounted while play() was pending:
        // stay silent and keep the remembered choice as the user
        // last set it — but only touch the handle while this
        // attempt still owns it. A rapid reopen reuses the same
        // handle (or loads a new one); pausing/releasing then
        // would stop the current playback (QA10/QA20).
        if (this.audio === handle && this.playOwner === attempt) {
          this.pauseHandle(handle)
          if (this.state === "off" || this.disposed) this.releaseLoaded()
        } else if (this.audio !== handle) {
          // A different track owns playback now. A late play resolution
          // must silence the old handle without touching the new one.
          this.pauseHandle(handle)
        }
        return this.state
      }
      this.setState("playing")
      this.deps.remember(true, this.track)
    } catch {
      if (!current()) return this.state
      this.setState("error")
      this.deps.remember(false, this.track)
    }
    return this.state
  }

  async selectTrack(id: string): Promise<MusicState> {
    if (this.disposed) return this.state
    const next = this.tracks.find(track => track.id === id)
    if (!next || next.id === this.track.id) return this.state
    // Explicit selection during playback/loading continues with the new
    // track; a selection while stopped/paused stays quiet until Play.
    const resume = this.state === "playing" || this.state === "loading"
    const paused = this.state === "paused"
    this.generation++
    this.releaseLoaded()
    this.track = next
    this.setState(paused ? "paused" : "off")
    this.deps.remember(false, this.track)
    return resume ? this.toggle() : this.state
  }

  // Single explicit play intent (collection wall / landmark tap):
  // selection and start happen in one synchronous step, so there is
  // no awaited gap where a later close/pause/switch could be undone
  // by a stale continuation re-toggling playback on. The start
  // attempt itself carries the usual generation token, so closing
  // or switching during a slow load still wins.
  async playTrack(id: string): Promise<MusicState> {
    if (this.disposed) return this.state
    const next = this.tracks.find(track => track.id === id)
    if (!next) return this.state
    if (next.id !== this.track.id) {
      const paused = this.state === "paused"
      this.generation++
      this.releaseLoaded()
      this.track = next
      this.setState(paused ? "paused" : "off")
    }
    // Already playing or loading this track: keep going, never
    // toggle it off. Off/paused/error: start (or retry) now.
    if (this.state === "playing" || this.state === "loading") return this.state
    return this.toggle()
  }

  close() {
    this.generation++
    this.releaseLoaded()
    this.setState("off")
    this.deps.remember(false, this.track)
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

