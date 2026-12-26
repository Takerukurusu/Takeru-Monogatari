"use client"
import {useEffect,useRef} from "react"
import {seasons} from "./narita-art"

export function SeasonStrip(){
 const strip=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{const c=strip.current?.getContext("2d");if(c)seasons(c)},[])
 return <canvas ref={strip} width={1080} height={320} aria-hidden="true"
  style={{width:"100%",height:"auto",display:"block",imageRendering:"pixelated"}}/>
}
