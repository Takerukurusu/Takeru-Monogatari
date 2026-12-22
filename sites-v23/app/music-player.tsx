"use client"
import { useEffect, useRef, useState } from "react"
import {
  MUSIC_ARTIST,
  MUSIC_AUDIO_SRC,
  MUSIC_COVER_SRC,
  MUSIC_STORAGE_KEY,
  MUSIC_TITLE,
  MusicController,
  decodeBase64,
  parseMusicPref,
  serializeMusicPref,
  type MusicState,
} from "./music-logic"

// 6.2 homepage background music: fixed bottom-right button playing
// the producer's own Suno 8-bit 《夜行成田》 on loop, with a small
// cover card (夜行成田 8-BIT REMIX) while open. Default off, never
// autoplays; the on/off choice is remembered in localStorage only
// and never touches SAVE SLOT 001. Rendered globally so playback
// survives page switches; the button sits above the bottom nav.
// Audio/cover are base64 text assets (see music-logic.ts), fetched
// and decoded lazily on first play so the homepage stays light.
async function loadBlobUrl(src: string, type: string): Promise<string> {
  const res = await fetch(src)
  if (!res.ok) throw new Error(`music asset ${res.status}`)
  const bytes = decodeBase64(await res.text())
  if (!bytes) throw new Error("music asset decode")
  return URL.createObjectURL(new Blob([bytes.buffer as ArrayBuffer], { type }))
}

export function MusicPlayer({ ja = false }: { ja?: boolean }) {
  const [state, setState] = useState<MusicState>("off")
  const [open, setOpen] = useState(() => {
    try {
      return parseMusicPref(localStorage.getItem(MUSIC_STORAGE_KEY)).on
    } catch {
      return false
    }
  })
  const [cover, setCover] = useState<string>("")
  const controllerRef = useRef<MusicController | null>(null)
  const t = (c: string, j: string) => (ja ? j : c)

  function controller(): MusicController {
    if (!controllerRef.current) {
      controllerRef.current = new MusicController({
        loadAudio: async () => {
          const url = await loadBlobUrl(MUSIC_AUDIO_SRC, "audio/mpeg")
          const audio = new Audio(url)
          audio.loop = true
          audio.preload = "auto"
          return {
            url,
            play: () => audio.play(),
            pause: () => audio.pause(),
          }
        },
        loadCover: () => loadBlobUrl(MUSIC_COVER_SRC, "image/webp"),
        revoke: (url) => URL.revokeObjectURL(url),
        remember: (on) => {
          try {
            localStorage.setItem(
              MUSIC_STORAGE_KEY,
              serializeMusicPref({ on }),
            )
          } catch {}
        },
        onChange: (next, nextCover) => {
          setState(next)
          setCover(nextCover)
        },
      })
    }
    return controllerRef.current
  }

  // Restore the remembered choice as a hint only: if it was on, the
  // card shows ready-to-play, but playback still needs a tap
  // (browser autoplay policy + producer's default-off request).
  // Cleanup disposes the controller: pending loads are cancelled
  // and audio/cover object URLs released (Business #86).
  useEffect(() => {
    controller().revive()
    return () => controllerRef.current?.dispose()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function toggle() {
    setOpen(true)
    void controller().toggle()
  }

  function close() {
    controller().close()
    setOpen(false)
  }

  const label =
    state === "playing"
      ? t("暂停背景音乐", "BGMを一時停止")
      : t("播放背景音乐", "BGMを再生")
  return (
    <div
      style={{
        position: "fixed",
        right: 14,
        bottom: "calc(86px + env(safe-area-inset-bottom))",
        zIndex: 60,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        gap: 8,
      }}
    >
      {open && (
        <section
          aria-label={t("背景音乐", "BGM")}
          style={{
            display: "flex",
            gap: 10,
            alignItems: "center",
            maxWidth: "min(78vw, 320px)",
            padding: 10,
            borderRadius: 14,
            border: "1px solid #806337",
            background: "rgba(16,35,66,.94)",
            color: "#F5D78A",
            boxShadow: "0 10px 28px rgba(0,0,0,.45)",
          }}
        >
          {cover ? (
            <img
              src={cover}
              alt={MUSIC_TITLE}
              width={56}
              height={56}
              style={{ borderRadius: 10, objectFit: "cover", flex: "none" }}
            />
          ) : (
            <div
              aria-hidden
              style={{
                width: 56,
                height: 56,
                borderRadius: 10,
                flex: "none",
                display: "grid",
                placeItems: "center",
                background: "#07152E",
                fontSize: 22,
              }}
            >
              ♪
            </div>
          )}
          <div style={{ minWidth: 0 }}>
            <strong style={{ display: "block", fontSize: 14 }}>{MUSIC_TITLE}</strong>
            <small style={{ opacity: 0.85 }}>{MUSIC_ARTIST}</small>
            <small style={{ display: "block", opacity: 0.75 }}>
              {state === "playing"
                ? t("播放中 · 循环", "再生中 · ループ")
                : state === "loading"
                  ? t("加载中…", "読込中…")
                  : state === "error"
                    ? t("加载失败，点按钮重试", "読込失敗、再試行")
                    : t("已暂停", "一時停止中")}
            </small>
          </div>
          <button
            aria-label={t("关闭背景音乐", "BGMを閉じる")}
            onClick={close}
            style={{
              flex: "none",
              border: "1px solid #806337",
              borderRadius: 999,
              background: "transparent",
              color: "#F5D78A",
              width: 30,
              height: 30,
              cursor: "pointer",
            }}
          >
            ×
          </button>
        </section>
      )}
      <button
        aria-label={label}
        aria-pressed={state === "playing"}
        onClick={toggle}
        style={{
          width: 52,
          height: 52,
          borderRadius: 999,
          border: "1px solid #E6BD62",
          background: state === "playing" ? "#E6BD62" : "rgba(16,35,66,.94)",
          color: state === "playing" ? "#07152E" : "#F5D78A",
          fontSize: 22,
          cursor: "pointer",
          boxShadow: "0 8px 22px rgba(0,0,0,.45)",
        }}
      >
        {state === "loading" ? "…" : state === "playing" ? "❚❚" : "♪"}
      </button>
    </div>
  )
}
