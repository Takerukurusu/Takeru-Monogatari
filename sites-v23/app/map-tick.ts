import {Howl,Howler} from "howler"

// A short mechanical detent, synthesized locally. No music or remote source.
function detent(){
 const bytes=new Uint8Array(44+480),v=new DataView(bytes.buffer)
 for(const [offset,label] of [[0,"RIFF"],[8,"WAVEfmt "],[36,"data"]] as const)
  bytes.set(new TextEncoder().encode(label),offset)
 for(const [offset,value] of [[4,516],[16,16],[24,16000],[28,16000],[40,480]])v.setUint32(offset,value,true)
 for(const [offset,value] of [[20,1],[22,1],[32,1],[34,8]])v.setUint16(offset,value,true)
 for(let i=0;i<480;i++)bytes[44+i]=128+Math.round(78*Math.exp(-i/55)*Math.sin(i*i*1.7))
 return "data:audio/wav;base64,"+btoa(String.fromCharCode(...bytes))
}
export function makeTick(){
 let failed=false
 const fail=()=>{failed=true}
 const clip=new Howl({src:[detent()],format:["wav"],volume:0,onloaderror:fail,onplayerror:fail})
 // Never enqueue an operation sound behind an interrupted context.
 // Return false so the page can take its normal user-gesture fallback.
 const stop=()=>clip.stop()
 document.addEventListener("visibilitychange",stop)
 return {
  play(volume:number){
   if(failed||volume<=0||clip.state()!=="loaded"||document.hidden||!Number.isFinite(volume))return false
   if(!Howler.usingWebAudio||Howler.ctx?.state!=="running")return false
   try{
    clip.stop()
    clip.volume(Math.max(0,Math.min(volume,100))*.002)
    return typeof clip.play()==="number"
   }catch{return false}
  },
  dispose(){document.removeEventListener("visibilitychange",stop);clip.unload()}
 }
}
