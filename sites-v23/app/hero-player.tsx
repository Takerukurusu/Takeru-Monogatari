import type {CSSProperties} from "react"
import {n} from "./language"
export function HeroPlayer({onClick,suit,face,title,lv,free,note,progress,ja}:{onClick:()=>void;suit:number;face:CSSProperties;title:string;lv:number;free:number;note:string;progress:number;ja:boolean}){
 return <button type="button" className="heroPlayer" onClick={onClick}><span aria-hidden className="portraitFace">{suit!==7&&<i style={face}/>}</span><div className="grow"><div className="name">{title} <b>Lv. {lv}</b><small>{free} SP</small></div><small>{note.replace("｜"," · ")}</small><div className="track" aria-hidden="true"><i style={{width:progress/lv+"%"}}/></div><small>EXP　{n(progress)} / {n(lv*100)}　 ·　{ja?"あと ":"还差 "}{lv*100-progress}</small></div></button>
}
