import {ART_WIDTH,ART_HEIGHT} from "./scene-climate"
import type {WalkPoint} from "./walk-kernel"
// Only the two previously approved open paved locations; no airport, station or temple.
const zones:Record<string,[number,number,number,number]>={residential:[.25,.77,.80,.90],convenience:[.16,.70,.88,.93]}
export function driveAllowed(id:string){return Object.hasOwn(zones,id)}
export function parkPoint(id:string):WalkPoint|null{return driveAllowed(id)?{x:.72*ART_WIDTH,y:.86*ART_HEIGHT}:null}
export function driveValid(id:string,p:WalkPoint){const z=zones[id];return !!z&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=z[0]*ART_WIDTH&&p.x<=z[2]*ART_WIDTH&&p.y>=z[1]*ART_HEIGHT&&p.y<=z[3]*ART_HEIGHT}
export function driveRoute(id:string,from:WalkPoint,to:WalkPoint,ground:(p:WalkPoint)=>boolean):WalkPoint[]|null{
 if(!driveValid(id,from)||!driveValid(id,to))return null
 const n=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/4))
 for(let i=0;i<=n;i++){const t=i/n;if(!ground({x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t}))return null}
 return [{...to}]
}
