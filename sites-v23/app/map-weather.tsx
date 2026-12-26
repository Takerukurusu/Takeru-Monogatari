"use client"
import {useEffect,useRef} from "react"

export function MapWeather({snow}:{snow:boolean}){
 const ref=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const host=ref.current
  if(!host)return
  const reduced=matchMedia("(prefers-reduced-motion: reduce)")
  let controller:AbortController|undefined
  function sync(){
   controller?.abort()
   if(!host)return
   host.replaceChildren()
   if(reduced.matches||!("WebGL2RenderingContext" in window))return
   controller=new AbortController()
   const signal=controller.signal
   const canvas=document.createElement("canvas")
   canvas.style.cssText="display:block;width:100%;height:100%;image-rendering:pixelated"
   host.appendChild(canvas)
   import("./map-precipitation").then(m=>m.precipitate(canvas,snow,signal)).catch(()=>canvas.remove())
  }
  sync()
  reduced.addEventListener("change",sync)
  return ()=>{controller?.abort();reduced.removeEventListener("change",sync);host.replaceChildren()}
 },[snow])
 return <div ref={ref} aria-hidden="true" style={{position:"absolute",inset:0,pointerEvents:"none"}}/>
}
