"use client"
import {useState,useEffect} from "react"
import {parseWeather,WEATHER_REFRESH_MS,type WeatherReading} from "./weather-logic"
export function useSky(on:boolean,now:number){
 const [reading,C]=useState<WeatherReading|null>(null)
 useEffect(()=>{
  if(!on)return
  let active=true,controller:AbortController|null=null
  let timer:ReturnType<typeof setTimeout>|undefined
  function refresh(){
   clearTimeout(timer);controller?.abort()
   if(document.hidden)return
   if(!navigator.onLine){queueMicrotask(()=>{if(active)C(null)});return}
   const request=new AbortController();controller=request
   const timeout=setTimeout(()=>request.abort(),5500)
   fetch("/sky",{signal:request.signal}).then(async r=>r.ok?parseWeather(await r.json(),Date.now()):null).then(value=>{
    if(active&&controller===request)C(value)
   }).catch(()=>{if(active&&controller===request)C(null)}).finally(()=>{
    clearTimeout(timeout)
    if(active&&controller===request&&!document.hidden)timer=setTimeout(refresh,WEATHER_REFRESH_MS)
   })
  }
  function disconnected(){clearTimeout(timer);controller?.abort();controller=null;C(null)}
  refresh();document.addEventListener("visibilitychange",refresh);window.addEventListener("online",refresh);window.addEventListener("offline",disconnected)
  return()=>{active=false;clearTimeout(timer);controller?.abort();document.removeEventListener("visibilitychange",refresh);window.removeEventListener("online",refresh);window.removeEventListener("offline",disconnected)}
 },[on])
 return on&&reading?parseWeather(reading,now)?.code??null:null
}
