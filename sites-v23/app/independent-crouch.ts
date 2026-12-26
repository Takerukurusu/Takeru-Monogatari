// Eight source-preserving, companion-free crouches. Coordinates come from
// the visible hand and opaque shoe baseline in each approved source cell.
import type {CompanionId} from "./companion-logic"
const gaps=[5.64,6.53,6.53,6.53,5.19,6.32,6.09,6.32]
const hand=[61.32,65.35,65.35,65.21,61.11,65.14,65.78,66.05]
export function independentCrouchUrl(outfit:number){
 return Number.isInteger(outfit)&&outfit>=0&&outfit<8?"/outfit-pass/outfit"+outfit+"-pet-crouch.webp?v=1":null
}
export function independentCrouchStyle(outfit:number){
 const src=independentCrouchUrl(outfit)
 return src?{aspectRatio:"1 / 1",backgroundImage:"url("+src+")",backgroundRepeat:"no-repeat",backgroundSize:"100% 100%",backgroundPosition:"0% 0%","--ground-gap":gaps[outfit]+"%"}:null
}
export function independentContactX(outfit:number){return hand[outfit]===undefined?null:hand[outfit]+"%"}
export function canIndependentCrouch({outfit,companion,pose,ride,loading,roam,motion,ready}:{outfit:number,companion:CompanionId|null,pose:number,ride:number,loading:boolean,roam:boolean,motion:boolean,ready:boolean}){
 return !!independentCrouchUrl(outfit)&&companion!==null&&companion!=="motuan"&&pose===5&&ride===0&&!loading&&!roam&&motion&&ready
}
