"use client"
import {COMPANIONS,companionLabel,outdoorCompanion,type CompanionState} from "./companion-logic"
import {CompanionAvatar} from "./companion-avatar"
import type {CompanionProfile} from "./companion-profiles"
import {reviewedRoomArtwork} from "./room-art-config"
/* eslint-disable @next/next/no-img-element -- local reviewed derivative artwork */
export function CompanionGallery({state,profiles,ja}:{state:CompanionState;profiles?:CompanionProfile[];ja:boolean}){
 const l=(cn:string,jp:string)=>ja?jp:cn
 const j=ja?1:0
 const outside=outdoorCompanion(state)
 return <section>
  <h3>{l("三猫伙伴图鉴","3匹の仲間図鑑")}</h3>
  <small>{l("一次只能有一位同行伙伴；三位共用同一套智能建议能力。切换不影响任务与存档。","同行できるのは1匹だけ。3匹は同じタスク提案機能を共有します。切替は任務・セーブに影響しません。")}</small>
  {COMPANIONS.map(id=>{const p=profiles?.find(v=>v.id===id);return <details className="panel" key={id}><summary><CompanionAvatar id={id} motion={false} ja={ja}/><span className="grow">{p?.name[j]||companionLabel(id,ja)}<small>{outside===id?l("正在同行","同行中"):l("在家","自宅")}</small></span></summary>
   {id!=="motuan"&&<img src={id==="rourou"?reviewedRoomArtwork.tabby:reviewedRoomArtwork.angel} alt={p?.name[j]||companionLabel(id,ja)} style={{width:"min(40%,120px)",height:"auto",margin:"10px auto"}}/>}
   {p?<><h4>{p.identity[j]}</h4><p>{p.intro[j]}</p><small>{p.traits[j]}</small>{p.milestones.map((m,i)=><p key={i}>{m[j]}</p>)}{p.caption&&<p>{p.caption[j]}</p>}</>:<p>{id==="ruanruan"?l("纪念伙伴 · 天使形态，飞行跟随。","記念の仲間・天使の姿で飛んで同行。"):id==="rourou"?l("家庭伙伴 · 步行跟随与休息。","家族の仲間・歩いて同行、休息。"):l("数字伙伴 · 共用智能建议。","デジタルの仲間・共通のタスク提案。")}</p>}
   <small>{l("回到房间可更换同行伙伴。","自室で同行の仲間を変更できます。")}</small>
  </details>})}
 </section>
}
