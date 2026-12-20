import type {EventRow} from "./data"

export type ReadIssue = "auth"|"timeout"|"service"|"format"|"network"

export function readIssue(status:number, aborted:boolean, invalid:boolean):ReadIssue {
 if(aborted)return "timeout"
 if(status===401||status===403)return "auth"
 if(status>=400)return "service"
 return invalid?"format":"network"
}

export function mergeRead(base:EventRow[],after:number,value:unknown):EventRow[]{
 const delta=value as {after?:unknown,delta?:unknown}
 if(after && (after!==base.length || delta?.after!==after))throw Error("offset")
 const rows=after?delta?.delta:value
 if(!Array.isArray(rows)||(!after&&rows.length<base.length))throw Error("revision")
 // Only incoming rows need checking. An empty delta preserves the memoized replay.
 const awards=[0,10,30,80,200,500,2000]
 function validate(e:EventRow,nested=false){
  if(!e||typeof e!=="object"||Array.isArray(e)||!e.task||typeof e.task!=="object"||Array.isArray(e.task))throw Error("event")
  if(typeof e?.task?.id!=="string"||!/^[a-z0-9-]{1,50}$/.test(e.task.id)||typeof e.stamp!=="string"||Number.isNaN(Date.parse(e.stamp)))throw Error("event")
  if(e.award!==undefined&&!awards.includes(e.award))throw Error("award")
  if(e.snap!==undefined){
   if(nested||!Array.isArray(e.snap))throw Error("snapshot")
   for(const row of e.snap)validate(row,true)
  }
  const t=e.task
  for(const key of ["section","kind","status","action","cat"] as const){
   if(t[key]!==undefined&&(!Number.isInteger(t[key])||t[key]<0||t[key]>({section:16,kind:7,status:3,action:2,cat:7}[key])))throw Error("event")
  }
  for(const key of ["title","note","next","date","due","code","period","jTitle","jNote","jNext"] as const)if(t[key]!==undefined&&typeof t[key]!=="string")throw Error("event")
  for(const key of ["arch","priority","full"] as const)if(t[key]!==undefined&&typeof t[key]!=="boolean")throw Error("event")
  for(const key of ["xp","km","cost","litres"] as const)if(t[key]!==undefined&&(!Number.isFinite(t[key])||t[key]<0))throw Error("event")
 }
 for(const e of rows)validate(e)
 return after?(rows.length?base.concat(rows):base):rows
}

export function isCurrent(token:number,latest:number,locked:boolean,base:EventRow[],current:EventRow[]){
 return token===latest&&!locked&&base===current
}

export type Daily = {day:string,rev:number,state?:"verified"|"unavailable"|"unchecked"}
export function validDays(value:unknown):value is Daily[]{
 return Array.isArray(value)&&value.every(d=>typeof d?.day==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d.day)&&Number.isSafeInteger(d.rev)&&d.rev>=0&&(d.state===undefined||["verified","unavailable","unchecked"].includes(d.state)))
}

export function coverage(current:number,latest:Daily|undefined){
 if(!latest)return "empty"
 return current===latest.rev?"equal":current>latest.rev?"behind":"ahead"
}
