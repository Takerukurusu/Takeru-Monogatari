import {X} from "./hud-tool-icons"
import {RecordIcon,quickRecordIcons} from "./record-icon"
import {Brief} from "./brief"
import type {ComponentProps} from "react"
export function QuickEntryPanel({close,create,...props}:{close:()=>void;create:(i:number)=>void}&ComponentProps<typeof Brief>){
 const {l}=props
 return <div className="shade" onClick={close}><section role="dialog" aria-modal="true" aria-label={l("快速记录","クイック記録")} onClick={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key==="Escape"){e.preventDefault();close()}}}><h3>{l("快速记录","クイック記録")}<button type="button" autoFocus aria-label={l("关闭快速记录","クイック記録を閉じる")} style={{marginLeft:"auto"}} onClick={close}><X/></button></h3><div className="library">{l("任务 支出 加油 里程 回忆 照片","任務 支出 給油 距離 思い出 写真").split(" ").map((x,i)=><button key={i} type="button" onClick={()=>create(i)}><RecordIcon name={quickRecordIcons[i]}/>{x}</button>)}</div><Brief {...props}/></section></div>
}
