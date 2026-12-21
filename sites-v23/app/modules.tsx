"use client"
import {useState} from "react"
// V28 module switches. Each default off, display-only, never writes save.
const MODULES=["隐私模式","车辆保养","存档健康","快速记账","日历","连击成就","提醒报表"] as const
export function ModulePanel(){
  const [open,setOpen]=useState(false)
  const [on,setOn]=useState<Record<string,boolean>>({})
  if(!open)return <button className="add" onClick={()=>setOpen(true)}>模块 / Modules</button>
  return <section aria-label="modules">
    {MODULES.map(m=><div key={m}>
      <button className="add" aria-pressed={!!on[m]} onClick={()=>setOn({...on,[m]:!on[m]})}>{m}{on[m]?" 开":" 关"}</button>
      {on[m]&&<span> 已启用（只读）</span>}
    </div>)}
    <button className="add" onClick={()=>setOpen(false)}>关闭</button>
  </section>
}
