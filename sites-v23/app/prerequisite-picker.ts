"use client"
import { createElement as h, useState } from "react"
import { canLink, dependency, linkChoices, type LinkedTask } from "./practical-logic"
type ChoiceTask = LinkedTask & { title: string; jTitle: string; code: string }
type Localize=(c:string,j:string)=>string
// Native select inside the existing detail editor. No new navigation or save call.
export function PrerequisitePicker<T extends ChoiceTask>({task,all,title,l,change}:{
  task:T; all:readonly T[]; title:(t:T)=>string; l:Localize; change:(id:string)=>void
}) {
  const [query,Search]=useState("")
  const index=new Map(all.map(t=>[t.id,t]))
  if(task.section!==0||[1,2,7].includes(task.kind)) return null
  const dep=dependency(task,index), choices=linkChoices(task,all,index)
  const q=query.trim().toLowerCase(), current=task.prerequisiteId||""
  const filtered=choices.filter(t=>!q||[t.title,t.jTitle,t.code,t.id].some(x=>x.toLowerCase().includes(q)))
  const visible=filtered.slice(0,80)
  const selected=index.get(current)
  // Keep the current option even when it is archived, invalid or filtered out,
  // so simply opening the dialog never clears an existing dependency.
  if(selected&&current&&!visible.some(t=>t.id===current)) visible.unshift(selected)
  const label=l("前置任务（可选）","前提クエスト（任意）")
  return h("details",{open:current?true:undefined,style:{marginTop:8}},
    h("summary",null,label,current?dep.state==="ready"?l(" · 已满足"," · 条件達成"):dep.state==="waiting"?l(" · 未完成"," · 未完了"):l(" · 需核对"," · 要確認"):""),
    h("small",null,l("只关联已有一次性任务。用于安排顺序，不自动完成、不另发经验。","既存の単発クエストを関連付け、順序を案内します。自動完了・追加EXPなし。")),
    dep.state==="waiting"&&dep.prerequisite?h("p",null,l("先处理：","先に対応：")+title(dep.prerequisite)):null,
    dep.state==="review"?h("p",{role:"status"},l("关联已失效或循环，请清除或重新选择。","関連が無効か循環しています。解除または再選択してください。")):null,
    h("label",null,l("搜索已有任务","既存クエスト検索"),h("input",{type:"search",value:query,onChange:(e:{target:{value:string}})=>Search(e.target.value)})),
    h("label",null,label,h("select",{value:current,onChange:(e:{target:{value:string}})=>{
      const id=e.target.value, candidate=index.get(id)
      if(!id||(candidate&&canLink(task,candidate,index))) change(id)
    }},
      h("option",{value:""},l("无前置任务","前提なし")),
      current&&!selected?h("option",{value:current,disabled:true},l("已失效的关联","無効な関連")):null,
      ...visible.map(t=>h("option",{key:t.id,value:t.id,disabled:t.id!==current&&!canLink(task,t,index)},title(t)+(t.status===2?l("（已完成）","（クリア済）"):""))))),
    filtered.length>80?h("small",null,l("缩小搜索范围以选择其他任务。","検索条件を絞ってください。")):null)
}
