"use client"
import {useMemo,useState} from "react"
// V28 modules with real read-only logic. Default off, never writes save.
function maintenanceDue(lastKm:number,nowKm:number){return lastKm+1500-nowKm}
function streak(dates:string[]){const d=[...new Set(dates)].sort();let cur=d.length?1:0;for(let i=1;i<d.length;i++)cur=(+new Date(d[i])-+new Date(d[i-1]))/864e5===1?cur+1:1;return cur}
export function ModulePanel(){
  const [open,setOpen]=useState(false)
  const [privacy,setPrivacy]=useState(false)
  const demo=useMemo(()=>({kmLeft:maintenanceDue(1000,2000),streak:streak(["2026-12-19","2026-12-20","2026-12-21"])}),[])
  if(!open)return <button className="add" onClick={()=>setOpen(true)}>模块 / Modules</button>
  return <section aria-label="modules">
    <button className="add" aria-pressed={privacy} onClick={()=>setPrivacy(!privacy)}>隐私模式{privacy?" 开":" 关"}</button>
    <div>车辆保养还剩 {demo.kmLeft} km</div>
    <div>任务连击 {demo.streak} 天</div>
    <div>{privacy?"金额 •••":"存档健康 · 快速记账 · 日历 · 提醒报表"}</div>
    <button className="add" onClick={()=>setOpen(false)}>关闭</button>
  </section>
}
