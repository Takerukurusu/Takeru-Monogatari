// Ground-level portals connect only authored adjacent areas. Train travel is separate.
import {ART_WIDTH,ART_HEIGHT} from "./scene-climate"
import {sceneChoice,titleForChoice,type LocationId} from "./scene-routing"
type Endpoint={id:LocationId;at:readonly [number,number]}
type Edge=readonly [Endpoint,Endpoint]
const edge=(a:LocationId,ax:number,ay:number,b:LocationId,bx:number,by:number):Edge=>[{id:a,at:[ax,ay]},{id:b,at:[bx,by]}]
export const WALK_EDGES:readonly Edge[]=[
 edge("station",.76,.72,"omotesando",.26,.89),
 edge("omotesando",.50,.67,"naritasan-main-hall",.24,.88),
 edge("naritasan-main-hall",.76,.77,"naritasan-park",.75,.74),
 edge("higashi-narita-entrance",.50,.77,"higashi-narita-concourse",.24,.88),
 edge("higashi-narita-concourse",.49,.70,"higashi-narita-platform",.64,.87),
 edge("higashi-narita-concourse",.76,.81,"higashi-narita-link-corridor",.50,.89),
 edge("terminal1-arrivals",.70,.73,"narita-airport-t1-observation",.25,.88),
]
export function walkPortals(id:string){
 return WALK_EDGES.flatMap(([a,b])=>a.id===id?[{target:b.id,point:{x:a.at[0]*ART_WIDTH,y:a.at[1]*ART_HEIGHT}}]:b.id===id?[{target:a.id,point:{x:b.at[0]*ART_WIDTH,y:b.at[1]*ART_HEIGHT}}]:[])
}
export function portalTitle(id:LocationId,ja:boolean){
 const choice=sceneChoice(id),title=titleForChoice(choice,typeof choice==="number"?choice:0)
 return ja?title.nameJa:title.nameZh
}
export const WALK_CYCLE_MS=520
// Never invent new head/body pixels: include the approved standing/passing pose between two stride frames.
export function strideFrame(walk:readonly number[],idle:readonly number[],elapsed:number){
 const frames=walk.length===2&&idle.length?[walk[0],idle[0],walk[1],idle[0]]:walk.length?walk:[0]
 return frames[Math.floor(((elapsed%WALK_CYCLE_MS+WALK_CYCLE_MS)%WALK_CYCLE_MS)/WALK_CYCLE_MS*frames.length)]!
}
