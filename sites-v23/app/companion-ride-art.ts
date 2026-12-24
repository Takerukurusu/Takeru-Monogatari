import type {CompanionId} from "./companion-logic"
export type RideSide="left"|"right"
// Full, cat-free bike + seated rider. The passenger MUST stay a separate layer:
// both identity and wing animation are shared with the actual outdoor avatar.
const source={
 left:"/companion/rider-ride-left-nocat.webp",
 right:"/companion/rider-ride-right-nocat.webp"
} as const
export function companionRideRig(companion:CompanionId|null,side:RideSide){
 if(companion==="motuan")return null // legacy six-frame montage, contains Motuan
 return {src:source[side],side,flip:side==="left",passenger:companion,
  passengerPose:companion==="ruanruan"?"fly":companion==="rourou"?"basket":null} as const
}
export function rigIsReady(expected:string|null,decoded:string|null){
 return expected!==null&&expected===decoded
}
