// Presentation-only: map destination is stable while ambient light follows current time.
// Existing 5 location paintings remain untouched. Grading is atmosphere, not a new daytime painting.
export type ScenePhase=1|2|3|4|5
export function sceneClockPhase(hour:number):ScenePhase{
 return hour<5||hour>=23?5:hour<8?1:hour<16?2:hour<18?3:4
}
export function sceneLocation(theme:number,hour:number):ScenePhase{
 return Number.isInteger(theme)&&theme>=1&&theme<=5?theme as ScenePhase:sceneClockPhase(hour)
}
const shifts: Record<ScenePhase,readonly string[]>={
 1:["none","brightness(1.13) saturate(.92)","sepia(.12) saturate(1.10)","brightness(.76) saturate(.82)","brightness(.58) saturate(.70)"],
 2:["brightness(.94) sepia(.10)","none","brightness(.96) sepia(.18) saturate(1.18)","brightness(.72) saturate(.78)","brightness(.54) saturate(.68)"],
 3:["brightness(.96) saturate(.89)","brightness(1.13) saturate(.76)","none","brightness(.83) saturate(.82)","brightness(.62) saturate(.70)"],
 4:["brightness(1.18) saturate(.80)","brightness(1.24) saturate(.84)","brightness(1.12) sepia(.14)","none","brightness(.72) saturate(.75)"],
 5:["brightness(1.15) saturate(.80)","brightness(1.28) saturate(.88)","brightness(1.12) sepia(.12)","brightness(1.08) saturate(.85)","none"]
}
export function sceneLighting(theme:number,hour:number){
 const location=sceneLocation(theme,hour),phase=sceneClockPhase(hour)
 return {location,phase,filter:shifts[location][phase-1],shifted:location!==phase}
}

// The reviewed station and Omotesando paintings already include a sun/moon.
// Lighting grades cannot remove a baked celestial object; suppress the synthetic
// disc for these locations even when the clock differs from the base painting.
export function needsSyntheticDisc(location:ScenePhase){return location!==3&&location!==5}
