// Two approved derivative art sets, repacked without cutting adjacent figures.
// Each cell is 576x576; alpha bbox has >=12px side/top and 20px bottom margin.
export type ArtCat="rourou"|"ruanruan"
export type CatAction="idle"|"walk"|"ride"|"interact"|"rest"|"review"
export const CAT_ATLAS:Record<ArtCat,string>={
 rourou:"/companion/rourou-brownblack-aligned.webp?v=2",
 ruanruan:"/companion/ruanruan-v2-aligned.webp?v=2"
}
const timelines:Record<ArtCat,Record<CatAction,readonly number[]>>={
 // Zero-based: sitting, blink, paw, tilt, walk A/B, side sit, sleep.
 rourou:{idle:[0,0,0,0,0,0,0,1,0,0,0,0,0,0,8,8],walk:[4,9,5,9],ride:[10],interact:[2,0,3,0],rest:[7],review:[3,0]},
 // Closed wings, raised wings, spread wings, paw, front/side flight, sleep.
 ruanruan:{idle:[0,1,2,1],walk:[4,5,6,5],ride:[4,5],interact:[3,2,1,2],rest:[7],review:[0,1,2,1]}
}
export function catFrame(id:ArtCat,action:CatAction,tick:number,motion:boolean){
 const frames=timelines[id][action]??timelines[id].idle
 const n=motion&&Number.isFinite(tick)?((Math.floor(tick)%frames.length)+frames.length)%frames.length:0
 const frame=frames[n]
 return {frame,col:frame%4,row:Math.floor(frame/4),src:CAT_ATLAS[id],count:frames.length,rows:id==="rourou"?3:2}
}
export function catInterval(id:ArtCat,action:CatAction){
 return action==="walk"||id==="ruanruan"&&action!=="rest"?210:action==="interact"?400:500
}
