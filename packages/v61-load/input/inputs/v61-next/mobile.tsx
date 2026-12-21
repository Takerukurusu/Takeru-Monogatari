"use client"
import { useEffect, useState } from "react"
import type { Localize } from "./next-core"

export function Mobile({l,show}:{l:Localize,show:boolean}) {
  const [deep,setDeep]=useState(false)
  useEffect(()=>{
    const viewport=window.visualViewport
    const root=document.documentElement
    let frame=0
    function update() {
      cancelAnimationFrame(frame)
      frame=requestAnimationFrame(()=>{
        setDeep(window.scrollY>window.innerHeight)
        if (!viewport || viewport.scale!==1) {
          root.style.removeProperty("--v61-height")
          root.style.removeProperty("--v61-inset")
          return
        }
        root.style.setProperty("--v61-height",viewport.height+"px")
        root.style.setProperty("--v61-inset",Math.max(0,window.innerHeight-viewport.offsetTop-viewport.height)+"px")
        const field=document.activeElement
        if (field instanceof HTMLElement && field.matches("dialog input,dialog textarea,dialog select,.searchBox input")) {
          const r=field.getBoundingClientRect()
          if (r.bottom>viewport.offsetTop+viewport.height-24 || r.top<viewport.offsetTop+54)
            field.scrollIntoView({block:"center",behavior:"instant"})
        }
      })
    }
    function scroll(){setDeep(window.scrollY>window.innerHeight)}
    update()
    window.addEventListener("scroll",scroll,{passive:true})
    viewport?.addEventListener("resize",update)
    viewport?.addEventListener("scroll",update)
    document.addEventListener("focusin",update)
    return ()=>{
      cancelAnimationFrame(frame)
      window.removeEventListener("scroll",scroll)
      viewport?.removeEventListener("resize",update)
      viewport?.removeEventListener("scroll",update)
      document.removeEventListener("focusin",update)
      root.style.removeProperty("--v61-height")
      root.style.removeProperty("--v61-inset")
    }
  },[])
  return show && deep ? <button type="button" className="v61Top" aria-label={l("回到顶部","先頭に戻る")}
    onClick={()=>window.scrollTo({top:0,behavior:"instant"})}>↑</button> : null
}
