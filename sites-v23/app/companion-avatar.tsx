"use client"
import type {CSSProperties} from "react"
import {MotuanStatus,MotuanSleep} from "./motuan"
import {AngelVisual} from "./angel-visual"
import {CatVisual} from "./cat-visual"
import {DigitalMotuan} from "./digital-motuan"
import type {MotuanState} from "./motuan-logic"
import type {CatAction} from "./cat-atlas"
import {companionLabel,type CompanionId} from "./companion-logic"
export function CompanionAvatar({id,state="idle",motion,ja,className="",label,scene,action,style,direction}:{scene?:"outside";action?:CatAction;label?:string;id:CompanionId;state?:MotuanState;motion:boolean;ja:boolean;className?:string;style?:CSSProperties;direction?:"left"|"right"}){
 if(id==="motuan")return <DigitalMotuan enabled={motion&&state==="idle"&&action!=="walk"&&action!=="interact"&&action!=="rest"} className={"digitalAvatar "+className}>{action==="rest"&&state==="idle"?<MotuanSleep motion={motion} ja={ja}/>:<MotuanStatus state={state} motion={motion} ja={ja} runDirection={action==="walk"?direction??"right":undefined} wave={action==="interact"}/>}</DigitalMotuan>
 const outside=scene==="outside"
 const pose=action??(state==="celebrate"?"interact":state==="review"?"review":outside?id==="ruanruan"?"walk":"idle":"idle")
 const size={width:44,height:48,opacity:1,pointerEvents:"none" as const,...style}
 if(id==="ruanruan")return <AngelVisual alt={label||companionLabel(id,ja)} motion={motion} side={outside} action={pose} className={`companionAvatar ${className}`} style={size} direction={direction}/>
 return <CatVisual id="rourou" action={pose} motion={motion} className={`companionAvatar ${className}`} alt={label||companionLabel(id,ja)} style={size} direction={direction}/>
}
