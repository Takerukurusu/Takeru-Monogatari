// Existing saved values are stable: 0..7 are the original outfits, 8 is automatic.
export const MEMORY_OUTFIT=9
export const MEMORY_ATLAS="/outfit9/outfit9-v5-sheet.webp?v=1"
export type MemoryPose="closet"|"stride"|"crouch"
// The approved 4x2 atlas contains front/back/side stills and two left-facing
// side stride frames. The existing street mirrors the actor on the return leg.
// No crouch frame exists: use the front still rather than crop a different outfit.
export function memoryFrame(pose:MemoryPose="closet",tick=0){
 const walking=pose==="stride"
 const column=walking?2+(Math.abs(Math.floor(Number.isFinite(tick)?tick:0))%2):0
 return {column,row:walking?1:0,flip:walking}
}
export function memoryStyle(pose:MemoryPose="closet",tick=0){
 const {column,row,flip}=memoryFrame(pose,tick)
 return {aspectRatio:"1 / 1",backgroundRepeat:"no-repeat",backgroundImage:"url("+MEMORY_ATLAS+")",backgroundSize:"400% 200%",backgroundPosition:column*100/3+"% "+row*100+"%",...(flip?{transform:"scaleX(-1)"}:{})}
}
