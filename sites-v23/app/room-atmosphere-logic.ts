// Presentation only. Reuse the existing scene effect, never fetch new weather.
import {roomMood} from "./room-art-logic"
const clamp=(n:number)=>Math.max(0,Math.min(1,n))
export function roomAtmosphere(hour:number,weather:number){
 const h=Number.isFinite(hour)?Math.max(0,Math.min(23.99,hour)):18
 const night=roomMood(h)==="night"
 const rain=weather===2,cloudy=weather===6
 const haze=rain?.48:cloudy?.62:1
 // Existing lighting positions are preserved; opacity eases instead of
 // jumping from a cold window to no light and then a warm window.
 const cool=night?0:.28*clamp((10-h)/4)*haze
 const warm=night?0:.33*clamp((h-14)/4)*haze
 const tint=rain?(night?.20:.32):cloudy?(night?.10:.18):0
 return {cool,warm,tint,rain,condition:rain?"rain":cloudy?"cloud":"neutral"} as const
}
