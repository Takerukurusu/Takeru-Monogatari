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
// Every background URL Sprites can render for the given state: parked
// scooter (both sides), boarding atlas, hero for the worn outfit
// (idle takeru + action atlas for suit 7, dress() atlases otherwise,
// independent art for the ninth outfit) and the pet/stroke atlas.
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
 if(legacy)urls.push(art("pet"))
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
// first. Only dispose() (unmount) stops scheduling.
export type ArtRetryCoordinator={
 ensure:(urls:string[])=>void
 dispose:()=>void
 committed:(url:string)=>number
}
export function createArtRetryCoordinator({decode,schedule,onCommit}:{
 decode:(url:string)=>Promise<void>
 schedule:(fn:()=>void,ms:number)=>void
 onCommit:(url:string,attempt:number)=>void
}):ArtRetryCoordinator{
 const state=new Map<string,{committed:number,pending:number,failed:number}>()
 let disposed=false
 const entry=(url:string)=>{
  let e=state.get(url)
  if(!e){e={committed:0,pending:-1,failed:-1};state.set(url,e)}
  return e
 }
 const attempt=(url:string,n:number)=>{
  const e=entry(url)
  if(disposed||e.pending>=0||e.committed>=n&&n>0)return
  e.pending=n
  decode(retryUrl(url,n)).then(()=>{
   e.pending=-1
   if(disposed)return
   if(n>e.committed){e.committed=n;onCommit(url,n)}
  },()=>{
   e.pending=-1;e.failed=n
   if(disposed||n>=MAX_ART_RETRY)return
   schedule(()=>attempt(url,n+1),600*(n+1))
  })
 }
 return{
  ensure(urls){for(const url of urls){const e=entry(url);if(e.pending<0&&e.failed<0)attempt(url,0)}},
  dispose(){disposed=true},
  committed(url){return state.get(url)?.committed??0},
 }
}
