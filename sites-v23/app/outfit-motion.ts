// Measured opaque shoe baselines in the existing right-facing sprite cells.
// These are presentation-only values; outfit IDs and riding choices stay stable.
export type OutfitPose="closet"|"stride"|"pass"|"crouch"
// Riding uniform uses its reviewed matching helmet-worn pair only after both decode; floral keeps its own eight-frame atlas.
const passingOutfits=new Set([0,1,2,3,5,6])
export const HELMET_WALK_PAIR={stride:"/outfit-pass/outfit4-stride-helmet.webp?v=3",pass:"/outfit-pass/outfit4-pass-helmet.webp?v=3"} as const
export function regularPassingUrl(outfit:number){return outfit===4?HELMET_WALK_PAIR.pass:passingOutfits.has(outfit)?"/outfit-pass/outfit"+outfit+"-pass.webp?v="+([5,6].includes(outfit)?3:2):null}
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

type Emote="blink"|"yawn"|"rain"|"stroke"
const emoteIds=new Set([0,1,2,3,4,5,6,9])
const emoteGaps:Record<number,readonly number[]>={0:[1.35,1.35,1.35,6.09],1:[2.03,2.03,2.03,6.09],2:[2.03,2.03,2.03,4.74],3:[2.03,2.03,2.03,5.64],4:[2.26,2.26,2.26],5:[2.03,2.03,2.03,6.09],6:[2.03,2.03,2.03,5.87],9:[2.03,2.03,2.03]}
export function outfitEmoteUrl(outfit:number){return emoteIds.has(outfit)?"/outfit-pass/outfit"+outfit+"-emotes.webp?v="+(outfit===1?3:[0,2,3,4,5,6,9].includes(outfit)?2:1):null}
export function idleEmote(pose:number,tick:number,rain:boolean,animate:boolean):Emote|null{
 if(pose!==0||!animate)return null
 return rain?"rain":tick===12?"blink":tick>=24&&tick<29?"yawn":null
}
export function outfitEmoteStyle(outfit:number,action:Emote|null){
 const src=outfitEmoteUrl(outfit),frame=action?["blink","yawn","rain","stroke"].indexOf(action):-1
 const gap=emoteGaps[outfit]?.[frame]
 if(!src||frame<0||gap===undefined)return null
 return {aspectRatio:"1 / 1",backgroundRepeat:"no-repeat",backgroundImage:"url("+src+")",backgroundSize:"400% 100%",backgroundPosition:frame*100/3+"% 0%","--ground-gap":gap+"%","--memory-gap":gap+"%"}
}
