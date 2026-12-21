import {useState} from "react"
import type {Task} from "./data"
import {countdown,type briefing,type Localize} from "./next-core"

export function Brief({data,today,l,title,open}:{
  data:ReturnType<typeof briefing>, today:string, l:Localize, title:(t:Task)=>string, open:(t:Task)=>void
}){
  const [limit,show]=useState(5)
  const [filter,pick]=useState(-1)
  const mode=data.rows.length>5?filter:-1
  const rows=mode<0?data.rows:data.rows.filter(r=>mode===2?r.bucket>=2:r.bucket===mode)
  return <div>
    <h3>{l("近期安排","直近の予定")}{data.rows.length>5&&
      <select aria-label={l("筛选安排","予定の絞り込み")} value={mode}
        style={{width:"auto",marginLeft:"auto"}} onChange={e=>{pick(Number(e.target.value));show(5)}}>
        {[l("全部","すべて"),l("逾期","期限超過"),l("今天","今日"),l("接下来","今後")].map((v,i)=>
          <option key={i} value={i-1}>{v}</option>)}
      </select>}</h3>
    {!rows.length&&<small>{l("暂无对应安排","該当する予定なし")}</small>}
    {rows.slice(0,limit).map(({t,day,due})=><button type="button" className="line" key={t.id} onClick={()=>open(t)}>
      <span className="grow">{title(t)}
        <small style={{whiteSpace:"normal"}}>
          {!day?l("优先","優先"):(day===due?l("截止 ","期限 "):l("计划 ","予定 "))+day.slice(5)+" · "+countdown(day,today,l)}
          {due&&day!==due&&" / "+l("截止 ","期限 ")+due.slice(5)}
        </small>
      </span>
    </button>)}
    {rows.length>limit&&<button type="button" className="add" onClick={()=>show(limit+10)}>
      {l("查看更多","さらに表示")} · {rows.length-limit}
    </button>}
  </div>
}
