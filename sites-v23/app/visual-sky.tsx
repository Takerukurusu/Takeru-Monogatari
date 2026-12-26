import {useEffect,useRef} from "react"
import "./street-particles.css"

export function useSceneMotion(motion:boolean){
 const sky=useRef<HTMLDivElement>(null)
 useEffect(()=>{
   const layer=sky.current
   if(!motion || !layer) return
   const sync=()=>layer.toggleAttribute("data-sky-paused",document.hidden)
   sync()
   document.addEventListener("visibilitychange",sync)
   return ()=>{
     document.removeEventListener("visibilitychange",sync)
     layer.removeAttribute("data-sky-paused")
   }
 },[motion])
 return sky
}

export function SkyLight({phase,season,fx,motion,showDisc=true}:{phase:number,season:number,fx:number,motion:boolean,showDisc?:boolean}){
 const evening=phase>=4
 const winter=season===3
 const clear=fx!==2&&fx!==4&&fx!==6
 const fireflies=season===2&&evening&&fx===0
 return <div aria-hidden="true" className={"vSky vPhase"+phase+(motion?" vAlive":"")}>
   {clear&&showDisc&&<div className={evening?"vMoon":"vSun"}/>}
   {winter&&evening&&clear&&<span className="vAurora"/>}
   {(fx===2||fx===6)&&<span className="vMist"/>}
   {motion&&(fireflies||fx===4||evening&&clear)&&Array.from({length:fx===4?26:14},(_,i)=>
     <span className={fx===4?"vSnow":fireflies?"vFirefly":"vStar"} key={i}
       style={{left:(17*i+11)%99+"%",top:fx===4?"-4%":(fireflies?28:3)+(i*47%28)+"%",
         animationDelay:-(i*1.17)+"s",animationDuration:(fx===4?6+i%7:2+i%4)+"s"}}/>)}
 </div>
}
