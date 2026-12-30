"use client"
import {ChevronDown} from "./hud-tool-icons"

export function Select({items,v,set,label}:{items:string[],v:number,set:(i:number)=>void,label:string}){return <span className="sel"><select aria-label={label} value={v} onChange={e=>set(+e.target.value)}>{items.map((a,i)=><option key={i} value={i}>{a}</option>)}</select><ChevronDown/></span>}
export function LoadingSkeleton(){return <div className="readSkeleton" aria-hidden="true"><span/><span/><span/></div>}
