"use client"
import {useState} from "react"
// V28 modules: read-only, default off, no sample data. Renders only with real data prop.
export type ModuleData={lastKm:number,nowKm:number,dates:string[],expenses:{date:string,amount:number}[],lastBackupAt:string|null}
function streak(dates:string[]){const d=[...new Set(dates)].sort();let cur=d.length?1:0;for(let i=1;i<d.length;i++)cur=(+new Date(d[i])-+new Date(d[i-1]))/864e5===1?cur+1:1;return cur}
export function ModulePanel({data}:{data?:ModuleData}){
  const [open,setOpen]=useState(false)
  const [privacy,setPrivacy]=useState(false)
  if(!data)return null
  if(!open)return <button className="add" onClick={()=>setOpen(true)}>模块 / Modules</button>
  const month=new Date().toISOString().slice(0,7)
  const monthTotal=data.expenses.filter(e=>e.date.startsWith(month)).reduce((s,e)=>s+e.amount,0)
  return <section aria-label="modules">
    <button className="add" aria-pressed={privacy} onClick={()=>setPrivacy(!privacy)}>隐私模式{privacy?" 开":" 关"}</button>
    <div>车辆保养还剩 {data.lastKm+1500-data.nowKm} km</div>
    <div>任务连击 {streak(data.dates)} 天</div>
    <div>本月支出 {privacy?"•••":"¥"+monthTotal}</div>
    <div>存档备份 {data.lastBackupAt??"未记录"}</div>
    <button className="add" onClick={()=>setOpen(false)}>关闭</button>
  </section>
}
