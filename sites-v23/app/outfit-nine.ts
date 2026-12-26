// Stable save choice: 0..7 existing costumes, 8 auto, 9 memory costume.
// v13 uses the same three right-facing poses and outer-stage mirror as the original.
export const MEMORY_OUTFIT=9
export type MemoryPose="closet"|"stride"|"crouch"
export const MEMORY_ART:Record<MemoryPose,string>={
 closet:"/outfit9/outfit9-v13-closet.webp?v=2",
 stride:"/outfit9/outfit9-v13-stride.webp?v=2",
 crouch:"/outfit9/outfit9-v13-crouch.webp?v=2"
}
export function memoryFrame(pose:MemoryPose="closet"){return {src:MEMORY_ART[pose],flip:false}}
export function memoryStyle(pose:MemoryPose="closet"){
 return {aspectRatio:"1 / 1",backgroundRepeat:"no-repeat",backgroundImage:"url("+memoryFrame(pose).src+")",backgroundSize:"100% 100%",backgroundPosition:"0% 0%"}
}

// Six reviewed, right-facing walk poses, one 512px cell per frame.
export const MEMORY_WALK="/outfit9/outfit9-walk6.webp?v=3"
export function memoryWalkFrame(tick:number){
 const frame=((Math.trunc(tick)%6)+6)%6
 return {aspectRatio:"1 / 1",backgroundRepeat:"no-repeat",backgroundImage:"url("+MEMORY_WALK+")",backgroundSize:"600% 100%",backgroundPosition:frame*20+"% 0%"}
}

// The composite pair embeds Motuan; only Street's matching-companion branch uses it.
export const MEMORY_PET_PAIR={crouch:"/outfit9/outfit9-pet-crouch.webp?v=2",stroke:"/outfit9/outfit9-pet-stroke.webp?v=2"} as const
export function memoryPetStyle(tick:number,motion:boolean){
 const src=MEMORY_PET_PAIR[motion&&Math.floor(Math.max(0,tick)/3)%2?"stroke":"crouch"]
 return {aspectRatio:"1 / 1",backgroundRepeat:"no-repeat",backgroundImage:"url("+src+")",backgroundSize:"100% 100%",backgroundPosition:"0% 0%"}
}
