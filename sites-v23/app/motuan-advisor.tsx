"use client"
import {useEffect,useMemo,useRef,useState} from "react"
import type {Task,EventRow,Baseline} from "./data"
import {EveningSummaryPanel} from "./evening-summary-panel"
import {OutingPanel} from "./outing-panel"
import {companionLabel,type CompanionId} from "./companion-logic"
import {DailyCheckBridge} from "./daily-check-bridge-panel"
import {cloudInput,localAdvice,parseAdvisorResult,type AdvisorResult,type Capacity,type AdviceReason} from "./motuan-advisor-logic"

export function MotuanAdvisor({tasks,all,today,rev,ja,privateMode,offline,title,open,log,baseline,companion="motuan",companionName}:{
 tasks:readonly Task[];all:readonly Task[];today:string;rev:number;ja:boolean;log:EventRow[];baseline:Baseline
 companion?:CompanionId;companionName?:string;privateMode:boolean;offline:boolean;title:(t:Task)=>string;open:(t:Task)=>void
}){
 const l=(cn:string,jp:string)=>ja?jp:cn
 const name=(companion==="motuan"?companionName:undefined)||baseline.profilePresentation?.companionProfiles?.find(p=>p.id==="motuan")?.name[ja?1:0]||companionLabel("motuan",ja)
 const [capacity,setCapacity]=useState<Capacity>("normal")
 const [question,setQuestion]=useState("")
 const [shareTitles,setShareTitles]=useState(false)
 const [enabled,setEnabled]=useState<boolean|null>(null)
 const [busy,setBusy]=useState(false)
 const [result,setResult]=useState<{key:string;value:AdvisorResult}|null>(null)
 const [message,setMessage]=useState("")
 const pending=useRef<AbortController|null>(null)
 useEffect(()=>()=>pending.current?.abort(),[])
 const plan=useMemo(()=>localAdvice(tasks,all,today,capacity),[tasks,all,today,capacity])
 const input=cloudInput(plan.doNow,question||l("帮我安排今天的任务，优先必要事项。","今日の必須タスクから順に計画してください。"),title,shareTitles)
 const key=JSON.stringify([today,rev,capacity,input])
 const shown=result?.key===key?result.value:null
 const reasons:Record<AdviceReason,string>={
 overdue:l("已逾期","期限超過"),due:l("截止临近","期限間近"),today:l("今日安排","今日の予定"),
 priority:l("本人优先","優先指定"),action:l("可办理","対応可能"),review:l("待核对","要確認")
 }
 async function check(){
  if(!privateMode||offline||busy)return
  setBusy(true);setMessage("")
  const controller=new AbortController();pending.current=controller
  // Bound the check so a stalled network cannot pin busy forever.
  // timedOut distinguishes the timer from unmount: both abort, but
  // only the timer must land the failure state and reset busy.
  let timedOut=false
  const timer=setTimeout(()=>{timedOut=true;controller.abort()},30000)
  try{
   const r=await fetch("/advisor",{cache:"no-store",signal:controller.signal})
   const info=r.ok?await r.json():null
   setEnabled(!!info&&typeof info==="object"&&"available" in info&&info.available===true)
  }catch{if(timedOut||!controller.signal.aborted)setEnabled(false)}
  finally{clearTimeout(timer);if(timedOut||!controller.signal.aborted)setBusy(false)}
 }
 async function send(){
  if(!privateMode||offline||!enabled||busy||!input.tasks.length)return
  setBusy(true);setResult(null);setMessage("")
  const controller=new AbortController();pending.current=controller
  // Same bound, wider: model inference may legitimately take a
  // while, but busy must still recover on a stalled network.
  let timedOut=false
  const timer=setTimeout(()=>{timedOut=true;controller.abort()},60000)
  try{
   const r=await fetch("/advisor",{method:"POST",headers:{"Content-Type":"application/json","x-mou":"advisor"},body:JSON.stringify(input),cache:"no-store",signal:controller.signal})
   const body=r.ok?await r.json():null
   const value=body&&typeof body==="object"&&"ok" in body&&body.ok===true&&"result" in body?parseAdvisorResult(body.result,input.tasks.length):null
   if(value)setResult({key,value})
   else setMessage(l("云端暂不可用或额度已用完，本地建议仍可使用。","クラウドが利用できないか上限に達しました。ローカル提案をご利用ください。"))
  }catch{if(timedOut||!controller.signal.aborted)setMessage(l("云端连接失败，本地建议仍可使用。","接続できません。ローカル提案をご利用ください。"))}
  finally{clearTimeout(timer);if(timedOut||!controller.signal.aborted)setBusy(false)}
 }
 return <details className="panel">
  <summary>{l(name+" · 智能任务建议",name+"・タスク提案")}</summary>
  <small>{l("仅建议，不改任务或 EXP。离线也能使用。","提案のみ。タスク・EXPは変更しません。オフラインでも利用できます。")}</small>
  <div className="pair">
   <button type="button" className={capacity==="normal"?"gold":"line"} aria-pressed={capacity==="normal"} onClick={()=>setCapacity("normal")}>{l("正常节奏","通常")}</button>
   <button type="button" className={capacity==="low"?"gold":"line"} aria-pressed={capacity==="low"} onClick={()=>setCapacity("low")}>{l("今天有点累","疲れ気味")}</button>
  </div>
  {capacity==="low"&&<small>{l("减少普通待办，但不隐藏临近截止的任务。","通常の予定を減らしますが、期限が迫るタスクは隠しません。")}</small>}
  {plan.doNow.length?plan.doNow.map(({task,reason})=><button type="button" key={task.id} className="line" onClick={()=>open(task)}><span className="grow"><small>{reasons[reason]} {task.due}</small>{title(task)}</span></button>):<p>{l("没有现在必须办理的任务。","今すぐ対応が必要なタスクはありません。")}</p>}
  {!!plan.waiting.length&&<details><summary>{l("等待或未来事项","待機・今後の予定")} · {plan.waiting.length}</summary>{plan.waiting.map(t=><button type="button" className="line" key={t.id} onClick={()=>open(t)}>{title(t)}</button>)}</details>}
  {!!plan.review.length&&<details><summary>{l("前置或日期待核对","前提・日付の確認")} · {plan.review.length}</summary>{plan.review.map(t=><button type="button" className="line" key={t.id} onClick={()=>open(t)}>{title(t)}</button>)}</details>}
  {privateMode&&<DailyCheckBridge tasks={tasks} all={all} today={today} rev={rev} ja={ja} title={title} open={open}/>}
  {privateMode&&<EveningSummaryPanel log={log} baseline={baseline} tasks={tasks} all={all} today={today} capacity={capacity} ja={ja} title={title} open={open} companionName={name}/>}
  {privateMode&&<OutingPanel tasks={tasks} all={all} today={today} ja={ja} title={title} open={open}/>}
  {privateMode&&<details>
   <summary>{l("可选云端 AI","クラウドAI（任意）")}</summary>
   <p>{l("云端功能仅在自有免费 AI 服务配置后可用；默认不会发送任务。","所有者の無料AI設定時のみ利用可能。初期状態ではタスクは送信されません。")}</p>
   <button type="button" className="line" disabled={offline||busy} onClick={()=>void check()}>{l("检查云端连接","クラウド接続確認")}</button>
   {enabled===false&&<small>{l("尚未连接或暂不可用。","未接続、または利用不可です。")}</small>}
   {enabled&&<>
    <label>{l("问"+name,name+"に相談")}<textarea rows={2} maxLength={160} value={question} placeholder={l("今天比较累，怎么安排？","今日は少し疲れています。どう計画しますか？")} onChange={e=>setQuestion(e.target.value)}/></label>
    <label><input type="checkbox" checked={shareTitles} onChange={e=>setShareTitles(e.target.checked)}/>{l("同时发送任务标题（默认关闭）","タスク名も送信する（初期値オフ）")}</label>
    <p>{l("将向 Cloudflare AI 发送下列问题和最多 8 条编号、日期、优先级、建议原因；不发送真实 ID、备注、财务和存档。请勿在问题中输入隐私或密码。","Cloudflare AIへ質問と最大8件の番号・日付・優先度・理由を送信します。実ID・メモ・家計・セーブは送信しません。質問に個人情報やパスワードを含めないでください。")}</p>
    <small>{input.question}</small>
    {input.tasks.map(t=><small key={t.slot} style={{display:"block"}}>{t.slot}. {t.title||l("任务（标题隐藏）","タスク（名称非公開）")} · {reasons[t.reason]} {t.date} {t.due} {t.priority?l("优先","優先"):""}</small>)}
    <button type="button" className="gold" disabled={offline||busy||!input.tasks.length} onClick={()=>void send()}>{l("确认发送，仅本次","確認して今回のみ送信")}</button>
   </>}
   {busy&&<small role="status">{l("处理中…","処理中…")}</small>}
   {message&&<small role="status">{message}</small>}
   {shown&&<section><small>{l("AI 建议 · 不会自动保存","AI提案・自動保存なし")}</small><p>{shown.summary}</p>{shown.order.map(n=>{const t=plan.doNow[n-1]?.task;return t?<button type="button" key={n} className="line" onClick={()=>open(t)}>{title(t)}</button>:null})}</section>}
  </details>}
 </details>
}
