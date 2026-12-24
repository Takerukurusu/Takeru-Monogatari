// Stable save choice: 0..7 existing costumes, 8 auto, 9 memory costume.
// v13 uses the same three right-facing poses and outer-stage mirror as the original.
export const MEMORY_OUTFIT=9
export type MemoryPose="closet"|"stride"|"crouch"
export const MEMORY_ART:Record<MemoryPose,string>={
 closet:"/outfit9/outfit9-v13-closet.webp?v=1",
 stride:"/outfit9/outfit9-v13-stride.webp?v=1",
 crouch:"/outfit9/outfit9-v13-crouch.webp?v=1"
}
export function memoryFrame(pose:MemoryPose="closet"){return {src:MEMORY_ART[pose],flip:false}}
export function memoryStyle(pose:MemoryPose="closet"){
 return {aspectRatio:"1 / 1",backgroundRepeat:"no-repeat",backgroundImage:"url("+memoryFrame(pose).src+")",backgroundSize:"100% 100%",backgroundPosition:"0% 0%"}
}
