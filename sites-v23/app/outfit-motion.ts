// Measured opaque shoe baselines in the existing right-facing sprite cells.
// These are presentation-only values; outfit IDs and riding choices stay stable.
export type OutfitPose="closet"|"stride"|"crouch"
export function regularOutfitPose(walking:boolean,petting:boolean,tick:number):OutfitPose{
 if(petting)return "crouch"
 const phase=Number.isFinite(tick)?((Math.trunc(tick)%4)+4)%4:0
 return walking&&(phase===0||phase===2)?"stride":"closet"
}
const closet=[2.48,2.48,2.48,2.48,2.48,2.26,2.26,2.26]
const stride=[2.48,3.83,3.83,3.83,3.39,3.61,3.61,3.61]
const crouch=[5.64,6.53,5.18,6.31,4.97,6.09,6.09,6.09]
export function regularFootGap(outfit:number,pose:OutfitPose){
 const values=pose==="stride"?stride:pose==="crouch"?crouch:closet
 return (values[outfit]??0)+"%"
}
