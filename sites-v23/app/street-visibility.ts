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
