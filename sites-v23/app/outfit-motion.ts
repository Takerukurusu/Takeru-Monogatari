// Measured opaque shoe baselines in the existing right-facing sprite cells.
// These are presentation-only values; outfit IDs and riding choices stay stable.
export type OutfitPose="closet"|"stride"|"pass"|"crouch"
// Riding uniform uses its reviewed matching helmet-worn pair only after both decode; floral keeps its own eight-frame atlas.
const passingOutfits=new Set([0,1,2,3,5,6])
export const HELMET_WALK_PAIR={stride:"/outfit-pass/outfit4-stride-helmet.webp?v=1",pass:"/outfit-pass/outfit4-pass-helmet.webp?v=1"} as const
export function regularPassingUrl(outfit:number){return outfit===4?HELMET_WALK_PAIR.pass:passingOutfits.has(outfit)?"/outfit-pass/outfit"+outfit+"-pass.webp?v=1":null}
export function helmetWalkingStyle(pose:OutfitPose,pairReady:boolean){const src=pairReady&&(pose==="stride"||pose==="pass")?HELMET_WALK_PAIR[pose]:null;return src?{aspectRatio:"1 / 1",backgroundRepeat:"no-repeat",backgroundImage:"url("+src+")",backgroundSize:"100% 100%",backgroundPosition:"0% 0%"}:null}
export function regularPassingStyle(outfit:number){const src=regularPassingUrl(outfit);return src?{aspectRatio:"1 / 1",backgroundRepeat:"no-repeat",backgroundImage:"url("+src+")",backgroundSize:"100% 100%",backgroundPosition:"0% 0%"}:null}
export function regularOutfitPose(walking:boolean,petting:boolean,tick:number,outfit=-1):OutfitPose{
 if(petting)return "crouch"
 const phase=Number.isFinite(tick)?((Math.trunc(tick)%4)+4)%4:0
 return !walking?"closet":phase===0||phase===2?"stride":regularPassingUrl(outfit)?"pass":"closet"
}
const closet=[2.48,2.48,2.48,2.48,2.48,2.26,2.26,2.26]
const stride=[2.48,3.83,3.83,3.83,3.39,3.61,3.61,3.61]
const passing=[1.58,1.81,1.81,1.81,1.58,1.81,1.81,0]
const crouch=[5.64,6.53,5.18,6.31,4.97,6.09,6.09,6.09]
export function regularFootGap(outfit:number,pose:OutfitPose,helmetPairReady=false){
 if(outfit===4&&helmetPairReady&&(pose==="stride"||pose==="pass"))return "1.58%"
 const values=pose==="stride"?stride:pose==="pass"?passing:pose==="crouch"?crouch:closet
 return (values[outfit]??0)+"%"
}
