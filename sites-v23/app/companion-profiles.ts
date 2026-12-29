import {COMPANIONS,isCompanion,type CompanionId} from "./companion-logic"
type Pair=[string,string]
export type CompanionProfile={id:CompanionId;name:Pair;identity:Pair;intro:Pair;traits:Pair;milestones:Pair[];caption?:Pair}
const obj=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==="object"&&!Array.isArray(x)
const pair=(x:unknown):x is Pair=>Array.isArray(x)&&x.length===2&&x.every(v=>typeof v==="string"&&v.length>0&&v.length<=1200)
export function parseCompanionProfiles(value:unknown):CompanionProfile[]|null{
 if(!Array.isArray(value)||value.length!==COMPANIONS.length)return null
 const result:CompanionProfile[]=[]
 const seen=new Set<CompanionId>()
 for(const p of value){
  if(!obj(p)||!isCompanion(p.id)||seen.has(p.id)||!pair(p.name)||!pair(p.identity)||!pair(p.intro)||!pair(p.traits)||!Array.isArray(p.milestones)||p.milestones.length>12||!p.milestones.every(pair)||(p.caption!==undefined&&!pair(p.caption)))return null
  seen.add(p.id);result.push({id:p.id,name:[...p.name],identity:[...p.identity],intro:[...p.intro],traits:[...p.traits],milestones:p.milestones.map(m=>[...m] as Pair),...(p.caption?{caption:[...p.caption] as Pair}:{})})
 }
 return result
}
// Display-only: remove the final timeline row only for the explicitly identified
// Chinese memorial ending. Match both rows by a valid normalized date and use
// the same row selection for both languages; never infer a Japanese translation.
const eventDay=(text:string)=>{
 const m=text.match(/^\s*(\d{4})(?:[.\/-](\d{1,2})[.\/-](\d{1,2})(?!\d)|年(\d{1,2})月(\d{1,2})日|[.\/-](\d{2})(\d{2})(?!\d))/)
 if(!m)return null
 const year=Number(m[1]),month=Number(m[2]??m[4]??m[6]),day=Number(m[3]??m[5]??m[7])
 const leap=year%4===0&&(year%100!==0||year%400===0)
 const days=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31]
 if(month<1||month>12||day<1||day>days[month-1])return null
 return m[1]+"-"+String(month).padStart(2,"0")+"-"+String(day).padStart(2,"0")
}
export function displayCompanionMilestones(p:CompanionProfile):Pair[]{
 const last=p.milestones.at(-1),caption=p.caption
 if(p.id!=="ruanruan"||!last||!caption)return p.milestones
 const day=eventDay(last[0])
 return day&&day===eventDay(caption[0])&&/身份归家[。！!\s]*$/.test(last[0])&&/再次归家[。！!\s]*$/.test(caption[0])?p.milestones.slice(0,-1):p.milestones
}
export function displayCompanionProfile(p:CompanionProfile,ja:boolean){
 const j=ja?1:0
 return {milestones:displayCompanionMilestones(p).map(m=>m[j]),caption:p.caption?.[j]}
}
