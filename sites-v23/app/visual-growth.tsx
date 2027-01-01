import {tokyo,type EventRow} from "./data"
import {stats,statsJ,type L} from "./language"
import {curve,ranks,ratings} from "./visual-core"

export function GrowthTrace({journal,today,l,ja,previous,current}:{
 journal:EventRow[],today:string,l:L,ja:boolean,previous:string,current:string
}){
 const a=ratings(previous), b=ratings(current)
 const weeks=curve(journal,today,tokyo)
 const max=Math.max(1,...weeks.map(w=>w.xp))
 const points=weeks.map((w,i)=>[19+i*40,112-84*w.xp/max])
 const line=points.map(([x,y])=>x+","+y).join(" ")
 const past=weeks.slice(0,4).reduce((s,w)=>s+w.xp,0)
 const recent=weeks.slice(4).reduce((s,w)=>s+w.xp,0)
 return <section className="vGrowth">
   <h3>{l("成长轨迹","成長の軌跡")} · 8 {l("周","週")}</h3>
   <p>{l("最近四周","直近4週")} +{recent} EXP · {l("较前四周","前4週比")} {recent>past?"+":""}{recent-past}</p>
   <svg viewBox="0 0 318 138" role="img" aria-label={l("每七日新增经验","7日ごとの獲得経験値")+": "+weeks.map(w=>w.end.slice(5)+" +"+w.xp+" EXP").join(", ")}>
    {[28,56,84,112].map(y=><path key={y} d={"M8 "+y+"h302"} stroke="currentColor" opacity=".18"/>)}
    <polygon points={"19,112 "+line+" 299,112"} fill="currentColor" opacity=".1"/>
    <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2"/>
    {points.map(([x,y],i)=><g key={i} fill="currentColor" textAnchor="middle" fontSize="10">
      <rect x={x-3} y={y-3} width="6" height="6"/>
      <text x={x} y={y-9}>{weeks[i].xp}</text><text x={x} y="130">{weeks[i].end.slice(5)}</text>
    </g>)}
   </svg>
   <small>{l("每点为截至该日的七天。虚线为上次评级，缺少历史时不推算。","各点は表示日までの7日間。破線は前回の評価。履歴なしの場合は推定しません。")}</small>
   <div className="vChanges">{b.map((v,i)=><span key={i}>{(ja?statsJ:stats)[i]}　{ranks[a[i]]} → <b>{ranks[v]}</b></span>)}</div>
 </section>
}
