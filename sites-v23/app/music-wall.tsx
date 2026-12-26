"use client"
import "./gallery-art.css"
import { MUSIC_TRACKS } from "./music-logic"
import { LANDMARK_NAMES, PLAY_TRACK_EVENT, landmarkTrack, wallSlots } from "./music-wall-logic"

// 6.5 vinyl collection wall: shipped tracks show their real cover
// and play through the existing MusicPlayer (explicit tap only,
// never autoplay); unreleased album slots stay locked with no
// invented titles. Selection is announced via PLAY_TRACK_EVENT so
// the HUD controller remains the single playback owner.
export function MusicWall({ ja = false, albumGoal = 12 }: { ja?: boolean; albumGoal?: number }) {
  const t = (c: string, j: string) => (ja ? j : c)
  const slots = wallSlots(MUSIC_TRACKS, albumGoal)
  const play = (trackId: string) =>
    window.dispatchEvent(new CustomEvent(PLAY_TRACK_EVENT, { detail: { trackId } }))
  // Landmark entry: explicit tap only (never autoplay on arrival);
  // the landmark's preferred shipped track, else catalog default.
  const playLandmark = (landmarkId: string) => {
    const track = landmarkTrack(landmarkId, MUSIC_TRACKS)
    if (track) play(track.id)
  }
  return (
    <section aria-label={t("黑胶收藏墙", "レコードコレクション壁")}>
      <h3>{t("黑胶收藏墙", "レコードコレクション壁")}<em>{MUSIC_TRACKS.length} / {slots.length}</em></h3>
      <div className="musicWall" lang={ja?"ja":"zh-CN"}>
        {slots.filter(slot=>slot.kind==="track").map(slot =>
          (
            <button
              key={slot.track.id}
              type="button"
              className="musicWall__disc"
              aria-label={t(`播放 ${slot.track.title}`, `${slot.track.title}を再生`)}
              onClick={() => play(slot.track.id)}
            >
              <span className="musicWall__cover" aria-hidden="true" style={{ backgroundImage: `url("${slot.track.coverSrc}")` }} />
              <strong>{slot.track.title}</strong>
              <small>{slot.track.subtitle ?? slot.track.artist}</small>
            </button>
          )
        )}
        {slots.some(slot=>slot.kind==="locked")&&<span className="musicWall__pending" aria-hidden="true">{t("未发行", "未発売")}</span>}
        {slots.filter(slot=>slot.kind==="locked").map(slot => (
            <div key={`locked-${slot.index}`} className="musicWall__disc musicWall__disc--locked">
              <strong>{String(slot.index + 1).padStart(2, "0")}</strong>
              <small>{t("未发行", "未発売")}</small>
            </div>
          ),
        )}
      </div>
      <small>{t("点已发行唱片即可播放；新歌发行后自动上墙。", "発売済みレコードをタップで再生。新曲は発売後に並びます。")}</small>
      <h4>{t("地标选曲", "ランドマーク選曲")}</h4>
      <div className="musicWall__landmarks">
        {LANDMARK_NAMES.map(l => (
          <button
            key={l.id}
            type="button"
            aria-label={t(`在${l.zh}播放`, `${l.ja}で再生`)}
            onClick={() => playLandmark(l.id)}
          >
            {t(l.zh, l.ja)}
          </button>
        ))}
      </div>
    </section>
  )
}
