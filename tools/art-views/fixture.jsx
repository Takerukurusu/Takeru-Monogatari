import {MUSIC_TRACKS} from "./music-logic"
import {createRoot} from "react-dom/client"
import NaritaMap from "./narita-map"
import {MusicWall} from "./music-wall"
import {AchievementGallery} from "./medals"
import {gallery} from "./medal-logic"
import {ShareCard} from "./share-card"
import {Trends} from "./year"
import {Postcard} from "./visual-postcard"

if(location.search.includes("many"))for(const id of ["demo1","demo2"])
 MUSIC_TRACKS.push({...MUSIC_TRACKS[0],id,title:"架空の曲・长标题".repeat(4)})
const ja=location.search.includes("ja"),l=(cn,jp)=>ja?jp:cn
localStorage.setItem("mou5",JSON.stringify({sky:false,lang:ja?1:0}))
const done=Array.from({length:14},(_,i)=>({id:"t"+i,section:0,cat:i%3,kind:1,xp:1,date:"2026-02-0"+(1+i%4)}))
const data=gallery(done,new Set(done.map(i=>i.id)),done.map(t=>t.date),"2026-12-26")
const events=[24,78,215,48,360,149,328,488,235,332,169,390].map((award,i)=>({stamp:new Date(Date.UTC(2026,i,3)).toISOString(),award}))
const year={year:2026,done,events,entries:[],ja,l}
window.addEventListener("mou:play-track",e=>window.chosen=e.detail.trackId)
createRoot(document.getElementById("root")).render(<main className="deck">
 <NaritaMap onReturnHome={()=>{}} onSelectScene={n=>window.place=n} currentTheme={3} onResetScene={()=>{}}/>
 <MusicWall ja={ja}/>
 <AchievementGallery data={data} ja={ja} study={false}/>
 <ShareCard lv={27} exp={8640} progress={640} need={1000} done={126} title="PRIVATE_FIXTURE" chapter="CHAPTER 06" date="2026-12-26" ja={ja} l={l}/>
 <Trends {...year}/>
 <Postcard {...year}/>
</main>)
