import SiteImage from "next/image"
import {useEffect,useState,useSyncExternalStore} from "react"
import type {L} from "./language"
import {MEMORY_OUTFIT,memoryStyle} from "./outfit-nine"
import {SEASONAL_OUTFIT,normalizeWardrobeChoice,resolveOutfit} from "./wardrobe-logic"
export {MEMORY_OUTFIT,MEMORY_ART} from "./outfit-nine"
let ctx:AudioContext|undefined
let resumePromise:Promise<boolean>|undefined
let engineUntil=0
let motorGeneration=0
let motorSources:AudioBufferSourceNode[]=[]
// Relative balance against BGM: on iPhone the BGM (HTMLAudio) level is
// hardware-only, so the WebAudio channels are capped instead of adding
// an ineffective BGM slider. Defaults stay 0 (opt-in); these ceilings
// only lower the top end (engine/stop peak gain .92/.9 -> .46/.45,
// cat .78 -> .546, wind/rain .14 -> .098).
export const AMBIENT_VOLUME_MAX=70
export const MOTOR_VOLUME_MAX=50
// One shared resume attempt: concurrent wake/tap/effect calls after an
// iOS interruption await the same promise instead of resuming repeatedly.
export function wake():Promise<boolean>{
 try{
  ctx??=new AudioContext()
  if(ctx.state==="running")return Promise.resolve(true)
  resumePromise??=ctx.resume().then(()=>ctx?.state==="running").catch(()=>false).finally(()=>{resumePromise=undefined})
  return resumePromise
 }catch{return Promise.resolve(false)}
}
export function tap(volume=55,decay=240){
 if(!volume||document.hidden)return
 const ready=wake(),a=ctx,deadline=performance.now()+1500
 if(!a)return
 const play=()=>{
  if(document.hidden||performance.now()>deadline)return
  try{const b=a.createBuffer(1,1200,44100),v=b.getChannelData(0);for(let i=0;i<v.length;i++)v[i]=(Math.random()-.5)*.0025*volume*Math.exp(-i/decay);const s=a.createBufferSource();s.buffer=b;s.connect(a.destination);s.start()}catch{}
 }
 if(a.state==="running")play()
 else void ready.then(ok=>{if(ok)play()}).catch(()=>{})
}
export function effect(id:string,volume:number){
 const level=Math.min(volume,id==="engine"||id==="stop"?MOTOR_VOLUME_MAX:AMBIENT_VOLUME_MAX)
 // Stop cancels synchronously, before any resume: if the context is
 // suspended and resume lands late (or never), the scheduled engine
 // tail must already be cancelled, not kept alive by the deadline
 // check below. The optional stop tail still plays afterwards.
 if(id==="stop"){
  motorGeneration++
  for(const src of motorSources)try{src.stop()}catch{}
  motorSources=[];engineUntil=0
  if(!level||document.hidden)return
 }else if(!level||document.hidden)return
 // Engine/stop supersede any still-pending motor sound: a stop tapped
 // while resume() is in flight must not let the queued engine start
 // afterwards, and a late resume must not replay a stale trigger.
 const motor=id==="engine"||id==="stop"
 const generation=id==="engine"?++motorGeneration:motorGeneration
 const deadline=performance.now()+1500
 void wake().then(ok=>{
  if(!ok||!ctx||document.hidden||performance.now()>deadline)return
  if(motor&&generation!==motorGeneration)return
  const a=ctx
  if(id==="engine"&&a.currentTime<engineUntil)return
  if(motor){
   for(const src of motorSources)try{src.stop()}catch{}
   motorSources=[]
   engineUntil=id==="engine"?a.currentTime+2.5:0
  }
  const sound=(delay:number,len:number,hz:number,to:number,gain:number,q=1)=>{
  const start=a.currentTime+delay,b=a.createBuffer(1,Math.ceil(a.sampleRate*len),a.sampleRate),v=b.getChannelData(0)
  for(let i=0;i<v.length;i++)v[i]=(Math.random()*2-1)*(id==="engine"?.55+.45*Math.sin(i/a.sampleRate*155):1)
  const src=a.createBufferSource(),f=a.createBiquadFilter(),amp=a.createGain()
  src.buffer=b;f.type="bandpass";f.Q.value=q;f.frequency.setValueAtTime(hz,start);f.frequency.exponentialRampToValueAtTime(to,start+len)
  amp.gain.setValueAtTime(0,start);amp.gain.linearRampToValueAtTime(gain*level/100,start+len*.21);amp.gain.setValueAtTime(gain*level/100,start+len*.68);amp.gain.linearRampToValueAtTime(0,start+len)
  src.connect(f).connect(amp).connect(a.destination);src.start(start)
  if(motor){motorSources.push(src);src.onended=()=>{motorSources=motorSources.filter(x=>x!==src)}}}
  if(id==="cat")sound(0,.42,1020,490,.78,18)
  else if(id==="engine"){sound(0,.09,3700,1200,.18);sound(.1,.4,370,110,.7);sound(.35,1.8,100,265,.92);sound(2.1,.4,220,75,.5)}
  else if(id==="stop")sound(0,.58,180,60,.9)
  else sound(0,3.5,id==="rain"?4400:320,id==="rain"?3000:580,.14)
 }).catch(()=>{})
}
export function outfit(v:number,m:number){return resolveOutfit(v,m)}
// Every outfit cell is square. Keep the atlas cell ratio independent of its scene.
export const RIDING_OUTFIT=4
import {artUrl} from "./art-version"
export {artUrl} from "./art-version"
export const artBackground=(name:string)=>"url("+artUrl(name)+")"
export function dress(i:number,file="closet"){
 if(i===MEMORY_OUTFIT)return memoryStyle(file==="stride"?"stride":file==="crouch"?"crouch":"closet")
 const base={aspectRatio:"1 / 1",backgroundRepeat:"no-repeat"}
 if(i===0||i===RIDING_OUTFIT)return {...base,backgroundImage:artBackground(i===RIDING_OUTFIT?"rider":"tunic-flap"),backgroundSize:"300% 100%",backgroundPosition:(file==="stride"?50:file==="crouch"?100:0)+"% 0%"}
 return {...base,backgroundImage:artBackground(file),backgroundSize:"400% 200%",backgroundPosition:i%4*100/3+"% "+Math.floor(i/4)*100+"%"}
}
export function Wardrobe({l,choice,set}:{l:L,choice:number,set:(i:number)=>void}){
 const selected=normalizeWardrobeChoice(choice)
 return <details className="panel"><summary>{l("衣柜","衣装")} <em>{l("人民服 绿色Gucci 昭和学生服 正装 骑行装 冬季装 休闲装 花衬衫 自动 死去的回忆","人民服 緑のGucci 学ラン スーツ ライダー 冬服 パーカー アロハ 自動 失われた記憶").split(" ")[selected]}</em></summary>
 <div className="ward">{l("人民服 Gucci绿 昭和 正装 骑行 冬季 休闲 花衬衫","人民服 Gucci緑 学ラン スーツ バイク 冬服 パーカー アロハ").split(" ").map((s,i)=><button type="button" key={i} aria-pressed={selected===i} onClick={()=>set(i)}><span aria-hidden="true" style={dress(i)}/>{s}</button>)}<button type="button" aria-pressed={selected===MEMORY_OUTFIT} onClick={()=>set(MEMORY_OUTFIT)}><span aria-hidden="true" style={dress(MEMORY_OUTFIT)}/>{l("死去的回忆","失われた記憶")}</button></div>
 <button type="button" className="line" aria-pressed={selected===SEASONAL_OUTFIT} onClick={()=>set(SEASONAL_OUTFIT)}>{l("随季节自动换装","季節に合わせる")}<em>{selected===SEASONAL_OUTFIT?"ON":"OFF"}</em></button></details>
}
export function Kitty({index}:{index:number}){return <span aria-hidden className="kitten" style={{backgroundPosition:index%3*50+"% "+Math.floor(index/3)*100+"%"}}/>}
const subscribeReduced=(cb:()=>void)=>{const q=matchMedia("(prefers-reduced-motion: reduce)");q.addEventListener("change",cb);return()=>q.removeEventListener("change",cb)}
export function Opening(){
 const reduced=useSyncExternalStore(subscribeReduced,()=>matchMedia("(prefers-reduced-motion: reduce)").matches,()=>false)
 const [on,S]=useState(true)
 useEffect(()=>{if(reduced)return;const t=setTimeout(()=>S(false),1980);return()=>clearTimeout(t)},[reduced])
 return on&&!reduced?<button className="opening" aria-label="猛物語 · Takeru Monogatari · 跳过 / スキップ" onClick={()=>S(false)}>
 <span className="titleArt" aria-hidden><SiteImage unoptimized width={1200} height={400} loading="eager" src="/takeru-title.webp" alt=""/><i/></span>
 <span className="signature">Takeru Monogatari<b aria-hidden="true"/></span>
 </button>:null
}
export function Ambience({motion,rain,volume}:{motion:boolean,rain:boolean,volume:number}){
 useEffect(()=>{
  if(!motion||!volume)return
  let timer=0
  function schedule(){
   clearTimeout(timer)
   if(document.hidden)return
   timer=window.setTimeout(()=>{
    if(!document.hidden)effect(rain?"rain":"wind",volume)
    schedule()
   },15500+Math.random()*20000)
  }
  schedule()
  document.addEventListener("visibilitychange",schedule)
  return()=>{clearTimeout(timer);document.removeEventListener("visibilitychange",schedule)}
 },[motion,rain,volume])
 return null
}
