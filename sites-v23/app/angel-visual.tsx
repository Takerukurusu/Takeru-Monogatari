import type {CSSProperties} from "react"
/* eslint-disable @next/next/no-img-element -- reviewed local derivative art, no paid image service */
// Intact fallback until reviewed whole-frame wing art is available. Never
// partition a single flattened sprite into independently transformed polygons.
export function AngelVisual({src,alt,motion,side=false,className="",style,onError}:{src:string;alt:string;motion:boolean;side?:boolean;className?:string;style?:CSSProperties;onError?:()=>void}){
 return <span role="img" aria-label={alt} data-motion={motion} className={`angelVisual ${side?"angelSide":"angelFront"} ${className}`} style={style}>
  <img src={src} className="angelBody" alt="" draggable={false} onError={onError}/>
 </span>
}
