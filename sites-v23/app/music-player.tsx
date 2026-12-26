"use client"
import { createContext, useContext, type ReactNode, useEffect, useRef, useState } from "react"
import {
  MUSIC_TRACKS,
  MUSIC_STORAGE_KEY,
  MusicController,
  parseMusicPref,
  serializeMusicPref,
  type MusicState,
} from "./music-logic"
import { PLAY_TRACK_EVENT, parsePlayTrackDetail } from "./music-wall-logic"

// 6.2 music HUD: panel visibility is independent of playback. The
// record launcher stays small; dismissing its card never stops BGM.
// Only explicit play/pause/stop controls touch the existing controller.
async function loadBlobUrl(src: string, type: string): Promise<string> {
  const res = await fetch(src)
  if (!res.ok) throw new Error(`music asset ${res.status}`)
  const blob = await res.blob()
  if (!blob.size) throw new Error("music asset empty")
  return URL.createObjectURL(new Blob([blob], { type }))
}

const Monitor = createContext<ReactNode>(null)

export function RoomMusicScreen() {
  return useContext(Monitor)
}

export function MusicPlayer({ ja = false, children }: { ja?: boolean; children?: ReactNode }) {
  const [state, setState] = useState<MusicState>("off")
  const [open, setOpen] = useState(false)
  const launcherRef = useRef<HTMLButtonElement | null>(null)
  const [cover, setCover] = useState<string>("")
  const [track, setTrack] = useState(MUSIC_TRACKS[0])
  const controllerRef = useRef<MusicController | null>(null)
  const t = (c: string, j: string) => (ja ? j : c)

  function controller(): MusicController {
    if (!controllerRef.current) {
      let initialTrackId: string | undefined
      try { initialTrackId = parseMusicPref(localStorage.getItem(MUSIC_STORAGE_KEY)).trackId } catch {}
      controllerRef.current = new MusicController({
        initialTrackId,
        loadAudio: async (selected) => {
          const url = await loadBlobUrl(selected.audioSrc, selected.audioType)
          const audio = new Audio(url)
          audio.loop = true
          audio.preload = "auto"
          return {
            url,
            play: () => audio.play(),
            pause: () => audio.pause(),
            paused: () => audio.paused,
            watch: (notify) => {
              // Pause events queue asynchronously; if playback has
              // already resumed, this event is stale — drop it.
              const onPause = () => { if (audio.paused) notify("paused") }
              const onError = () => notify("error")
              audio.addEventListener("pause", onPause)
              audio.addEventListener("error", onError)
              return () => {
                audio.removeEventListener("pause", onPause)
                audio.removeEventListener("error", onError)
              }
            },
          }
        },
        loadCover: (selected) => loadBlobUrl(selected.coverSrc, selected.coverType),
        revoke: (url) => URL.revokeObjectURL(url),
        remember: (on, selected) => {
          try {
            localStorage.setItem(
              MUSIC_STORAGE_KEY,
              serializeMusicPref({ on, trackId: selected.id }),
            )
          } catch {}
        },
        onChange: (next, nextCover, selected) => {
          setState(next)
          setCover(nextCover)
          setTrack(selected)
        },
      })
    }
    return controllerRef.current
  }

  // Never auto-play on mount: the player starts quiet and folded.
  // Keep the existing controller's cleanup and remembered preference.
  useEffect(() => {
    controller().revive()
    return () => controllerRef.current?.dispose()
  }, [])

  useEffect(()=>{
    const openFromRoom=()=>setOpen(true)
    // Collection-wall tap: explicit user gesture, so selecting the
    // track and starting playback is allowed; unknown ids ignored.
    const playTrack=(e:Event)=>{
      const id=parsePlayTrackDetail((e as CustomEvent).detail,MUSIC_TRACKS)
      if(!id)return
      setOpen(true)
      const c=controller()
      void c.playTrack(id)
    }
    window.addEventListener("mou:open-music",openFromRoom)
    window.addEventListener(PLAY_TRACK_EVENT,playTrack)
    return ()=>{window.removeEventListener("mou:open-music",openFromRoom);window.removeEventListener(PLAY_TRACK_EVENT,playTrack)}
  },[])
  function collapse() {
    setOpen(false)
    launcherRef.current?.focus()
  }

  const coverImage = `url("${cover || track.coverSrc}")`
  const index = MUSIC_TRACKS.findIndex(item => item.id === track.id) + 1
  const playing = state === "playing"
  const loading = state === "loading"
  const label = playing
    ? t("暂停背景音乐", "BGMを一時停止")
    : loading
      ? t("取消加载", "読込を中止")
      : state === "error"
        ? t("重试播放背景音乐", "BGMを再試行")
        : t("播放背景音乐", "BGMを再生")
  const status = playing
    ? t("循环播放", "ループ再生")
    : loading
      ? t("正在加载", "読込中")
      : state === "error"
        ? t("加载失败 · 重试", "読込失敗 · 再試行")
        : state === "paused"
          ? t("已暂停", "一時停止")
          : t("等待播放", "再生待ち")

  // Project the same player into the painted display. Keep the square
  // sleeve visible even before play and after the audio handle is released.
  const screen = <>
    <svg aria-hidden="true" viewBox="0 0 144 128" preserveAspectRatio="none"
      style={{ position:"absolute", left:"77%", top:"34%", width:"12.5%", height:"6.25%", pointerEvents:"none" }}>
      <g transform="matrix(.86 .36 -.22 .80 29 14)">
        <path fill="#0b1934" d="M0 0H126V80H0Z"/>
        <image href={cover || track.coverSrc} x="1" y="1" width="78" height="78"/>
        <path fill={playing ? "#ffe298" : "#c1d2eb"} d={
          loading ? "M91 37h5v6h-5zM101 37h5v6h-5zM111 37h5v6h-5z" :
          state === "error" ? "M99 25h7v19h-7zM99 49h7v7h-7z" :
          playing ? "M92 25h8v30h-8zM106 25h8v30h-8z" : "M93 24l23 16-23 16z"
        }/>
      </g>
    </svg>
    <button type="button" aria-label={track.title+" · "+status+" · "+label} aria-pressed={playing}
      onClick={() => void controller().toggle()}
      style={{position:"absolute",left:"83.5%",top:"37.3%",translate:"-50% -50%",width:"14%",height:"7%",minWidth:44,minHeight:44,zIndex:2,border:0,background:"transparent",padding:0,boxShadow:"none"}}/>
  </>

  return (
    <>
    <Monitor.Provider value={screen}>{children}</Monitor.Provider>
    <aside
      className="mouMusic"
      data-playing={playing}
      aria-label={t("背景音乐", "BGM")}
      onKeyDown={e => { if (e.key === "Escape" && open) collapse() }}
    >
      {open && (
        <section id="mou-music-panel" className="mouMusic__panel" aria-label={t("唱片播放器", "レコードプレーヤー")}>
          <div className="mouMusic__header">
            <span className="mouMusic__mark">BGM <i/> {String(index).padStart(2, "0")}</span>
            <span className="mouMusic__status" role="status"><i/>{status}</span>
            <button className="mouMusic__collapse" type="button" aria-label={t("收起播放器", "プレーヤーを閉じる")} onClick={collapse}>
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </button>
          </div>
          <div className="mouMusic__body">
            <div className="mouMusic__cover" aria-hidden="true" style={{ backgroundImage: coverImage }}/>
            <div className="mouMusic__info">
              <strong>{track.title}</strong>
              {track.subtitle && <small>{track.subtitle}</small>}
              <small>{track.artist}</small>
            </div>
            <button className="mouMusic__play" type="button" aria-label={label} aria-pressed={playing} onClick={() => void controller().toggle()}>
              {playing || loading
                ? <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>
                : <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l12-7z"/></svg>}
            </button>
            <button className="mouMusic__stop" type="button" aria-label={t("停止背景音乐", "BGMを停止")} disabled={state === "off"} onClick={() => controller().close()}>
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.2"/></svg>
            </button>
          </div>
          <label className="mouMusic__picker">
            <span>{t("选择歌曲", "曲を選択")}</span>
            <select value={track.id} onChange={e => void controller().selectTrack(e.target.value)}>
              {MUSIC_TRACKS.map(item => <option key={item.id} value={item.id}>{item.title}{item.subtitle ? ` · ${item.subtitle}` : ""}</option>)}
            </select>
          </label>
        </section>
      )}
      <button
        ref={launcherRef}
        className="mouMusic__launcher"
        type="button"
        aria-label={open ? t("收起背景音乐", "BGMを折りたたむ") : t("展开背景音乐", "BGMを開く")}
        aria-expanded={open}
        aria-controls={open ? "mou-music-panel" : undefined}
        onClick={() => setOpen(v => !v)}
      >
        <span className="mouMusic__disc" aria-hidden="true"><i className="mouMusic__recordCover" style={{ backgroundImage: coverImage }}/></span>
        <span className="mouMusic__light" aria-hidden="true"/>
      </button>
    </aside>
    </>
  )
}

