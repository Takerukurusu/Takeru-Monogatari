"use client"
import {MotuanStatus} from "./motuan"
import {DigitalMotuan} from "./digital-motuan"
import type {MotuanState} from "./motuan-logic"
import {companionLabel,type CompanionId} from "./companion-logic"
import {reviewedRoomArtwork} from "./room-art-config"
/* eslint-disable @next/next/no-img-element -- static derivative local sprites */
export function CompanionAvatar({id,state="idle",motion,ja,className="",label}:{label?:string;id:CompanionId;state?:MotuanState;motion:boolean;ja:boolean;className?:string}){
 if(id==="motuan")return <DigitalMotuan enabled={motion&&state==="idle"} className={"digitalAvatar "+className}><MotuanStatus state={state} motion={motion} ja={ja}/></DigitalMotuan>
 const source=id==="ruanruan"?reviewedRoomArtwork.angel:reviewedRoomArtwork.tabby
 return <img className={`companionAvatar ${className}`} data-companion={id} src={source} alt={label||companionLabel(id,ja)} draggable={false} style={{display:"block",width:44,height:48,objectFit:"contain",opacity:id==="ruanruan"?.85:1,pointerEvents:"none"}}/>
}
