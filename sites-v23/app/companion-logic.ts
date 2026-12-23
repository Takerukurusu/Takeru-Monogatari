export const COMPANIONS=["motuan","rourou","ruanruan"] as const
export type CompanionId=typeof COMPANIONS[number]
export type CompanionState={selected:CompanionId;away:boolean}
export const DEFAULT_COMPANION:CompanionState={selected:"motuan",away:true}
export type CompanionCommand={kind:"take";id:CompanionId}|{kind:"return"}
export function isCompanion(id:unknown):id is CompanionId{return typeof id==="string"&&(COMPANIONS as readonly string[]).includes(id)}
export function parseCompanion(value:unknown):CompanionState{
 if(!value||typeof value!=="object"||Array.isArray(value))return DEFAULT_COMPANION
 const v=value as Record<string,unknown>
 return isCompanion(v.selected)&&typeof v.away==="boolean"?{selected:v.selected,away:v.away}:DEFAULT_COMPANION
}
export function changeCompanion(state:CompanionState,command:CompanionCommand):CompanionState{
 if(command.kind==="return")return state.away?{selected:state.selected,away:false}:state
 if(!isCompanion(command.id))return state
 return state.away&&state.selected===command.id?state:{selected:command.id,away:true}
}
export function outdoorCompanion(state:CompanionState):CompanionId|null{return state.away?state.selected:null}
export function homeCompanions(state:CompanionState):CompanionId[]{const outside=outdoorCompanion(state);return COMPANIONS.filter(id=>id!==outside)}
export function companionLabel(id:CompanionId,ja:boolean){
 const names={motuan:["墨团","墨団"],rourou:["棕虎斑猫","茶トラ猫"],ruanruan:["天使猫","天使の猫"]} as const
 return names[id][ja?1:0]
}
export function companionMotion(id:CompanionId,phase:"idle"|"walk"|"mount"|"ride"){
 // A spirit floats beside the hero, and rises independently into the passenger position.
 return id==="ruanruan"?phase==="mount"?"fly-mount":phase==="ride"?"ride":"float":phase
}
