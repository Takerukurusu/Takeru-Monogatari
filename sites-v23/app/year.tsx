"use client"
import {useEffect,useRef} from "react"
import {seasons} from "./narita-art"
import { tokyo, type Task, type EventRow } from "./data"
import { months, type Localize } from "./next-core"

export function Trends({done,events,entries,year,l}:{
  done:Task[], events:EventRow[], entries:Task[], year:number, l:Localize
}) {
  const strip=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{const c=strip.current?.getContext("2d");if(c)seasons(c)},[])
  const rows=months(done,events,entries,year,tokyo)
  const max=Math.max(1,...rows.map(r=>r.done))
  const trend=rows.map((m,i)=>({...m,cumulative:rows.slice(0,i+1).reduce((sum,row)=>sum+row.exp,0)}))
  return <section>
    <h3>{year} · {l("每月成长","月別の成長")}</h3>
    <canvas ref={strip} width={1080} height={320} aria-hidden="true" style={{width:"100%",height:"auto",display:"block",imageRendering:"pixelated"}}/>
    <p>{l("车辆记录合计","車両記録合計")} ¥{rows.reduce((sum,r)=>sum+r.cost,0).toLocaleString("ja-JP")}</p>
    <table style={{width:"100%",fontVariantNumeric:"tabular-nums",fontSize:".86rem"}}>
      <thead><tr><th>{l("月","月")}</th><th>{l("完成","達成")}</th><th>EXP</th>
        <th>Σ EXP</th><th>{l("车费","車両費")}</th></tr></thead>
      <tbody>{trend.map(m=><tr key={m.month}><th scope="row">{m.month}</th>
        <td style={{background:"linear-gradient(90deg,#806337 "+m.done/max*100+"%,transparent 0)"}}>{m.done}</td>
        <td>{m.exp}</td><td>{m.cumulative}</td><td>¥{m.cost}</td></tr>)}</tbody>
    </table>
    <small>{l("累计经验从当年一月起算。车费只计未归档的车辆记录，不重复计算关联账目。","累計経験値は1月から。車両費は保管済みと連携家計簿を除きます。")}</small>
  </section>
}
