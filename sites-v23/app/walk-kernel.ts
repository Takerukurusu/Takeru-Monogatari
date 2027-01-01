// Actual walk-only 12 routes use the approved Tiled/NavMesh geometry v2.
// Source: b482a058013363a6a8737b15a048341b8448e752, validated pilot ebb222db.
import * as NavMeshModule from "navmesh"
const nav=typeof NavMeshModule.buildPolysFromGridMap==="function"?NavMeshModule:NavMeshModule.default as unknown as typeof NavMeshModule
const {NavMesh,buildPolysFromGridMap}=nav
import {ART_WIDTH,ART_HEIGHT} from "./scene-climate"
export type WalkPoint={x:number;y:number}
export type WalkFacing="left"|"right"|"front"|"rear"
type Geometry={id:string;spawn:readonly number[];farY:number;nearY:number;weather:string;regions:readonly (readonly (readonly number[])[])[]}
export const WALK_GEOMETRY:readonly Geometry[]=[{"id":"terminal1-arrivals","spawn":[0.5,0.78],"farY":0.66,"nearY":0.96,"weather":"indoor","regions":[[[0.22,0.66],[0.62,0.64],[0.72,0.68],[0.91,0.73],[0.94,0.96],[0.06,0.96],[0.15,0.8]]]},{"id":"naritasan-main-hall","spawn":[0.5,0.82],"farY":0.68,"nearY":0.96,"weather":"outdoor","regions":[[[0.12,0.68],[0.84,0.68],[0.94,0.72],[0.94,0.96],[0.06,0.96],[0.06,0.73]]]},{"id":"keisei-narita-platform","spawn":[0.67,0.79],"farY":0.66,"nearY":0.96,"weather":"covered","regions":[[[0.51,0.65],[0.66,0.66],[0.72,0.71],[0.91,0.77],[0.94,0.96],[0.23,0.96],[0.32,0.84],[0.42,0.74]]]},{"id":"narita-city-hall","spawn":[0.49,0.8],"farY":0.69,"nearY":0.96,"weather":"outdoor","regions":[[[0.2,0.69],[0.49,0.67],[0.52,0.7],[0.8,0.72],[0.94,0.76],[0.94,0.96],[0.06,0.96],[0.06,0.78]]]},{"id":"soyora-narita-newtown","spawn":[0.53,0.84],"farY":0.73,"nearY":0.96,"weather":"outdoor","regions":[[[0.29,0.72],[0.66,0.72],[0.75,0.75],[0.93,0.8],[0.94,0.96],[0.06,0.96],[0.11,0.8]]]},{"id":"kozunomori-station-plaza","spawn":[0.48,0.82],"farY":0.71,"nearY":0.96,"weather":"outdoor","regions":[[[0.14,0.71],[0.51,0.69],[0.54,0.73],[0.9,0.74],[0.94,0.79],[0.94,0.96],[0.06,0.96],[0.06,0.79]]]},{"id":"naritasan-park","spawn":[0.51,0.84],"farY":0.54,"nearY":0.96,"weather":"outdoor","regions":[[[0.69,0.64],[0.91,0.64],[0.9,0.69],[0.95,0.76],[0.95,0.96],[0.05,0.96],[0.05,0.81],[0.24,0.74],[0.46,0.69]],[[0.7,0.65],[0.88,0.65],[0.8,0.54],[0.73,0.54]]]},{"id":"higashi-narita-entrance","spawn":[0.5,0.84],"farY":0.72,"nearY":0.96,"weather":"covered","regions":[[[0.19,0.73],[0.78,0.73],[0.92,0.79],[0.94,0.96],[0.06,0.96],[0.06,0.78]]]},{"id":"higashi-narita-concourse","spawn":[0.51,0.82],"farY":0.65,"nearY":0.96,"weather":"indoor","regions":[[[0.29,0.65],[0.72,0.65],[0.82,0.7],[0.94,0.75],[0.94,0.96],[0.06,0.96],[0.13,0.73]]]},{"id":"higashi-narita-platform","spawn":[0.65,0.83],"farY":0.6,"nearY":0.96,"weather":"indoor","regions":[[[0.49,0.6],[0.58,0.6],[0.66,0.68],[0.79,0.73],[0.94,0.77],[0.94,0.96],[0.25,0.96],[0.33,0.83],[0.41,0.71]]]},{"id":"higashi-narita-link-corridor","spawn":[0.52,0.85],"farY":0.58,"nearY":0.96,"weather":"indoor","regions":[[[0.46,0.58],[0.53,0.58],[0.6,0.62],[0.72,0.67],[0.89,0.74],[0.94,0.95],[0.07,0.95],[0.1,0.75],[0.28,0.66],[0.4,0.62]]]},{"id":"narita-airport-t1-observation","spawn":[0.56,0.83],"farY":0.69,"nearY":0.96,"weather":"outdoor","regions":[[[0.24,0.685],[0.94,0.692],[0.95,0.956],[0.06,0.956],[0.07,0.79],[0.21,0.748]]]}]
// Original five approved geometry, preserving scene IDs.
export const LEGACY_WALK_GEOMETRY:readonly Geometry[]=[{"id":"residential","spawn":[0.5,0.78],"farY":0.625,"nearY":0.965,"weather":"outdoor","regions":[[[0.08,0.66],[0.2,0.625],[0.52,0.625],[0.91,0.66],[0.95,0.965],[0.045,0.965]]]},{"id":"airport","spawn":[0.5,0.79],"farY":0.648,"nearY":0.965,"weather":"outdoor","regions":[[[0.055,0.648],[0.945,0.648],[0.96,0.965],[0.04,0.965]]]},{"id":"station","spawn":[0.5,0.79],"farY":0.603,"nearY":0.965,"weather":"outdoor","regions":[[[0.065,0.665],[0.28,0.64],[0.39,0.603],[0.6,0.603],[0.72,0.64],[0.935,0.665],[0.955,0.965],[0.045,0.965]]]},{"id":"convenience","spawn":[0.5,0.78],"farY":0.592,"nearY":0.965,"weather":"outdoor","regions":[[[0.06,0.604],[0.35,0.592],[0.9,0.604],[0.95,0.965],[0.045,0.965]]]},{"id":"omotesando","spawn":[0.5,0.8],"farY":0.615,"nearY":0.965,"weather":"outdoor","regions":[[[0.425,0.615],[0.575,0.615],[0.68,0.655],[0.79,0.72],[0.94,0.965],[0.06,0.965],[0.21,0.72],[0.32,0.655]]]}]
const CELL=12,MARGIN=5
const distance=(a:WalkPoint,b:WalkPoint)=>Math.hypot(a.x-b.x,a.y-b.y)
function insidePoly(x:number,y:number,p:readonly (readonly number[])[]){let b=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [xi,yi]=p[i],[xj,yj]=p[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)b=!b}return b}
export function insideWalk(g:Geometry,p:WalkPoint){return g.regions.some(poly=>insidePoly(p.x/ART_WIDTH,p.y/ART_HEIGHT,poly))}
function safeCell(g:Geometry,x:number,y:number){return[-MARGIN,CELL/2,CELL+MARGIN].every(dx=>[-MARGIN,CELL/2,CELL+MARGIN].every(dy=>insideWalk(g,{x:x+dx,y:y+dy})))}
export function makeWalkKernel(id:string){
 const g=[...WALK_GEOMETRY,...LEGACY_WALK_GEOMETRY].find(x=>x.id===id);if(!g)return null
 const grid=Array.from({length:Math.ceil(ART_HEIGHT/CELL)},(_,y)=>Array.from({length:Math.ceil(ART_WIDTH/CELL)},(_,x)=>safeCell(g,x*CELL,y*CELL)?1:0))
 const mesh=new NavMesh(buildPolysFromGridMap(grid,CELL,CELL,v=>v===1))
 // The mesh is the union of these conservative walkable cells; constant-time membership avoids scanning every mesh polygon per animation frame.
 const valid=(p:WalkPoint)=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&insideWalk(g,p)&&grid[Math.floor(p.y/CELL)]?.[Math.floor(p.x/CELL)]===1
 const segmentSafe=(a:WalkPoint,b:WalkPoint)=>{const n=Math.max(1,Math.ceil(distance(a,b)/4));for(let i=0;i<=n;i++){const t=i/n;if(!valid({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}))return false}return true}
 const path=(from:WalkPoint,to:WalkPoint):WalkPoint[]|null=>{
  if(!valid(from)||!valid(to))return null
  const found=mesh.findPath(from,to);if(!found?.length)return null
  const points=found.filter(p=>distance(p,from)>.1).map(p=>({x:p.x,y:p.y}))
  let last=from;for(const point of points){if(!segmentSafe(last,point))return null;last=point}return points
 }
 const spawn={x:g.spawn[0]*ART_WIDTH,y:g.spawn[1]*ART_HEIGHT}
 if(!valid(spawn)){mesh.destroy();return null}
 const catSpawn=([[-48,24],[48,24],[-36,0],[36,0],[0,48],[0,-48]]).map(([x,y])=>({x:spawn.x+x,y:spawn.y+y})).find(p=>valid(p)&&path(spawn,p)!==null)??{...spawn}
 const scale=(p:WalkPoint)=>.72+.4*Math.max(0,Math.min(1,(p.y/ART_HEIGHT-g.farY)/(g.nearY-g.farY)))
 return {spawn,catSpawn,scale,valid,path,segmentSafe,dispose:()=>mesh.destroy(),geometry:g}
}
export function walkFacing(old:WalkFacing,dx:number,dy:number):WalkFacing{const ax=Math.abs(dx),ay=Math.abs(dy);if(ax+ay<.02)return old;const horizontal=old==="left"||old==="right";if(ax>ay*1.12||horizontal&&ax>=ay*.86)return dx<0?"left":"right";if(ay>ax*1.12||!horizontal)return dy<0?"rear":"front";return old}
export function advanceWalk(from:WalkPoint,remaining:readonly WalkPoint[],facing:WalkFacing,dt:number,valid:(p:WalkPoint)=>boolean){
 let p={...from},route=[...remaining],budget=Math.min(Math.max(0,dt),80)*.36,rejected=false
 while(budget>.001&&route.length){const t=route[0],dx=t.x-p.x,dy=t.y-p.y,len=Math.hypot(dx,dy);if(len<.1){route.shift();continue}const q=Math.min(1,budget/len),next={x:p.x+dx*q,y:p.y+dy*q};if(!valid(next)){route=[];rejected=true;break}facing=walkFacing(facing,dx,dy);p=next;budget-=len*q;if(q===1)route.shift();else break}
 return {point:p,remaining:route,facing,rejected}
}
export function companionLag(trail:readonly WalkPoint[],current:WalkPoint,valid:(p:WalkPoint)=>boolean,lag=72){
 if(trail.length<2)return current
 for(let i=trail.length-1;i>0;i--){const a=trail[i],b=trail[i-1],len=distance(a,b);if(lag<=len&&len>0){const t=lag/len,p={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};return valid(p)?p:current}lag-=len}
 return valid(trail[0])?trail[0]:current
}
export function advanceCompanion(from:WalkPoint,target:WalkPoint,facing:WalkFacing,dt:number,valid:(p:WalkPoint)=>boolean,speed=.44){
 const dx=target.x-from.x,dy=target.y-from.y,len=Math.hypot(dx,dy)
 if(!Number.isFinite(len)||len<.1||!valid(target))return{point:{...from},facing,moving:false,arrived:len<.1}
 const budget=Math.min(Math.max(0,dt),80)*Math.max(0,speed)
 if(budget<=0)return{point:{...from},facing,moving:false,arrived:false}
 if(len<=budget)return{point:{...target},facing:walkFacing(facing,dx,dy),moving:false,arrived:true}
 const q=budget/len,next={x:from.x+dx*q,y:from.y+dy*q}
 if(valid(next))return{point:next,facing:walkFacing(facing,dx,dy),moving:true,arrived:false}
 // Straight step would leave walkable ground (corner cut): slide along one
 // axis if that stays valid, otherwise hold position instead of crossing.
 for(const cand of[{x:next.x,y:from.y},{x:from.x,y:next.y}])if(valid(cand)&&(cand.x!==from.x||cand.y!==from.y))return{point:cand,facing:walkFacing(facing,cand.x-from.x,cand.y-from.y),moving:true,arrived:false}
 return{point:{...from},facing,moving:false,arrived:false}
}
