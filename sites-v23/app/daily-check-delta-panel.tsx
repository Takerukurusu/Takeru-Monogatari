"use client"
import {useLayoutEffect,useMemo,useRef,useState} from "react"
import type {Task} from "./data"
import {deltaKey,createDeltaSnapshot,clipboardDelta,parseDeltaResponse,readCheckpoint,newCheckpoint,reviewSlots,REVIEW_STORAGE_KEY,type ReviewCheckpoint,type DeltaSnapshot,type DeltaResponse,type DeltaMode} from "./daily-check-delta"

type Props={tasks:readonly Task[];all:readonly Task[];today:string;rev:number;ja:boolean;title:(t:Task)=>string;open:(t:Task)=>void;onLegacy?:()=>void}
export function DailyCheckDelta({tasks,all,today,rev,ja,title,open,onLegacy}:Props){
 const l=(cn:string,jp:string)=>ja?jp:cn
 const [titles,Titles]=useState(false),[mode,Mode]=useState<DeltaMode>("delta"),[snapshot,Snapshot]=useState<DeltaSnapshot|null>(null),[raw,Raw]=useState(""),[message,Message]=useState(""),[response,Response]=useState<DeltaResponse|null>(null),[selected,Selected]=useState<number[]>([]),[busy,Busy]=useState(false)
 const checkpoint=useRef<ReviewCheckpoint|null>(null),seq=useRef(0)
 const key=useMemo(()=>deltaKey(tasks,all,today,rev),[tasks,all,today,rev])
 // A new render invalidates any outstanding asynchronous digest/export.
 const latestKey=useRef(key);useLayoutEffect(()=>{latestKey.current=key},[key])
 const current=snapshot?.key===key?snapshot:null
 function reset(){seq.current++;Snapshot(null);Raw("");Response(null);Selected([]);Message("");Busy(false)}
 async function prepare(){
  const request=++seq.current;Busy(true);Snapshot(null);Response(null);Raw("");Selected([]);Message("")
  try{
   let ck=checkpoint.current
   let stored:string|null=null;try{stored=localStorage.getItem(REVIEW_STORAGE_KEY)}catch{/* local review still works in this panel */}
   ck=readCheckpoint(stored)??ck??newCheckpoint(crypto.randomUUID());checkpoint.current=ck
   const next=await createDeltaSnapshot(tasks,all,today,rev,crypto.randomUUID(),ck,titles,title,mode)
   if(request!==seq.current||latestKey.current!==key)return
   Snapshot(next);Message(next?next.local.length?"":l("当前没有尚未核对的差量任务，可切换完整核对。","差分対象がありません。すべての確認に切り替えられます。"):l("当前没有可核对清单。","確認対象がありません。"))
  }catch{if(request===seq.current)Message(l("无法安全生成差量清单，请使用旧版完整核对。","差分リストを安全に生成できません。従来の確認を利用してください。"))}
  finally{if(request===seq.current)Busy(false)}
 }
 async function copy(){
  if(!current||!current.local.length)return
  try{await navigator.clipboard.writeText(clipboardDelta(current,ja));Message(l("已复制，请手动粘贴到GPT。","コピーしました。GPTへ手動で貼り付けてください。"))}
  catch{Message(l("无法自动复制，请手动选择预览。","自動コピー不可。プレビューを選択してください。"))}
 }
 function check(){
  const parsed=current?parseDeltaResponse(raw,current,key):null
  Response(parsed);Selected([]);Message(parsed?l("建议已校验，仅供预览。请逐项选择你实际核对过的任务。","提案を確認しました。実際に確認した項目だけを選択してください。"):l("格式、日期、编号或清单版本不匹配。请重新生成。","形式・日付・番号・一覧が一致しません。再生成してください。"))
 }
 function ack(){
  if(!current||!response||!checkpoint.current||latestKey.current!==key||!selected.length)return
  let prior=checkpoint.current
  try{const latest=readCheckpoint(localStorage.getItem(REVIEW_STORAGE_KEY));if(latest&&latest.salt!==prior.salt){checkpoint.current=latest;reset();Message(l("其他页面已更新核对记录，请重新生成。","他のページで確認記録が更新されました。再生成してください。"));return}if(latest)prior=latest}catch{/* memory fallback */}
  const done=reviewSlots(prior,current,selected,key);if(!done)return
  checkpoint.current=done;let saved=true
  try{localStorage.setItem(REVIEW_STORAGE_KEY,JSON.stringify(done))}catch{saved=false}
  const count=selected.length;reset()
  Message(saved?l(`已记录 ${count} 项本地核对，不修改任务或奖励。下次只生成剩余差量。`,`${count} 件を確認記録に保存しました。タスク・報酬は変更しません。`):l("已记录本页核对，但浏览器不能持久保存。重新加载后可能需要复核。","このページ内では記録済みですが、永続保存できません。再読込後は再確認してください。"))
 }
 const labels={keep:l("保留","維持"),review:l("需核对","要確認"),consider_complete:l("确认是否完成","完了確認"),reschedule:l("建议改期","日程変更提案"),followup:l("建议跟进","再確認提案")}
 const reasons={overdue:l("逾期","期限超過"),due:l("临期","期限間近"),pending:l("待确认","保留"),new:l("新任务","新規"),changed:l("有变化","変更"),today:l("今日","今日"),review:l("需核实","要確認"),unchanged:l("未变化","変更なし")}
 return <details>
  <summary>{l("免费 GPT · 每日差量核对","無料GPT・日次差分確認")}</summary>
  {onLegacy&&<button className="line" type="button" onClick={onLegacy}>{l("切换旧版完整核对","従来の確認に切り替え")}</button>}
  <p>{l("不连接外部服务或付费API。仅导出未核对、新增、变化或临期任务；核对记录独立保存在本机，不会更改任务、存档、经验或金额。","外部サービス・有料API不要。未確認、新規、変更、期限間近のみを出力。確認記録は端末内に独立保存し、タスクやセーブ、EXP、金額は変更しません。")}</p>
  <label className="check"><input type="checkbox" checked={titles} onChange={e=>{Titles(e.target.checked);reset()}}/>{l("包含任务标题（默认关闭，注意隐私）","タスク名を含める（初期値オフ）")}</label>
  <label>{l("核对范围","確認範囲")}<select style={{appearance:"none",WebkitAppearance:"none",colorScheme:"dark",color:"#F5D78A",backgroundColor:"#102342",border:"1px solid #806337",borderRadius:6,padding:"8px 28px 8px 8px",backgroundImage:"linear-gradient(45deg, transparent 50%, #E6BD62 50%), linear-gradient(135deg, #E6BD62 50%, transparent 50%)",backgroundPosition:"calc(100% - 13px) 50%, calc(100% - 8px) 50%",backgroundSize:"5px 5px, 5px 5px",backgroundRepeat:"no-repeat"}} value={mode} onChange={e=>{Mode(e.target.value as DeltaMode);reset()}}><option value="delta">{l("差量（推荐）","差分（推奨）")}</option><option value="full">{l("完整清单","全件")}</option></select></label>
  <button className="line" type="button" disabled={busy} onClick={()=>void prepare()}>{busy?l("生成中","生成中"):l("生成核对清单","確認リストを生成")}</button>
  {snapshot&&!current&&<p role="status">{l("任务或日期发生变化，请重新生成。","タスクまたは日付が変更されました。再生成してください。")}</p>}
  {current&&current.local.length>0&&<>
   <small>{l(`本批 ${current.local.length} 项，另有 ${current.payload.omitted} 项待后续核对。不包含真实ID、备注、金额或经验。`,`今回 ${current.local.length} 件、残り ${current.payload.omitted} 件。実ID・メモ・金額・EXPは含みません。`)}</small>
   <label>{l("复制内容预览","コピー内容の確認")}<textarea readOnly rows={6} value={clipboardDelta(current,ja)}/></label>
   <button className="gold" type="button" onClick={()=>void copy()}>{l("确认复制清单","確認してコピー")}</button>
   <label>{l("粘贴 GPT 返回的 JSON 建议","GPTのJSON提案を貼り付け")}<textarea rows={4} maxLength={12000} value={raw} onChange={e=>{Raw(e.target.value);Response(null);Selected([])}}/></label>
   <button className="line" type="button" disabled={!raw.trim()} onClick={check}>{l("校验并预览建议","検証して提案を確認")}</button>
   {response&&<section><p>{response.summary}</p>{current.payload.tasks.map(row=>{
    const task=tasks.find(t=>t.id===current.local[row.slot-1].id),p=response.suggestions.find(p=>p.slot===row.slot)
    if(!task)return null
    return <div key={row.slot}><label className="check"><input type="checkbox" checked={selected.includes(row.slot)} onChange={e=>Selected(prev=>e.target.checked?[...prev,row.slot]:prev.filter(n=>n!==row.slot))}/>{l("我已核对","確認済み")} · {title(task)}</label><small>{row.reasons.map(r=>reasons[r]).join(" · ")}{p?` · ${labels[p.intent]} ${p.date} · ${p.reason}`:""}</small><button className="line" type="button" onClick={()=>open(task)}>{l("打开原任务","元タスクを開く")}</button></div>
   })}<button className="gold" type="button" disabled={!selected.length} onClick={ack}>{l("确认记录所选核对项","選択した確認項目を記録")}</button></section>}
  </>}
  {message&&<small role="status">{message}</small>}
 </details>
}
