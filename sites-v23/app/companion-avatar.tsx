"use client"
import {MotuanStatus} from "./motuan"
import {AngelVisual} from "./angel-visual"
import {DigitalMotuan} from "./digital-motuan"
import type {MotuanState} from "./motuan-logic"
import {companionLabel,type CompanionId} from "./companion-logic"
import {reviewedRoomArtwork,companionSideArt} from "./room-art-config"
/* eslint-disable @next/next/no-img-element -- static derivative local sprites */
export function CompanionAvatar({id,state="idle",motion,ja,className="",label,scene}:{scene?:"outside";label?:string;id:CompanionId;state?:MotuanState;motion:boolean;ja:boolean;className?:string}){
 if(id==="motuan")return <DigitalMotuan enabled={motion&&state==="idle"} className={"digitalAvatar "+className}><MotuanStatus state={state} motion={motion} ja={ja}/></DigitalMotuan>
 const outside=scene==="outside"
 const source=id==="ruanruan"?(outside?companionSideArt.angel:reviewedRoomArtwork.angel):(outside?companionSideArt.tabby:reviewedRoomArtwork.tabby)
 if(id==="ruanruan")return <AngelVisual src={source} alt={label||companionLabel(id,ja)} motion={motion} side={outside} className={`companionAvatar ${className}`} style={{display:"block",width:44,height:48,opacity:1,pointerEvents:"none"}}/>
 return <img className={`companionAvatar ${className}`} data-companion={id} src={source} alt={label||companionLabel(id,ja)} draggable={false} style={{display:"block",width:44,height:48,objectFit:"contain",opacity:1,pointerEvents:"none"}}/>
}
