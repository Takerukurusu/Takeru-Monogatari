"use client"
import SiteImage from "next/image"
import {COMPANIONS,companionLabel,outdoorCompanion,type CompanionState} from "./companion-logic"
import {CompanionAvatar} from "./companion-avatar"
import {displayCompanionProfile,type CompanionProfile} from "./companion-profiles"
export function CompanionGallery({state,profiles,ja}:{state:CompanionState;profiles?:CompanionProfile[];ja:boolean}){
 const l=(cn:string,jp:string)=>ja?jp:cn
 const j=ja?1:0
 const outside=outdoorCompanion(state)
 return <section data-companion-gallery="true">
  <h3>{l("三猫伙伴图鉴","3匹の仲間図鑑")}</h3>
  <small>{l("一次只能有一位同行伙伴。三猫共用任务建议功能，只有墨团可以说人话；切换不影响任务与存档。","同行できるのは1匹だけ。タスク提案は共通ですが、言葉を話すのは墨団だけです。切替は任務・セーブに影響しません。")}</small>
  {COMPANIONS.map(id=>{const p=profiles?.find(v=>v.id===id),copy=p?displayCompanionProfile(p,ja):undefined;return <details className="panel" key={id} data-companion-profile={id}><summary><CompanionAvatar id={id} motion={false} ja={ja}/><span className="grow">{p?.name[j]||companionLabel(id,ja)}<small>{outside===id?l("正在同行","同行中"):l("在家","自宅")}</small></span></summary>
   <SiteImage unoptimized width={id==="ruanruan"?592:591} height={887} loading="lazy" src={`/companion-portraits/${id}-relation-portrait-v1.webp`} alt={p?.name[j]||companionLabel(id,ja)} style={{width:"100%",maxWidth:260,height:"auto",margin:"10px auto",border:"1px solid #806337",borderRadius:10}}/>
   {p&&copy?<><h4>{p.identity[j]}</h4><p>{p.intro[j]}</p><small>{p.traits[j]}</small>{copy.milestones.map((m,i)=><p key={i}>{m}</p>)}{copy.caption&&<p>{copy.caption}</p>}</>:<p>{id==="ruanruan"?l("纪念伙伴 · 天使形态，飞行跟随。","記念の仲間・天使の姿で飛んで同行。"):id==="rourou"?l("家庭伙伴 · 步行跟随与休息。","家族の仲間・歩いて同行、休息。"):l("数字伙伴 · 共用智能建议。","デジタルの仲間・共通のタスク提案。")}</p>}
   {id==="ruanruan"&&<details data-memorial-detail="true"><summary>{l("纪念角","記念コーナー")}</summary><SiteImage unoptimized width={1061} height={676} loading="lazy" src="/home/memorial-corner.webp" alt={l("纪念角","記念コーナー")} style={{maxWidth:"100%",height:"auto",border:"1px solid #806337",borderRadius:8}}/></details>}
   <small>{l("回到房间可更换同行伙伴。","自室で同行の仲間を変更できます。")}</small>
  </details>})}
 </section>
}
