import {blank,type Task,type Baseline} from "./data"
import {parseProfileDefaults} from "./profile-defaults"
import {parseProfilePresentation} from "./profile-presentation"

// The same versioned contract gates all server storage and browser mounting.
// It contains structural IDs, never private values or provider credentials.
export type BaselinePayload=Baseline&{version:1,date:string}
function taskShape(t:unknown):t is Task{
 if(!t||typeof t!=="object"||!("id" in t)||typeof t.id!=="string"||!t.id)return false
 const record=t as Record<string,unknown>
 return Object.entries(blank).every(([k,v])=>typeof record[k]===typeof v&&(typeof record[k]!=="number"||Number.isFinite(record[k])))&&(record.prerequisiteId===undefined||typeof record.prerequisiteId==="string")
}
// Required structural profile records used by the HUD and its views. These
// are identifiers only, not default/private values. Dynamic quests stay optional.
const requiredAnchors={"r1-0":1,"r1-1":1,"r1-3":1,"r2-0":2,"r2-8":2,"r2-10":2,"r2-11":2,"r3-4":3,"r6-0":6,"r6-1":6}
const jaKeys=["jTitle","jNext","jNote"]
function jaTranslationsShape(value:unknown,ids:Set<string>):boolean{
 if(value===undefined)return true
 if(!value||typeof value!=="object"||Array.isArray(value))return false
 return Object.entries(value).every(([id,row])=>ids.has(id)&&!!row&&typeof row==="object"&&!Array.isArray(row)&&Object.entries(row).every(([k,v])=>jaKeys.includes(k)&&typeof v==="string"))
}
export function parseBaseline(value:unknown):BaselinePayload|null{
 if(!value||typeof value!=="object")return null
 const {version,date,xp,tasks,jaTranslations,profileDefaults,profilePresentation}=value as BaselinePayload
 if(version!==1||typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isSafeInteger(xp)||xp<0||!Array.isArray(tasks)||!tasks.length||!tasks.every(taskShape)||new Set(tasks.map(t=>t.id)).size!==tasks.length)return null
 if(!jaTranslationsShape(jaTranslations,new Set(tasks.map(t=>t.id))))return null
 const sections=new Map(tasks.map(t=>[t.id,t.section]))
 if(Object.entries(requiredAnchors).some(([id,section])=>sections.get(id)!==section))return null
 const day=new Date(date+"T00:00:00Z")
 if(!Number.isFinite(day.getTime())||day.toISOString().slice(0,10)!==date)return null
 const profile=profileDefaults===undefined?undefined:parseProfileDefaults(profileDefaults)
 if(profileDefaults!==undefined&&!profile)return null
 const presentation=profilePresentation===undefined?undefined:parseProfilePresentation(profilePresentation)
 if(profilePresentation!==undefined&&!presentation)return null
 if(presentation&&(!tasks.some(t=>t.id===presentation.titleOverride.id)||!tasks.some(t=>t.id===presentation.jpSpecial.id)))return null
 return {version:1,date,xp,tasks,...(jaTranslations===undefined?{}:{jaTranslations}),...(profile?{profileDefaults:profile}:{}),...(presentation?{profilePresentation:presentation}:{})}
}
