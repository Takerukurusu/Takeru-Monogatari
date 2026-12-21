"use client"
import {useState} from "react"
// J/K/L module panel. Default off; display-only, never writes save data.
export function ModulePanel(){
  const [on,setOn]=useState(false)
  const [privacy,setPrivacy]=useState(false)
  if(!on)return <button className="add" onClick={()=>setOn(true)}>模块 / Modules</button>
  return <section aria-label="modules">
    <button className="add" onClick={()=>setPrivacy(!privacy)}>{privacy?"显示金额":"隐私模式"}</button>
    <div>车辆保养 · 存档健康 · 快速记账 · 日历 · 连击成就 · 提醒报表</div>
    <div>{privacy?"金额 •••":"模块已启用（只读展示）"}</div>
    <button className="add" onClick={()=>setOn(false)}>关闭</button>
  </section>
}
