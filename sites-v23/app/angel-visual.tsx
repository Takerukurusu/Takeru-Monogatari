import type {CSSProperties} from "react"
/* eslint-disable @next/next/no-img-element -- reviewed local derivative art, no paid image service */
// One accessible companion. The same local sprite provides stationary body and
// independently clipped wings; the full image is used for static/reduced motion.
export function AngelVisual({src,alt,motion,side=false,className="",style,onError}:{src:string;alt:string;motion:boolean;side?:boolean;className?:string;style?:CSSProperties;onError?:()=>void}){
 return <span role="img" aria-label={alt} className={`angelVisual ${side?"angelSide":"angelFront"} ${motion?"angelWingMotion":""} ${className}`} style={style}>
  <img src={src} className="angelBody" alt="" draggable={false} onError={onError}/>
  {motion&&<><img src={src} className="angelWingLeft" alt="" draggable={false} onError={onError}/>
  {!side&&<img src={src} className="angelWingRight" alt="" draggable={false} onError={onError}/>}</>}
 </span>
}
