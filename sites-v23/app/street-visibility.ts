// Street sprite visibility helpers (pure, unit-tested in tools/).
// CSS backgrounds fail silently, so every URL the street actually renders
// gets its own decode check and bounded cache-busting retry. Retries are
// per-resource: one broken asset never forces healthy assets to re-request,
// and a stale failure from a previous outfit/scene cannot bump a new one.
export const MAX_ART_RETRY=3
export function retryUrl(url:string,attempt:number){
 return attempt>0?url+(url.includes("?")?"&":"?")+"retry="+attempt:url
}
// Advance only the resource that failed, only from the attempt that failed.
export function nextRetries(retries:Record<string,number>,url:string,attempt:number){
 if(attempt>=MAX_ART_RETRY||(retries[url]??0)!==attempt)return retries
 return {...retries,[url]:attempt+1}
}
const art=(name:string)=>"/"+name+".webp?v=21"
// CSS-only art that globals.css renders through var(--*-art,url(...))
// fallbacks. The fallback URL in CSS must stay byte-identical to these
// constants so containers without a coordinator (room, status avatar)
// keep the exact original cache key, while coordinated containers
// (street, workshop, scene) inject retryUrl(url,committed) instead.
export const MOTUAN_ART="/motuan.webp?v=23"
export const CATS_ART=art("cats")
export const WORKSHOP_ART=art("workshop")
// Home scenery by time phase (Scene p0-p5 in widgets.tsx, mirrored by
// the .home .art .land rules in globals.css). No ?v= on purpose: these
// are the exact URLs the CSS fallbacks have always used.
const SCENERY_ART=["/dusk.webp","/dawn.webp","/day.webp","/sunset.webp","/dusk.webp","/midnight.webp"]
export function sceneryArtUrl(place:number){
 return SCENERY_ART[place]??SCENERY_ART[0]
}
// Every background URL Sprites can render for the given state: parked
// scooter (both sides), boarding atlas, hero for the worn outfit
// (idle takeru + action atlas for suit 7, dress() atlases otherwise,
// independent art for the ninth outfit), the pet/stroke atlas, the
// legacy Motuan atlas + cats atlas (CSS var art, legacy only: alternate
// companions must never load or show baked-in Motuan art) and the
// workshop backdrop the depart decode waits on. Home scenery is owned
// by the Scene container instead (sceneryArtUrl), not duplicated here.
export function streetArtUrls({suit,wear,space,legacy,memoryOutfit,memoryArt}:{
 suit:number,wear:number,space:number,legacy:boolean,
 memoryOutfit:number,memoryArt:Record<string,string>
}):string[]{
 const urls=[art(space%2?"left":"park")]
 if(legacy)urls.push(art(space%2?"board-l":"board"))
 else urls.push(art("rider"))
 const hero=(i:number)=>{
  if(i===memoryOutfit)return Object.values(memoryArt)
  if(i===7)return [art("takeru"),art("action")]
  if(i===0)return [art("tunic-flap")]
  if(i===4)return [art("rider")]
  return [art("closet"),art("stride"),art("crouch")]
 }
 urls.push(...hero(wear))
 if(suit!==wear)urls.push(...hero(suit))
 if(legacy)urls.push(art("pet"),MOTUAN_ART,CATS_ART)
 urls.push(WORKSHOP_ART)
 return [...new Set(urls)]
}
// Extract the URL from a dress()/hero style so the retry suffix can be
// bound to the exact rendered resource; idle suit 7 falls back to takeru.
export function styleArtUrl(style:{backgroundImage?:string}|undefined){
 const m=style?.backgroundImage?.match(/^url\((.+)\)$/)
 return m?m[1]:art("takeru")
}
// Per-resource retry coordinator with injected decode/clock (unit-tested).
// A retry URL is committed to rendering only after it actually decodes, so
// the last usable frame stays on screen while retries are in flight.
// Pending decodes are never cancelled by outfit/scene changes: a slow
// failure still schedules its own retry even if another resource failed
// first. Each decode has a timeout (late callbacks ignored by generation),
// and resetFailed() (network back / foreground return) opens one more
// bounded round only after a round is truly exhausted, so duplicate
// foreground/online events cannot restart a round already in flight and
// a stale backoff timer can never outlive the round that scheduled it;
// succeeded ones never reload. Only dispose() stops scheduling.
export type ArtRetryCoordinator={
 ensure:(urls:string[])=>void
 resetFailed:(urls:string[])=>void
 dispose:()=>void
 committed:(url:string)=>number
 everSucceeded:(url:string)=>boolean
}
export const ART_DECODE_TIMEOUT=4000
export function createArtRetryCoordinator({decode,schedule,onCommit,onExhausted,onReady}:{
 decode:(url:string)=>Promise<void>
 schedule:(fn:()=>void,ms:number)=>void
 onCommit:(url:string,attempt:number)=>void
 onExhausted?:(url:string)=>void
 onReady?:(url:string,attempt:number)=>void
}):ArtRetryCoordinator{
 type Entry={committed:number,pending:number,nextAttempt:number,roundFails:number,everOk:boolean,gen:number,round:number}
 const state=new Map<string,Entry>()
 let disposed=false
 const entry=(url:string)=>{
  let e=state.get(url)
  if(!e){e={committed:0,pending:-1,nextAttempt:0,roundFails:0,everOk:false,gen:0,round:0};state.set(url,e)}
  return e
 }
 const fail=(url:string)=>{
  const e=entry(url);e.pending=-1
  if(disposed||e.everOk)return
  e.roundFails++
  if(e.roundFails>MAX_ART_RETRY){onExhausted?.(url);return}
  const round=e.round
  schedule(()=>{if(e.round===round&&!e.everOk)attempt(url)},600*e.roundFails)
 }
 const attempt=(url:string)=>{
  const e=entry(url)
  if(disposed||e.pending>=0||e.everOk)return
  // Allocate a new URL only when a real decode starts, including after exhaustion.
  const n=e.nextAttempt++
  e.pending=n;const gen=++e.gen;let settled=false
  schedule(()=>{if(!settled&&e.gen===gen){settled=true;e.gen++;fail(url)}},ART_DECODE_TIMEOUT)
  decode(retryUrl(url,n)).then(()=>{
   if(settled||e.gen!==gen)return
   settled=true;e.pending=-1;e.everOk=true;e.roundFails=0;e.round++
   if(disposed)return
   if(n>e.committed){e.committed=n;onCommit(url,n)}
   onReady?.(url,n)
  },()=>{
   if(settled||e.gen!==gen)return
   settled=true;fail(url)
  })
 }
 return{
  ensure(urls){for(const url of urls){const e=entry(url);if(e.pending<0&&!e.everOk&&e.roundFails===0)attempt(url)}},
  resetFailed(urls){
   for(const url of urls){
    const e=entry(url)
    // Only a truly exhausted round may be reopened; a round still
    // backing off keeps its own timer (duplicate online/foreground
    // events must not restart it or spawn a parallel retry chain).
    if(e.pending>=0||e.everOk||e.roundFails<=MAX_ART_RETRY)continue
    e.round++;e.roundFails=0;attempt(url)
   }
  },
  dispose(){disposed=true},
  committed(url){return state.get(url)?.committed??0},
  everSucceeded(url){return state.get(url)?.everOk??false},
 }
}
