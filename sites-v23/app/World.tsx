import SiteImage from "next/image"
import {useEffect,useState} from "react"
import type {L} from "./language"
import {MEMORY_OUTFIT,memoryStyle} from "./outfit-nine"
export {MEMORY_OUTFIT,MEMORY_ATLAS} from "./outfit-nine"
let ctx:AudioContext|undefined
export function wake(){try{ctx??=new AudioContext();if(ctx.state==="suspended")void ctx.resume()}catch{}}
export function effect(id:string,volume:number){
 if(!volume||!ctx||ctx.state!=="running"||document.hidden)return
 const a=ctx
 const sound=(delay:number,len:number,hz:number,to:number,gain:number,q=1)=>{
 const start=a.currentTime+delay,b=a.createBuffer(1,Math.ceil(a.sampleRate*len),a.sampleRate),v=b.getChannelData(0)
 for(let i=0;i<v.length;i++)v[i]=(Math.random()*2-1)*(id==="engine"?.55+.45*Math.sin(i/a.sampleRate*155):1)
 const src=a.createBufferSource(),f=a.createBiquadFilter(),amp=a.createGain()
 src.buffer=b;f.type="bandpass";f.Q.value=q;f.frequency.setValueAtTime(hz,start);f.frequency.exponentialRampToValueAtTime(to,start+len)
 amp.gain.setValueAtTime(0,start);amp.gain.linearRampToValueAtTime(gain*volume/100,start+len*.21);amp.gain.setValueAtTime(gain*volume/100,start+len*.68);amp.gain.linearRampToValueAtTime(0,start+len)
 src.connect(f).connect(amp).connect(a.destination);src.start(start)}
 if(id==="cat")sound(0,.42,1020,490,.78,18)
 else if(id==="engine"){sound(0,.09,3700,1200,.18);sound(.1,.4,370,110,.7);sound(.35,1.8,100,265,.92);sound(2.1,.4,220,75,.5)}
 else if(id==="stop")sound(0,.58,180,60,.9)
 else sound(0,3.5,id==="rain"?4400:320,id==="rain"?3000:580,.14)
}
export function outfit(v:number,m:number){return v===8?m<3||m===12?5:m<6?6:m<10?7:1:v}
// Every outfit cell is square. Keep the atlas cell ratio independent of its scene.
export const RIDING_OUTFIT=4
export const artUrl=(name:string)=>"/"+name+".webp?v=21"
export const artBackground=(name:string)=>"url("+artUrl(name)+")"
export function dress(i:number,file="closet",tick=0){
 if(i===MEMORY_OUTFIT)return memoryStyle(file==="stride"?"stride":file==="crouch"?"crouch":"closet",tick)
 const base={aspectRatio:"1 / 1",backgroundRepeat:"no-repeat"}
 if(i===0||i===RIDING_OUTFIT)return {...base,backgroundImage:artBackground(i===RIDING_OUTFIT?"rider":"tunic-flap"),backgroundSize:"300% 100%",backgroundPosition:(file==="stride"?50:file==="crouch"?100:0)+"% 0%"}
 return {...base,backgroundImage:artBackground(file),backgroundSize:"400% 200%",backgroundPosition:i%4*100/3+"% "+Math.floor(i/4)*100+"%"}
}
export function Wardrobe({l,choice,set}:{l:L,choice:number,set:(i:number)=>void}){
 return <details className="panel"><summary>{l("衣柜","衣装")} <em>{l("人民服 绿色Gucci 昭和学生服 正装 骑行装 冬季装 休闲装 花衬衫 自动 死去的回忆","人民服 緑のGucci 学ラン スーツ ライダー 冬服 パーカー アロハ 自動 失われた記憶").split(" ")[choice]}</em></summary>
 <div className="ward">{l("人民服 Gucci绿 昭和 正装 骑行 冬季 休闲 花衬衫","人民服 Gucci緑 学ラン スーツ バイク 冬服 パーカー アロハ").split(" ").map((s,i)=><button key={i} aria-pressed={choice===i} onClick={()=>set(i)}><span style={dress(i)}/>{s}</button>)}<button type="button" aria-pressed={choice===MEMORY_OUTFIT} onClick={()=>set(MEMORY_OUTFIT)}><span style={dress(MEMORY_OUTFIT)}/>{l("死去的回忆","失われた記憶")}</button></div>
 <button className="line" onClick={()=>set(8)}>{l("随季节自动换装","季節に合わせる")}<em>{choice===8?"ON":"OFF"}</em></button></details>
}
export function Kitty({index}:{index:number}){return <span aria-hidden className="kitten" style={{backgroundPosition:index%3*50+"% "+Math.floor(index/3)*100+"%"}}/>}
export function Opening(){
 const [on,S]=useState(true)
 useEffect(()=>{const t=setTimeout(()=>S(false),1980);return()=>clearTimeout(t)},[])
 return on?<button className="opening" aria-label="猛物語 · Takeru Monogatari · 跳过 / スキップ" onClick={()=>S(false)}>
 <span className="titleArt" aria-hidden><SiteImage unoptimized width={1200} height={400} loading="eager" src="/takeru-title.webp" alt=""/><SiteImage unoptimized width={1200} height={400} loading="eager" src="/takeru-title.webp" alt=""/><i/></span>
 <span className="signature">Takeru Monogatari<b role="img" aria-label="来栖"/></span>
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
