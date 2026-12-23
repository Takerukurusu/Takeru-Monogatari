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
