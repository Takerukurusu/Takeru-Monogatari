"use client"
import {useState} from "react"
import {blank,type Task} from "./data"
import {splitGoal,chapterDraft,speechSupported,type DraftTask} from "./ai-assist-logic"
type L=(c:string,j:string)=>string
type Props={save:(t:Task[])=>void;today:string;ja:boolean;l:L;blocked:boolean}
// 2) Voice/text goal -> daily task drafts. Owner confirms before tasks enter
// the hall; completion still needs owner confirmation to settle (existing
// save flow + paid-set guard prevents duplicate rewards).
export function AiQuest({save,today,ja,l,blocked}:Props){
 const [text,setText]=useState(""),[drafts,setDrafts]=useState<DraftTask[]>([]),[listening,setListening]=useState(false),[msg,setMsg]=useState("")
 function listen(){
  const w=window as unknown as Record<string,unknown>
  if(!speechSupported(w)){setMsg(l("此浏览器不支持语音识别，可直接输入文字。","音声認識に未対応です。文字で入力してください。"));return}
  const Ctor=(w.SpeechRecognition||w.webkitSpeechRecognition) as new()=>{lang:string;interimResults:boolean;onresult:((e:{results:ArrayLike<ArrayLike<{transcript:string}>>})=>void)|null;onend:(()=>void)|null;onerror:(()=>void)|null;start:()=>void}
  const rec=new Ctor();rec.lang=ja?"ja-JP":"zh-CN";rec.interimResults=false;setListening(true);setMsg("")
  rec.onresult=e=>{const t=e.results[0]?.[0]?.transcript??"";if(t)setText(t)}
  rec.onend=()=>setListening(false);rec.onerror=()=>{setListening(false);setMsg(l("语音识别失败，可直接输入文字。","音声認識に失敗しました。文字で入力してください。"))}
  try{rec.start()}catch{setListening(false)}
 }
 return <details className="panel"><summary>{l("AI 语音拆任务（6.5 原型）","AI音声クエスト分解（6.5）")}</summary>
 <p><small>{l("说出或输入目标，拆成每日任务草案；你确认后才进入任务大厅，完成仍须你确认才结算，不重复发奖。零费用、不用外部 AI。","目標を話すか入力すると日課の下書きになります。確認後にクエストへ入り、完了も確認後に精算されます。")}</small></p>
 <textarea aria-label={l("目标","目標")} maxLength={400} value={text} onChange={e=>setText(e.target.value)} placeholder={l("例如：整理车库，然后复习日语，准备材料","例：ガレージを片付ける、日本語を復習する")}/>
 <div className="buttons"><button type="button" onClick={listen} disabled={listening}>{listening?l("聆听中…","聞き取り中…"):l("🎙 语音输入","🎙 音声入力")}</button>
 <button type="button" onClick={()=>setDrafts(splitGoal(text,today))} disabled={!text.trim()}>{l("拆成草案","下書きを作る")}</button></div>
 {msg&&<p role="status">{msg}</p>}
 {drafts.map((d,i)=><div className="row" key={i}><input aria-label={l("草案任务","下書き")} maxLength={80} value={d.title} onChange={e=>setDrafts(drafts.map((x,j)=>j===i?{...x,title:e.target.value}:x))}/><input aria-label={l("日期","日付")} type="date" value={d.due} onChange={e=>setDrafts(drafts.map((x,j)=>j===i?{...x,due:e.target.value}:x))}/><em>+{d.xp} EXP</em></div>)}
 {drafts.length>0&&<div className="buttons"><button type="button" onClick={()=>setDrafts([])}>{l("放弃草案","破棄")}</button>
 <button type="button" className="gold" disabled={blocked||drafts.some(d=>!d.title.trim())} onClick={()=>{save(drafts.map(d=>({...blank,id:crypto.randomUUID(),section:0,kind:0,status:0,title:d.title.trim(),date:today,due:d.due,xp:d.xp,code:"AI",note:l("AI 语音拆分草案，经本人确认","AI下書き・本人確認済み")})));setDrafts([]);setText("")}}>{l("确认加入任务大厅","確認してクエストへ")}</button></div>}
 </details>
}
// 3) Completed records -> chapter narrative draft. Owner edits/confirms
// before it is saved as a memoir record; nothing is auto-published.
export function AiDiary({save,today,ja,l,blocked,done}:{done:string[]}&Props){
 const [draft,setDraft]=useState("")
 return <details className="panel"><summary>{l("AI 日记 / 章节草案（6.5 原型）","AI日記・章の下書き（6.5）")}</summary>
 <p><small>{l("根据已完成记录生成《猛物語》章节叙事草案；你修改确认后才存入回忆录。","完了記録から章の下書きを作ります。確認後に思い出へ保存されます。")}</small></p>
 <div className="buttons"><button type="button" onClick={()=>setDraft(chapterDraft(done,today,ja))}>{l("生成草案","下書きを生成")}</button></div>
 {draft&&<><textarea aria-label={l("章节草案","章の下書き")} maxLength={1400} value={draft} onChange={e=>setDraft(e.target.value)}/>
 <div className="buttons"><button type="button" onClick={()=>setDraft("")}>{l("放弃草案","破棄")}</button>
 <button type="button" className="gold" disabled={blocked||!draft.trim()} onClick={()=>{save([{...blank,id:crypto.randomUUID(),section:15,date:today,title:l("章节草案 ","章の下書き ")+today,jTitle:"章の下書き "+today,note:draft.trim(),xp:0}]);setDraft("")}}>{l("确认存入回忆录","確認して思い出へ")}</button></div></>}
 </details>
}
