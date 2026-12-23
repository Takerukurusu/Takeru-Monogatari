"use client"
import {useSyncExternalStore} from "react"
import {changeCompanion,DEFAULT_COMPANION,parseCompanion,type CompanionCommand,type CompanionState} from "./companion-logic"
const KEY="mou-companion-v1"
let current:CompanionState=DEFAULT_COMPANION
let loaded=false
const listeners=new Set<()=>void>()
function snapshot(){
 if(typeof window!=="undefined"&&!loaded){
  loaded=true
  try{const value=window.sessionStorage.getItem(KEY);if(value)current=parseCompanion(JSON.parse(value))}catch{}
 }
 return current
}
function subscribe(listener:()=>void){listeners.add(listener);return()=>{listeners.delete(listener)}}
export function dispatchCompanion(command:CompanionCommand){
 const prior=snapshot(),next=changeCompanion(prior,command)
 if(next===prior)return
 current=next
 // Only optional UI selection in this tab, never a task or save slot.
 try{window.sessionStorage.setItem(KEY,JSON.stringify(next))}catch{}
 for(const listener of listeners)listener()
}
const noSubscribe=()=>()=>{}
const defaultSnapshot=()=>DEFAULT_COMPANION
export function useCompanion(enabled=true){
 return useSyncExternalStore(enabled?subscribe:noSubscribe,enabled?snapshot:defaultSnapshot,defaultSnapshot)
}
