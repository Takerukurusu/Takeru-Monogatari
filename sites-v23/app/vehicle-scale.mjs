// 6.8 (#257): the parked front/rear vehicle art is drawn smaller than the
// riding art (which includes the rider). Swapping scale the instant the
// mode flips made the vehicle visibly jump at mount/dismount, so the
// runtime blends between the two accepted sizes over a short transition.
// Pure logic only: no save, network or artwork changes.
export const VEHICLE_BLEND_MS=300
const PARKED=154/593,RIDING=200/593
const clamp01=(v)=>Number.isFinite(v)?Math.min(1,Math.max(0,v)):0
export function nextVehicleBlend(current,target,deltaMs){
 const from=clamp01(current),to=clamp01(target)
 if(!Number.isFinite(deltaMs)||deltaMs<=0)return from
 const step=deltaMs/VEHICLE_BLEND_MS
 return from<to?Math.min(to,from+step):Math.max(to,from-step)
}
export function vehicleFrontScale(blend){
 return PARKED+(RIDING-PARKED)*clamp01(blend)
}
