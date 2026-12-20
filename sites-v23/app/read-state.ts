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
 for(const e of rows){
  if(typeof e?.task?.id!=="string"||!/^[a-z0-9-]{1,50}$/.test(e.task.id)||typeof e.stamp!=="string"||Number.isNaN(Date.parse(e.stamp)))throw Error("event")
  if(e.award!==undefined&&!awards.includes(e.award))throw Error("award")
  if(e.snap!=null&&!Array.isArray(e.snap))throw Error("snapshot")
 }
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
