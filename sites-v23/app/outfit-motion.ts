// Measured opaque shoe baselines in the existing right-facing sprite cells.
// These are presentation-only values; outfit IDs and riding choices stay stable.
export type OutfitPose="closet"|"stride"|"pass"|"crouch"
// Riding uniform retains the helmet-worn atlas; floral has its own eight-frame action atlas.
const passingOutfits=new Set([0,1,2,3,5,6])
export function regularPassingUrl(outfit:number){return passingOutfits.has(outfit)?"/outfit-pass/outfit"+outfit+"-pass.webp?v=1":null}
export function regularPassingStyle(outfit:number){const src=regularPassingUrl(outfit);return src?{aspectRatio:"1 / 1",backgroundRepeat:"no-repeat",backgroundImage:"url("+src+")",backgroundSize:"100% 100%",backgroundPosition:"0% 0%"}:null}
export function regularOutfitPose(walking:boolean,petting:boolean,tick:number,outfit=-1):OutfitPose{
 if(petting)return "crouch"
 const phase=Number.isFinite(tick)?((Math.trunc(tick)%4)+4)%4:0
 return !walking?"closet":phase===0||phase===2?"stride":regularPassingUrl(outfit)?"pass":"closet"
}
const closet=[2.48,2.48,2.48,2.48,2.48,2.26,2.26,2.26]
const stride=[2.48,3.83,3.83,3.83,3.39,3.61,3.61,3.61]
const passing=[1.58,1.81,1.81,1.81,0,1.81,1.81,0]
const crouch=[5.64,6.53,5.18,6.31,4.97,6.09,6.09,6.09]
export function regularFootGap(outfit:number,pose:OutfitPose){
 const values=pose==="stride"?stride:pose==="pass"?passing:pose==="crouch"?crouch:closet
 return (values[outfit]??0)+"%"
}
