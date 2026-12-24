export type ArtBox={x:number;y:number;w:number;h:number}
export type RoomArtwork={
 day:string;night:string;tabby:string;tabbyNap:string;tabbyCurled:string;angel:string;memorial:string;aspect:number
 tabbyBox:ArtBox;napBox:ArtBox;angelBox:ArtBox;memorialBox:ArtBox;visitorBox:ArtBox;calendarBox:ArtBox
}
// Reviewed, local derivative art only. No original photos or external URL inputs.
const localAsset=(s:unknown):s is string=>typeof s==="string"&&(/^\/home\/[a-z0-9-]+\.webp$/.test(s)||/^\/companion\/rourou-(sit|sleep|curl)-v5\.webp$/.test(s))
const inBounds=(b:ArtBox)=>!!b&&[b.x,b.y,b.w,b.h].every(Number.isFinite)&&b.x>=0&&b.y>=0&&b.w>0&&b.h>0&&b.x+b.w<=1&&b.y+b.h<=1
export function validRoomArtwork(a:RoomArtwork|undefined):a is RoomArtwork{
 return !!a&&[a.day,a.night,a.tabby,a.tabbyNap,a.tabbyCurled,a.angel,a.memorial].every(localAsset)&&Number.isFinite(a.aspect)&&a.aspect>=.55&&a.aspect<=1.7&&[a.tabbyBox,a.napBox,a.angelBox,a.memorialBox,a.visitorBox,a.calendarBox].every(inBounds)
}
export function roomMood(hour:number){
 const h=Number.isFinite(hour)?Math.floor(hour):18
 return h<6||h>=18?"night":h>=12&&h<14?"nap":"day"
}
export function roomCalendar(today:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(today))return null
 const d=new Date(today+"T00:00:00Z")
 if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==today)return null
 return {year:today.slice(0,4),month:today.slice(5,7),day:today.slice(8,10)}
}

// Decorative, bounded positions on the open foreground tatami. Stagger players;
// no saved state, collisions with game systems, or reward path.
export const playSteps=[{x:.055,y:.77},{x:.235,y:.74},{x:.31,y:.86},{x:.08,y:.89}] as const
export function playBox(step:number,cat:number,size:Pick<ArtBox,"w"|"h">={w:.17,h:.10}):ArtBox{
 const index=((Math.floor(step)+cat)%playSteps.length+playSteps.length)%playSteps.length
 const {x,y}=playSteps[index],{w,h}=size
 return {x:Math.min(x,1-w),y:Math.min(y,1-h),w,h}
}
export function canPlay(angel:boolean,visitor:boolean){return angel&&visitor}
