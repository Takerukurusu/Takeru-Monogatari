"use client"
import {useMemo,useState} from "react"
// V28 modules: real read-only logic, default off, never writes save.
export type ModuleData={lastKm:number,nowKm:number,dates:string[],expenses:{date:string,amount:number}[],lastBackupAt:string|null}
function maintenanceDue(d:ModuleData){return d.lastKm+1500-d.nowKm}
function streak(dates:string[]){const d=[...new Set(dates)].sort();let cur=d.length?1:0;for(let i=1;i<d.length;i++)cur=(+new Date(d[i])-+new Date(d[i-1]))/864e5===1?cur+1:1;return cur}
function monthTotal(expenses:ModuleData["expenses"],month:string){return expenses.filter(e=>e.date.startsWith(month)).reduce((s,e)=>s+e.amount,0)}
export function ModulePanel({data}:{data?:ModuleData}){
  const [open,setOpen]=useState(false)
  const [privacy,setPrivacy]=useState(false)
  const d=data??{lastKm:1000,nowKm:2000,dates:["2026-12-19","2026-12-20","2026-12-21"],expenses:[{date:"2026-12-01",amount:500}],lastBackupAt:null}
  const view=useMemo(()=>({kmLeft:maintenanceDue(d),streak:streak(d.dates),month:monthTotal(d.expenses,"2026-12")}),[d])
  if(!open)return <button className="add" onClick={()=>setOpen(true)}>模块 / Modules</button>
  return <section aria-label="modules">
    <button className="add" aria-pressed={privacy} onClick={()=>setPrivacy(!privacy)}>隐私模式{privacy?" 开":" 关"}</button>
    <div>车辆保养还剩 {view.kmLeft} km</div>
    <div>任务连击 {view.streak} 天</div>
    <div>本月支出 {privacy?"•••":"¥"+view.month}</div>
    <div>存档备份 {d.lastBackupAt??"未记录"}</div>
    <div>快速记账 ¥100 ¥500 ¥1000 ¥3000</div>
    <div>日历 {d.dates.length} 天有记录</div>
    <button className="add" onClick={()=>setOpen(false)}>关闭</button>
  </section>
}
