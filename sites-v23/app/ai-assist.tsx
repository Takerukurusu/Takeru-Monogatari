"use client"
import {useEffect,useRef,useState} from "react"
import {blank,type Task} from "./data"
import {splitGoal,chapterDraft,speechSupported,draftsValid,pendingDrafts,type DraftTask} from "./ai-assist-logic"
type L=(c:string,j:string)=>string
// save resolves true only when the journal commit is confirmed; drafts are
// kept (never silently dropped) when it resolves false or throws.
type Props={save:(t:Task[])=>Promise<boolean>;today:string;ja:boolean;l:L;blocked:boolean;existingIds:string[]}
type IdentifiedDraft=DraftTask&{id:string}
type Rec={lang:string;interimResults:boolean;onresult:((e:{results:ArrayLike<ArrayLike<{transcript:string}>>})=>void)|null;onend:(()=>void)|null;onerror:(()=>void)|null;start:()=>void;stop:()=>void;abort:()=>void}
// 2) Voice/text goal -> daily task drafts. Owner confirms before tasks enter
// the hall; completion still needs owner confirmation to settle (existing
// save flow + paid-set guard prevents duplicate rewards).
export function AiQuest({save,today,ja,l,blocked,existingIds}:Props){
 const [text,setText]=useState(""),[drafts,setDrafts]=useState<IdentifiedDraft[]>([]),[listening,setListening]=useState(false),[msg,setMsg]=useState(""),[submitting,setSubmitting]=useState(false)
 const recRef=useRef<Rec|null>(null)
 // Stop recognition on unmount so the mic never stays open off-panel.
 useEffect(()=>()=>{try{recRef.current?.abort()}catch{}recRef.current=null},[])
 function stopListening(){try{recRef.current?.stop()}catch{}setListening(false)}
 function listen(){
  const w=window as unknown as Record<string,unknown>
  if(!speechSupported(w)){setMsg(l("此浏览器不支持语音识别，可直接输入文字。","音声認識に未対応です。文字で入力してください。"));return}
  const Ctor=(w.SpeechRecognition||w.webkitSpeechRecognition) as new()=>Rec
  const rec=new Ctor();rec.lang=ja?"ja-JP":"zh-CN";rec.interimResults=false;recRef.current=rec;setListening(true);setMsg("")
  rec.onresult=e=>{const t=e.results[0]?.[0]?.transcript??"";if(t)setText(t)}
  rec.onend=()=>{setListening(false);recRef.current=null}
  rec.onerror=()=>{setListening(false);recRef.current=null;setMsg(l("语音识别失败，可直接输入文字。","音声認識に失敗しました。文字で入力してください。"))}
  try{rec.start()}catch{setListening(false);recRef.current=null}
 }
 async function confirm(){
  if(submitting||blocked||!draftsValid(drafts,today))return
  setSubmitting(true);setMsg("")
  try{
   const pending=pendingDrafts(drafts,existingIds)
   if(!pending.length){setDrafts([]);setText("");setMsg(l("这些草案已保存，未重复写入。","保存済みのため重複登録しませんでした。"));return}
   const ok=await save(pending.map(d=>({...blank,id:d.id,section:0,kind:0,status:0,title:d.title.trim(),date:today,due:d.due,xp:d.xp,code:"AI",note:l("AI 语音拆分草案，经本人确认","AI下書き・本人確認済み")})))
   if(ok){setDrafts([]);setText("")}
   else setMsg(l("保存未确认，草案已保留，请核对后重试。","保存が確認できません。下書きを保持しました。"))
  }catch{setMsg(l("保存未确认，草案已保留，请核对后重试。","保存が確認できません。下書きを保持しました。"))}
  finally{setSubmitting(false)}
 }
 const invalid=drafts.length>0&&!draftsValid(drafts,today)
 return <details className="panel"><summary>{l("AI 语音拆任务（6.5 原型）","AI音声クエスト分解（6.5）")}</summary>
 <p><small>{l("说出或输入目标，拆成每日任务草案；你确认后才进入任务大厅，完成仍须你确认才结算，不重复发奖。零费用、不用外部 AI。语音识别由浏览器提供，可能使用浏览器厂商的语音服务、并非保证本地处理，请不要口述敏感信息；也可以直接输入文字。","目標を話すか入力すると日課の下書きになります。確認後にクエストへ入り、完了も確認後に精算されます。音声認識はブラウザ提供で、ブラウザ事業者の音声サービスを使う場合があります。機密情報は話さず、文字入力も使えます。")}</small></p>
 <textarea aria-label={l("目标","目標")} maxLength={400} value={text} onChange={e=>setText(e.target.value)} placeholder={l("例如：整理车库，然后复习日语，准备材料","例：ガレージを片付ける、日本語を復習する")}/>
 <div className="buttons">{listening
  ?<button type="button" onClick={stopListening}>{l("停止聆听","聞き取り停止")}</button>
  :<button type="button" onClick={listen}>{l("语音输入","音声入力")}</button>}
 <button type="button" onClick={()=>setDrafts(splitGoal(text,today).map(d=>({...d,id:crypto.randomUUID()})))} disabled={!text.trim()}>{l("拆成草案","下書きを作る")}</button></div>
 {msg&&<p role="status">{msg}</p>}
 {drafts.map((d,i)=><div className="row" key={i}><input aria-label={l("草案任务","下書き")} maxLength={80} value={d.title} onChange={e=>setDrafts(drafts.map((x,j)=>j===i?{...x,title:e.target.value}:x))}/><input aria-label={l("日期","日付")} type="date" min={today} value={d.due} onChange={e=>setDrafts(drafts.map((x,j)=>j===i?{...x,due:e.target.value}:x))}/><em>+{d.xp} EXP</em></div>)}
 {invalid&&<p role="status">{l("草案有误：标题不能为空，日期须为今天或以后的真实日期。","下書きに誤りがあります：タイトル必須、日付は本日以降の実在日。")}</p>}
 {drafts.length>0&&<div className="buttons"><button type="button" disabled={submitting} onClick={()=>setDrafts([])}>{l("放弃草案","破棄")}</button>
 <button type="button" className="gold" disabled={blocked||submitting||invalid} onClick={confirm}>{submitting?l("保存中…","保存中…"):l("确认加入任务大厅","確認してクエストへ")}</button></div>}
 </details>
}
// 3) Today's completed records -> chapter narrative draft. Owner
// edits/confirms before it is saved as a memoir record; nothing is
// auto-published. `done` must be today-only (see page wiring).
export function AiDiary({save,today,ja,l,blocked,existingIds,done}:{done:string[]}&Props){
 const [draft,setDraft]=useState(""),[draftId,setDraftId]=useState(""),[msg,setMsg]=useState(""),[submitting,setSubmitting]=useState(false)
 async function confirm(){
  if(submitting||blocked||!draft.trim())return
  setSubmitting(true);setMsg("")
  try{
   if(draftId&&existingIds.includes(draftId)){setDraft("");setDraftId("");setMsg(l("这篇草案已保存，未重复写入。","保存済みのため重複登録しませんでした。"));return}
   const ok=await save([{...blank,id:draftId||crypto.randomUUID(),section:15,date:today,title:l("章节草案 ","章の下書き ")+today,jTitle:"章の下書き "+today,note:draft.trim(),xp:0}])
   if(ok){setDraft("");setDraftId("")}
   else setMsg(l("保存未确认，草案已保留，请核对后重试。","保存が確認できません。下書きを保持しました。"))
  }catch{setMsg(l("保存未确认，草案已保留，请核对后重试。","保存が確認できません。下書きを保持しました。"))}
  finally{setSubmitting(false)}
 }
 return <details className="panel"><summary>{l("AI 日记 / 章节草案（6.5 原型）","AI日記・章の下書き（6.5）")}</summary>
 <p><small>{l("根据今天已完成记录生成《猛物語》章节叙事草案；你修改确认后才存入回忆录。","本日の完了記録から章の下書きを作ります。確認後に思い出へ保存されます。")}</small></p>
 <div className="buttons"><button type="button" onClick={()=>{setDraft(chapterDraft(done,today,ja));setDraftId(crypto.randomUUID())}}>{l("生成草案","下書きを生成")}</button></div>
 {msg&&<p role="status">{msg}</p>}
 {draft&&<><textarea aria-label={l("章节草案","章の下書き")} maxLength={1400} value={draft} onChange={e=>setDraft(e.target.value)}/>
 <div className="buttons"><button type="button" disabled={submitting} onClick={()=>{setDraft("");setDraftId("")}}>{l("放弃草案","破棄")}</button>
 <button type="button" className="gold" disabled={blocked||submitting||!draft.trim()} onClick={confirm}>{submitting?l("保存中…","保存中…"):l("确认存入回忆录","確認して思い出へ")}</button></div></>}
 </details>
}
