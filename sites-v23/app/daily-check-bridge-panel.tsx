"use client"
import {useMemo,useState} from "react"
import {DailyCheckDelta} from "./daily-check-delta-panel"
import type {Task} from "./data"
import {bridgeKey,createBridgeSnapshot,clipboardText,parseBridgeResponse,type BridgeSnapshot,type BridgeIntent,type BridgeResponse} from "./daily-check-bridge"
export function DailyCheckBridgeV1({tasks,all,today,rev,ja,title,open,onDelta}:{
 tasks:readonly Task[];all:readonly Task[];today:string;rev:number;ja:boolean;title:(t:Task)=>string;open:(t:Task)=>void;onDelta?:()=>void
}){
 const l=(cn:string,jp:string)=>ja?jp:cn
 const [titles,Titles]=useState(false),[snapshot,Snapshot]=useState<BridgeSnapshot|null>(null),[raw,Raw]=useState(""),[message,Message]=useState(""),[response,Response]=useState<BridgeResponse|null>(null)
 const key=useMemo(()=>bridgeKey(tasks,all,today,rev),[tasks,all,today,rev])
 const current=snapshot?.key===key?snapshot:null
 const intents:Record<BridgeIntent,string>={keep:l("保留","維持"),review:l("需核对","要確認"),consider_complete:l("确认是否完成","完了確認"),reschedule:l("建议改期","日程変更提案"),followup:l("建议跟进","再確認提案")}
 function prepare(){
  const next=createBridgeSnapshot(tasks,all,today,rev,crypto.randomUUID(),titles,title)
  Snapshot(next);Response(null);Raw("");Message(next?"":l("当前没有可核对的任务。","確認対象のタスクがありません。"))
 }
 async function copy(){
  if(!current)return
  try{await navigator.clipboard.writeText(clipboardText(current,ja));Message(l("已复制。请自行粘贴到免费 GPT。","コピーしました。GPTへ手動で貼り付けてください。"))}
  catch{Message(l("无法自动复制，请手动选中下方预览复制。","自動コピー不可。下の文字を選択してコピーしてください。"))}
 }
 function check(){
  const next=current?parseBridgeResponse(raw,current,key):null
  Response(next);Message(next?l("建议已核对，仅预览，不会自动保存。","提案を確認しました。プレビューのみ、自動保存しません。"):l("格式、日期、编号或清单版本不匹配。请重新导出核对。","形式・日付・番号・一覧が一致しません。再出力してください。"))
 }
 return <details>
  <summary>{l("免费 GPT · 每日任务核对","無料GPT・日次タスク確認")}</summary>
  {onDelta&&<button className="line" type="button" onClick={onDelta}>{l("返回差量核对","差分確認に戻る")}</button>}
  <p>{l("不连接外部服务，也不需要付费 API。预览后由你手动复制任务，粘贴 GPT 的建议；不会自动发送、修改或结算任何任务。","外部サービス・有料APIは不要です。プレビュー後に手動コピーし、GPTの提案を貼り付けます。自動送信・変更・精算はしません。")}</p>
  <label><input type="checkbox" checked={titles} onChange={e=>{Titles(e.target.checked);Snapshot(null);Response(null);Raw("");Message("")}}/>{l("包含任务标题（默认关闭，先检查是否有隐私）","タスク名を含める（初期値オフ、個人情報を確認）")}</label>
  <button className="line" type="button" onClick={prepare}>{l("生成核对清单","確認リストを生成")}</button>
  {snapshot&&!current&&<p role="status">{l("任务或日期已变化，请重新生成。","タスクまたは日付が変更されました。再生成してください。")}</p>}
  {current&&<>
   <small>{l("仅显示任务编号、状态、日期、优先级；不包括真实 ID、备注、金额、经验。","番号・状態・日付・優先度のみ。実ID・メモ・金額・EXPは含みません。")}{current.payload.omitted>0?l(` 另有 ${current.payload.omitted} 项未列出。`,` 他 ${current.payload.omitted} 件は省略。`):""}</small>
   <label>{l("复制内容预览","コピー内容の確認")}<textarea readOnly rows={6} value={clipboardText(current,ja)}/></label>
   <button className="gold" type="button" onClick={()=>void copy()}>{l("确认复制清单","確認してコピー")}</button>
   <label>{l("粘贴 GPT 返回的 JSON 建议","GPTのJSON提案を貼り付け")}<textarea rows={4} value={raw} maxLength={12000} onChange={e=>{Raw(e.target.value);Response(null)}}/></label>
   <button className="line" type="button" disabled={!raw.trim()} onClick={check}>{l("校验并预览建议","検証して提案を確認")}</button>
   {response&&<section><p>{response.summary}</p>{response.suggestions.map(p=>{
    const task=tasks.find(t=>t.id===current.ids[p.slot-1])
    return task?<button className="line" type="button" key={p.slot} onClick={()=>open(task)}><span className="grow"><strong>{title(task)}</strong><small>{intents[p.intent]} {p.date} · {p.reason}</small></span><small>{l("打开原任务","元タスクを開く")}</small></button>:null
   })}</section>}
  </>}
  {message&&<small role="status">{message}</small>}
 </details>
}

export function DailyCheckBridge(props:Omit<Parameters<typeof DailyCheckBridgeV1>[0],"onDelta">){
 const [legacy,Legacy]=useState(false)
 return legacy?<DailyCheckBridgeV1 {...props} onDelta={()=>Legacy(false)}/>:<DailyCheckDelta {...props} onLegacy={()=>Legacy(true)}/>
}
