import type { EventRow } from "./data"
import { health, type Localize } from "./next-core"

export function Health({log,day,today,stale,reset,pending,l}:{
  log:EventRow[], day:string|null, today:string, stale:boolean, reset:boolean, pending:number, l:Localize
}) {
  const {age,flags,caution,anomalies}=health(log,day,today,stale,reset,pending)
  return <section>
    <h3>{l("存档健康","セーブ診断")} · {caution?l("需核对","要確認"):l("初检无异常","簡易検査で異常なし")}</h3>
    <p>{l("最近备份日","最終バックアップ日")} {age===null?l("未核实","未確認"):day+" · "+age+l(" 天前","日前")}</p>
    {flags.stale && <p>{l("读档未同步，请先重新读取。","未同期です。再読込してください。")}</p>}
    {flags.old && <p>{l("备份已超过七天。","バックアップは7日より前です。")}</p>}
    {reset && <p>{l("恢复后尚未核对。","復元後の照合が必要です。")}</p>}
    <p>{l("待核对项","未照合")} {pending} · {l("异常事件","異常イベント")} {anomalies}</p>
    <small>{l("仅检查已读取的记录和备份日期，未验证备份内容。恢复前请导出完整副本并核对版本。","読込済みの履歴と保存日のみ確認。内容は未検証です。復元前に完全版を書き出し、版を確認してください。")}</small>
  </section>
}
