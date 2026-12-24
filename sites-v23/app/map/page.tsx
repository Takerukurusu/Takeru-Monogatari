// 6.5 map walking prototype entry (/map). Standalone route so this phase
// does not touch app/page.tsx while #155/#159/#160 are in flight there;
// linking it from the home screen is a later integration step.
import Link from "next/link"
import NaritaMap from "../narita-map"
import { MusicPlayer } from "../music-player"

export default function MapPage() {
  return (
    <main style={{ padding: "20px 14px 40px", fontFamily: "system-ui, sans-serif" }}>
      <h1 style={{ textAlign: "center", fontSize: 26, margin: "4px 0 2px" }}>
        成田小地图 · 成田マップ
      </h1>
      <p style={{ textAlign: "center", opacity: 0.75, margin: "0 0 16px" }}>
        猛物語 6.5 地图联动：地标选曲、同行伙伴与成田天气季节同步：成田站、新胜寺表参道、成田机场、桥贺台、AEON TOWN、公津の杜、成田山公园。
      </p>
      <NaritaMap />
      <MusicPlayer />
      <p style={{ textAlign: "center", marginTop: 18 }}>
        <Link href="/">← 回到猛物語主页</Link>
      </p>
    </main>
  )
}
