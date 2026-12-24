export type MapPoint={x:number;y:number}
export type MapSize={width:number;height:number}
export type MapCamera={scale:number;x:number;y:number}
export const MAP_CAMERA_HOME:MapCamera={scale:1,x:0,y:0}
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n))
export function clampMapCamera(v:MapCamera,size:MapSize):MapCamera{
 const scale=clamp(Number.isFinite(v.scale)?v.scale:1,1,3.5)
 return {scale,x:clamp(Number.isFinite(v.x)?v.x:0,size.width*(1-scale),0),y:clamp(Number.isFinite(v.y)?v.y:0,size.height*(1-scale),0)}
}
export function zoomMapCamera(v:MapCamera,scale:number,from:MapPoint,to:MapPoint,size:MapSize):MapCamera{
 const next=clamp(scale,1,3.5),ratio=next/v.scale
 return clampMapCamera({scale:next,x:to.x-(from.x-v.x)*ratio,y:to.y-(from.y-v.y)*ratio},size)
}
export function panMapCamera(v:MapCamera,delta:MapPoint,size:MapSize):MapCamera{
 return clampMapCamera({...v,x:v.x+delta.x,y:v.y+delta.y},size)
}
export const distance=(a:MapPoint,b:MapPoint)=>Math.hypot(a.x-b.x,a.y-b.y)
export const midpoint=(a:MapPoint,b:MapPoint)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
