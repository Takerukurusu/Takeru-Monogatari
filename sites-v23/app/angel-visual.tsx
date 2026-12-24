import type {CSSProperties} from "react"
import {CatVisual} from "./cat-visual"
import type {CatAction} from "./cat-atlas"
// Each animated image displays one complete padded atlas cell, not cut wings.
export function AngelVisual({alt,motion,side=false,action,className="",style,onError,direction}:{alt:string;motion:boolean;side?:boolean;action?:CatAction;className?:string;style?:CSSProperties;onError?:()=>void;direction?:"left"|"right"}){
 return <CatVisual id="ruanruan" alt={alt} action={action??(side?"walk":"idle")} motion={motion} className={`angelVisual ${className}`} style={style} onError={onError} direction={direction}/>
}
