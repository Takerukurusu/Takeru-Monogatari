import type { L } from "./language"
import {oilGauge} from "./visual-core"

export function Instrument({car,l}:{car:{km:number,oil:number,due:number,date:string},l:L}) {
 const v=oilGauge(car.km,car.oil,car.due)
 if(!v)return null
 const status=v.level==="ok"?l("周期内","周期内"):v.level==="soon"?l("即将到期","交換間近"):l("已到期","交換時期")
 return <section className="vDial" data-state={v.level}>
   <h3>V161S <em>{car.date} · {status}</em></h3>
   <svg viewBox="0 0 320 165" role="img" aria-label={l("机油周期剩余","オイル交換まで")+" "+Math.round(v.ratio*100)+"%, "+l("里程表","走行距離")+" "+car.km+" km"}>
    <path d="M44 144a116 116 0 0 1 232 0" stroke="#415372" strokeWidth="12" fill="none"/>
    <path d="M44 144a116 116 0 0 1 232 0" pathLength="100" stroke="currentColor" strokeWidth="12" fill="none" strokeDasharray={v.ratio*100+" 100"}/>
    {Array.from({length:41},(_,i)=><path key={i} transform={"rotate("+i*4.5+" 160 144)"} stroke="currentColor" opacity={i%4 ? .55 : 1} d={i%4?"M58 144h5":"M58 144h11"}/>)}
    <path d="M22 144l12 -6v12Z" fill="currentColor" transform={"rotate("+v.ratio*180+" 160 144)"}/>
    <g textAnchor="middle" fill="currentColor">
     <text x="160" y="84" fontSize="11" letterSpacing="3">ODOMETER</text>
     <text x="160" y="119" fontFamily="monospace" fontWeight="bold" fontSize="30">{String(car.km).padStart(6,"0")}</text>
     <text x="160" y="140" fontSize="12">km</text>
    </g>
   </svg>
   <div className="between"><strong>{l("机油周期余量","オイル残り")} {Math.round(v.ratio*100)}%</strong>
    <span>{v.left<0?l("超出","超過"):l("剩余","残り")} {Math.abs(v.left)} km</span></div>
   <small>{l("按已录入里程计算，非实时车况。","記録した走行距離から算出。リアルタイム計測ではありません。")}</small>
 </section>
}
