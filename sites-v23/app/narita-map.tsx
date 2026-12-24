"use client"

// 6.5 map walking, phase 2: clickable Narita pixel mini-map.
// Hero + Motuan walk tile by tile along the BFS path from map-logic;
// blocked tiles never get stepped on. Prototype only: fictional state,
// nothing is read from or written to any save.
import { useEffect, useState, useSyncExternalStore } from "react"
import MapLink from "next/link"
import { MUSIC_TRACKS } from "./music-logic"
import { PLAY_TRACK_EVENT, landmarkTrack } from "./music-wall-logic"
import { sceneEffect, seasonFor } from "./weather-logic"
import { useSky } from "./sky-hook"
import { useCompanion } from "./companion-store"
import { MusicPlayer } from "./music-player"
import { companionLabel, outdoorCompanion } from "./companion-logic"
import {
  LANDMARKS,
  MAP_H,
  MAP_ROWS,
  MAP_W,
  START,
  companionPosition,
  landmarkAt,
  resolveDestination,
  type Landmark,
  type Point,
} from "./map-logic"

const TILE_BG: Record<string, string> = {
  ".": "#7ec850",
  "=": "#e8d8a8",
  "+": "#d9c9a3",
  "#": "#b5654d",
  T: "#2e7d32",
  "~": "#3d8bfd",
  R: "#6b7280",
  "^": "#9a8f7a",
}
const TILE_GLYPH: Record<string, string> = {
  "#": "▦",
  T: "▲",
  "~": "≈",
  R: "╪",
  "^": "▲",
}
const LANDMARK_BADGE: Record<string, string> = {
  station: "站",
  omotesando: "参",
  airport: "空",
  home: "桥",
  "aeon-town": "店",
  "kozu-no-mori": "杜",
  "naritasan-park": "园",
}
const STEP_MS = 170

export default function NaritaMap() {
  const [hero, setHero] = useState<Point>(START)
  const [history, setHistory] = useState<Point[]>([START])
  const [path, setPath] = useState<Point[]>([])
  const [hint, setHint] = useState("点击地图任意位置，人物和墨团会走过去。")
  const [panel, setPanel] = useState<Landmark | null>(null)
  const [pending, setPending] = useState<{ target: Point; redirected: boolean } | null>(null)
  const motuan = companionPosition(history)
  const companion = outdoorCompanion(useCompanion())
  // Only UI prefs (sky/lang/weather) from mou5; never the save. Weather goes
  // through the same-origin useSky (/sky), honoring the user's sky setting.
  // Server snapshot is null = prefs not read yet, so a disabled sky setting
  // never triggers a first /sky request before mou5 is known.
  const prefsRaw = useSyncExternalStore<string | null>(() => () => {}, () => { try { return localStorage.getItem("mou5") || "{}" } catch { return "{}" } }, () => null)
  const prefs = (() => { try { const raw = JSON.parse(prefsRaw ?? "{}") as Record<string, unknown>; return { sky: typeof raw.sky === "boolean" ? raw.sky : true, lang: typeof raw.lang === "number" && [0, 1, 2].includes(raw.lang) ? raw.lang : 0, weather: typeof raw.weather === "number" && Number.isInteger(raw.weather) ? raw.weather : 0 } } catch { return { sky: true, lang: 0, weather: 0 } } })()
  const online = useSyncExternalStore((cb) => { window.addEventListener("online", cb); window.addEventListener("offline", cb); return () => { window.removeEventListener("online", cb); window.removeEventListener("offline", cb) } }, () => navigator.onLine, () => true)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const tick = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(tick) }, [])
  const ja = prefs.lang > 0
  const code = useSky(prefsRaw !== null && prefs.sky, now)
  const tokyoMonth = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tokyo", month: "numeric" }).format(now))
  const season = ["秋", "春", "夏", "冬"][seasonFor(tokyoMonth)]
  const fx = sceneEffect(tokyoMonth, prefs.weather, code)
  const weatherLabel = prefsRaw === null
    ? (ja ? "天気読み込み中" : "天气读取中")
    : !prefs.sky
      ? (ja ? "天気連動オフ" : "天气联动已关闭")
      : code === null && prefs.weather === 0
        ? (!online ? (ja ? "オフライン" : "离线") : (ja ? "天気は現在取得できません" : "天气暂不可用"))
      : fx === 2 ? (ja ? "雨" : "雨") : fx === 4 ? (ja ? "雪" : "雪") : fx === 6 ? (ja ? "曇り" : "多云") : (ja ? "晴れ" : "晴")

  const arrive = (target: Point, redirected: boolean) => {
    const landmark = landmarkAt(target.x, target.y)
    if (landmark) {
      setPanel(landmark)
      setHint(`到达「${landmark.nameZh}」。`)
    } else {
      setPanel(null)
      setHint(
        redirected
          ? "那里走不过去，已走到最近的可行走点。"
          : "到达。继续点击别处探索成田吧。",
      )
    }
  }

  const walk = (steps: Point[], target: Point, redirected: boolean) => {
    setPanel(null)
    if (!steps.length) {
      setPath([])
      setPending(null)
      arrive(target, redirected)
      return
    }
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduced) {
      setHistory((h) => [...h.slice(-8), ...steps.slice(-2)])
      setHero(target)
      setPath([])
      setPending(null)
      arrive(target, redirected)
      return
    }
    setPending({ target, redirected })
    setPath(steps)
    setHint(redirected ? "那里走不过去，改走最近的可行走点…" : "出发！墨团跟上。")
  }

  // One tile per tick; retargeting mid-walk just replaces `path`, and the
  // effect cleanup cancels the previous tick.
  useEffect(() => {
    if (!path.length || !pending) return
    const step = path[0]
    const id = setTimeout(() => {
      setHero(step)
      setHistory((h) => [...h.slice(-8), step])
      setPath(path.slice(1))
      if (path.length === 1) {
        setPending(null)
        arrive(pending.target, pending.redirected)
      }
    }, STEP_MS)
    return () => clearTimeout(id)
  }, [path, pending])

  const onTile = (x: number, y: number) => {
    const dest = resolveDestination(hero, { x, y })
    if (dest.kind === "blocked") {
      // Invalid click cancels any walk in progress: hero stays on the
      // current tile instead of continuing along the old path while the
      // hint says the clicked spot is unreachable (Shiyin review, #161).
      setPath([])
      setPending(null)
      setPanel(null)
      setHint("那里走不过去（建筑 / 水面 / 山林），已停在原地，换个位置试试。")
      return
    }
    walk(dest.path, dest.target, dest.redirected)
  }

  const pathKeys = new Set(path.map((p) => `${p.x},${p.y}`))

  return (
    <section aria-label="成田小地图（6.5 第二期原型）" style={{ maxWidth: 720, width: "100%", minWidth: 0, margin: "0 auto" }}>
      {/* Narrow screens: the map scrolls inside its own region so tiles
          keep a 44px touch target and the page itself never scrolls
          sideways (Shiyin review, #185). */}
      <div style={{ maxWidth: "100%", width: "100%", overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
      <div
        role="grid"
        aria-label="成田地图，点击移动"
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${MAP_W}, minmax(44px, 1fr))`,
          // 24 tiles x 44px + 23 gaps x 1px + 2x4px padding.
          minWidth: MAP_W * 44 + (MAP_W - 1) + 8,
          gap: 1,
          background: "#1f2937",
          padding: 4,
          borderRadius: 12,
          imageRendering: "pixelated",
        }}
      >
        {MAP_ROWS.flatMap((row, y) =>
          [...row].map((tile, x) => {
            const landmark = landmarkAt(x, y)
            const isHero = hero.x === x && hero.y === y
            const isMotuan = motuan.x === x && motuan.y === y && !isHero
            const onPath = pathKeys.has(`${x},${y}`)
            return (
              <button
                key={`${x}-${y}`}
                type="button"
                role="gridcell"
                aria-label={
                  landmark
                    ? `${landmark.nameZh} ${landmark.nameJa}`
                    : `地图格 ${x + 1},${y + 1}`
                }
                onClick={() => onTile(x, y)}
                style={{
                  position: "relative",
                  aspectRatio: "1",
                  minWidth: 44,
                  minHeight: 44,
                  width: "100%",
                  overflow: "hidden",
                  border: 0,
                  padding: 0,
                  cursor: "pointer",
                  background: TILE_BG[tile] ?? "#999",
                  boxShadow: "inset 0 0 0 1px rgba(0,0,0,.08)",
                  fontSize: "clamp(8px, 2.2vw, 14px)",
                  lineHeight: 1,
                  color: "rgba(0,0,0,.55)",
                }}
              >
                {landmark ? (
                  <span
                    aria-hidden
                    style={{
                      position: "absolute",
                      inset: "12%",
                      display: "grid",
                      placeItems: "center",
                      background: "#fff7e0",
                      border: "2px solid #b45309",
                      borderRadius: 4,
                      color: "#92400e",
                      fontWeight: 700,
                    }}
                  >
                    {LANDMARK_BADGE[landmark.id]}
                  </span>
                ) : (
                  <span aria-hidden>{TILE_GLYPH[tile] ?? ""}</span>
                )}
                {onPath && !isHero && (
                  <span
                    aria-hidden
                    style={{
                      position: "absolute",
                      inset: "38%",
                      borderRadius: "50%",
                      background: "rgba(255,255,255,.85)",
                    }}
                  />
                )}
                {isMotuan && companion && (
                  <span
                    aria-hidden
                    title={companion ? companionLabel(companion, ja) : (ja ? "同行パートナー" : "同行伙伴")}
                    style={{
                      position: "absolute",
                      inset: "18%",
                      display: "grid",
                      placeItems: "center",
                      background: "#4b5563",
                      color: "#f9fafb",
                      borderRadius: "45% 45% 50% 50%",
                      fontWeight: 700,
                    }}
                  >
                    {companion === "rourou" ? "猫" : companion === "ruanruan" ? "翼" : "墨"}
                  </span>
                )}
                {isHero && (
                  <span
                    aria-hidden
                    title="来栖猛"
                    style={{
                      position: "absolute",
                      inset: "8%",
                      display: "grid",
                      placeItems: "center",
                      background: "#1d4ed8",
                      color: "#fff",
                      border: "2px solid #fbbf24",
                      borderRadius: 6,
                      fontWeight: 800,
                      zIndex: 1,
                    }}
                  >
                    猛
                  </span>
                )}
              </button>
            )
          }),
        )}
      </div>
      </div>

      <p aria-label={ja ? "成田の天気と同行パートナー" : "成田天气与同行伙伴"} style={{ margin: "10px 2px 0", fontWeight: 600 }}>成田 · {season}{ja ? "" : "季"} · {weatherLabel}{companion ? ` · ${companionLabel(companion, ja)}${ja ? "同行" : "同行"}` : (ja ? " · ひとりで探索" : " · 独自探索")}</p>
      <p aria-live="polite" style={{ minHeight: "1.5em", margin: "10px 2px" }}>
        {hint}
      </p>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {LANDMARKS.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => onTile(l.x, l.y)}
            style={{
              padding: "8px 12px",
              borderRadius: 999,
              border: "1px solid #b45309",
              background: "#fff7e0",
              color: "#92400e",
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            前往{l.nameZh}（{l.nameJa}）
          </button>
        ))}
      </div>

      {panel && (
        <article
          aria-label={`${panel.nameZh}面板`}
          style={{
            marginTop: 14,
            padding: 16,
            borderRadius: 12,
            border: "2px solid #b45309",
            background: "#fffbeb",
            color: "#451a03",
          }}
        >
          <h2 style={{ margin: "0 0 6px", fontSize: 20 }}>
            {panel.nameZh} · {panel.nameJa}
          </h2>
          <p style={{ margin: "0 0 4px" }}>{panel.panelZh}</p>
          <p style={{ margin: "0 0 10px", opacity: 0.75 }}>{panel.panelJa}</p>
          {panel.href && (
            {/* Client-side navigation: a plain <a> here forced a full
                document reload (game restart) from the home landmark
                panel; every other in-app route change uses next/link. */}
            <MapLink
              href={panel.href}
              style={{
                display: "inline-block",
                marginRight: 8,
                padding: "6px 14px",
                borderRadius: 8,
                background: "#1d4ed8",
                color: "#fff",
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              {panel.hrefLabelZh ?? "前往"}
            </MapLink>
          )}
          <button
            type="button"
            onClick={() => { const track = landmarkTrack(panel.id, MUSIC_TRACKS); if (track) window.dispatchEvent(new CustomEvent(PLAY_TRACK_EVENT, { detail: { trackId: track.id } })) }}
            style={{ padding: "6px 14px", marginRight: 8, borderRadius: 8, border: 0, background: "#065f46", color: "#fff", cursor: "pointer", fontWeight: 600 }}
          >
            {ja ? "この地の曲を再生" : "播放此地曲目"}
          </button>
          <button
            type="button"
            onClick={() => setPanel(null)}
            style={{
              padding: "6px 14px",
              borderRadius: 8,
              border: 0,
              background: "#b45309",
              color: "#fff",
              cursor: "pointer",
            }}
          >
            关闭
          </button>
        </article>
      )}

      <p style={{ opacity: 0.65, fontSize: 13 }}>
        6.5 地图行走第二期原型（{MAP_W}×{MAP_H}）：建筑、水面、山林、铁道为禁行区，
        寻路不会穿墙、下水或上山；点击禁行区会走到最近的可行走点，太远则不移动。
        虚构原型数据，不读取或写入任何存档。
      </p>
      <MusicPlayer ja={ja} />
    </section>
  )
}
