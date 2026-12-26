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

// The wall calendar's numbers use actual bitmap-like glyphs rather than a
// device-dependent monospace font. The SVG remains aligned with the paper.
const pixelDigits=[
 "111101101101111","010110010010111","111001111100111",
 "111001111001111","101101111001001","111100111001111",
 "111100111101111","111001010010010","111101111101111","111101111001111"
] as const
export function calendarPixelDigits(value:string,center:number,top:number,unit:number){
 if(!/^\d{1,2}$/.test(value)||!Number.isFinite(center)||!Number.isFinite(top)||!Number.isFinite(unit)||unit<=0)return ""
 const width=(value.length*4-1)*unit
 const x=center-width/2
 return [...value].flatMap((digit,i)=>[...pixelDigits[Number(digit)]].flatMap((bit,j)=>{
  if(bit!=="1")return []
  const left=x+(i*4+j%3)*unit,y=top+Math.floor(j/3)*unit
  return [`M${left} ${y}h${unit}v${unit}h-${unit}z`]
 })).join("")
}

// Four staggered foot anchors in the open foreground tatami, not bounding
// box corners. The angel's feet are higher to preserve actual flight.
export const playSteps=[{x:.15,y:.79},{x:.37,y:.81},{x:.43,y:.93},{x:.16,y:.96}] as const
export function playBeat(step:number){
 const n=Number.isFinite(step)?Math.max(0,Math.floor(step)):0
 return n%5===4?"paw":"chase"
}
export function playRouteStep(step:number){
 const n=Number.isFinite(step)?Math.max(0,Math.floor(step)):0
 return Math.floor(n/5)*4+Math.min(n%5,3)
}
function playIndex(step:number,cat:number){return ((playRouteStep(step)+cat)%playSteps.length+playSteps.length)%playSteps.length}
export function playFacing(step:number,cat:number):"left"|"right"{
 const at=playIndex(step,cat),prev=(at+playSteps.length-1)%playSteps.length
 return playSteps[at].x<playSteps[prev].x?"left":"right"
}
export function playBox(step:number,cat:number,size:Pick<ArtBox,"w"|"h">={w:.17,h:.10}):ArtBox{
 const {x,y}=playSteps[playIndex(step,cat)],{w,h}=size
 return {x:Math.max(0,Math.min(x-w/2,1-w)),y:Math.max(0,Math.min(y-h-(cat===1?.04:0),1-h)),w,h}
}

// Play uses visible companions only. Never fabricate a companion away from home.
// The paw beat rotates who initiates, while the other cats hold their positions.
export function roomPlayCount(tabby:boolean,angel:boolean,visitor:boolean){
 return Number(tabby)+Number(angel)+Number(visitor)
}
export function roomPlayAction(step:number,cat:number,active:readonly number[]):"walk"|"idle"|"interact"{
 if(!active.includes(cat))return "idle"
 if(playBeat(step)==="chase")return "walk"
 const n=Number.isFinite(step)?Math.max(0,Math.floor(step)):0
 return active[Math.floor(n/5)%active.length]===cat?"interact":"idle"
}
