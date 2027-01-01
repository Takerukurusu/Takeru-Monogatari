"use client"
import {useLayoutEffect,useRef,useState} from "react"
import SiteImage from "next/image"
import {annualMilestones,currentStory,makeStory,storyDraft,chosenShareLines,STORY_LIMIT} from "./annual-story-logic"
import {annualStoryPages,paintStoryPage,CARD_WIDTH,CARD_HEIGHT} from "./annual-story-card"
import {loadMilestoneCover,paintAnnualMilestone} from "./annual-milestone-card"
import {jp,type L} from "./language"
import type {Task,Baseline} from "./data"
type Props={year:number,today:string,done:Task[],all:Task[],baseline:Baseline,ja:boolean,l:L,blocked:boolean,save:(changes:Task[])=>Promise<boolean>}
export function AnnualStory({year,today,done,all,baseline,ja,l,blocked,save}:Props){
 const record=currentStory(all,year),stored=record&&!record.arch&&record.section===15&&record.code==="annual-story"?record:undefined
 const rows=annualMilestones(done,all,year,today,t=>ja?jp(t,"title",baseline):t.title,baseline)
 const [editing,Edit]=useState(false),[note,Note]=useState(""),[jNote,JNote]=useState(""),[expected,Expected]=useState<Task|undefined>(),[submitting,Submitting]=useState(false),[message,Message]=useState("")
 const lock=useRef(false)
 const [selected,Select]=useState<Set<string>>(new Set()),[includeStory,IncludeStory]=useState(false),[preview,Preview]=useState<{signature:string,pages:string[];kind?:"milestone"}|null>(null)
 const [coverBusy,CoverBusy]=useState(false),coverSeq=useRef(0)
 const story=stored?(ja?stored.jNote||stored.note:stored.note):""
 const lines=chosenShareLines(rows,selected,includeStory,story),signature=JSON.stringify([year,ja,lines])
 const latestSignature=useRef(signature)
 useLayoutEffect(()=>{latestSignature.current=signature},[signature])
 const selectedRows=rows.filter(r=>selected.has(r.key)),single=selectedRows.length===1&&!includeStory?selectedRows[0]:null
 const pages=preview?.signature===signature?preview.pages:[]
 const selectedCount=rows.filter(r=>selected.has(r.key)).length+(stored&&includeStory?1:0)
 const collision=!!record&&(!stored&&!record.arch||record.section!==15||record.code!=="annual-story"||!!record.next)
 function start(draft=false){Note(draft?storyDraft(rows,year,ja):stored?.note||"");JNote(draft?"":stored?.jNote||"");Expected(record);Message("");Edit(true)}
 const changed=JSON.stringify(expected??null)!==JSON.stringify(record??null)
 const pending=makeStory(year,today,note,jNote,record)
 async function confirm(){
  if(blocked||collision||changed||!pending||lock.current)return
  lock.current=true;Submitting(true);Message("")
  try{if(await save([pending])){Edit(false);Message(l("年度故事已存入回忆录。","年間物語を思い出に保存しました。"));Preview(null)}
   else Message(l("保存未确认，草稿仍保留。","保存未確認。下書きを保持しました。"))}
  catch{Message(l("保存失败，草稿仍保留。","保存に失敗しました。下書きを保持しました。"))}
  finally{lock.current=false;Submitting(false)}
 }
 function cancelCover(){coverSeq.current++;CoverBusy(false)}
 function toggle(key:string){cancelCover();Select(prev=>{const next=new Set(prev);if(next.has(key))next.delete(key);else next.add(key);return next});Preview(null)}
 function clearChoices(){cancelCover();Preview(null);Select(new Set());IncludeStory(false)}
 function draw(){
  cancelCover();if(!lines.length)return
  try{
   const canvas=document.createElement("canvas");canvas.width=CARD_WIDTH;canvas.height=CARD_HEIGHT
   const c=canvas.getContext("2d");if(!c)throw Error("canvas")
   const chunks=annualStoryPages(c,lines)
   const images=chunks.map((chunk,i)=>{paintStoryPage(c,chunk,year,i,chunks.length,ja);return canvas.toDataURL("image/png")})
   if(!images.length||images.some(s=>!s.startsWith("data:image/png")))throw Error("png")
   Preview({signature,pages:images});Message("")
  }catch{Preview(null);Message(l("画报生成失败，请减少所选内容再试。","画像を作成できません。選択を減らして再試行してください。"))}
 }
 async function drawMilestone(){
  if(!single||coverBusy)return
  const request=++coverSeq.current,at=signature,record={title:single.title,day:single.day};CoverBusy(true);Message("")
  try{
   const hero=await loadMilestoneCover()
   if(request!==coverSeq.current||latestSignature.current!==at)return
   const canvas=document.createElement("canvas");canvas.width=CARD_WIDTH;canvas.height=CARD_HEIGHT
   const c=canvas.getContext("2d")
   if(!c||!paintAnnualMilestone(c,record,hero,ja)){Message(l("标题过长，请使用原文字画报，完整内容不会截断。","見出しが長すぎます。従来の文字カードで全文を保存してください。"));return}
   const png=canvas.toDataURL("image/png");if(!png.startsWith("data:image/png"))throw Error("png")
   if(request===coverSeq.current&&latestSignature.current===at)Preview({signature:at,pages:[png],kind:"milestone"})
  }catch{if(request===coverSeq.current&&latestSignature.current===at)Message(l("封面插画未就绪，请先用原文字画报，稍后再试。","表紙画像が利用できません。従来の文字カードをご利用ください。"))}
  finally{if(request===coverSeq.current)CoverBusy(false)}
 }
 function fileName(i:number){return "Takeru-"+year+(preview?.signature===signature&&preview.kind==="milestone"?"-milestone-":"-story-")+String(i+1).padStart(2,"0")+".png"}
 async function share(i:number){
  // No fetch or upload: convert the already previewed PNG locally.
  const data=pages[i];if(!data)return
  try{
   const bytes=Uint8Array.from(atob(data.split(",")[1]),c=>c.charCodeAt(0))
   const file=new File([bytes],fileName(i),{type:"image/png"})
   if(navigator.canShare?.({files:[file]}))await navigator.share({files:[file],title:"猛物語 "+year})
   else Message(l("请使用保存图片入口。","画像保存をご利用ください。"))
  }catch{/* Native share cancelled; download remains. */}
 }
 return <section className="annualStory">
  <h3>{l("年度人生物语","年間人生物語")}<em>{year}</em></h3>
  <small>{l("根据实际已完成任务与手写回忆整理；未来日期、周期任务及未标日期不列为大事。","完了クエストと手書きの思い出を整理。未来の日付、繰り返し、日付なしの記録は節目に含めません。")}</small>
  <details className="panel"><summary>{l("年度大事记","年間の節目")}<em>{rows.length}</em></summary>
   {!rows.length?<p>{l("暂无有日期的里程碑。","日付のある節目はありません。")}</p>:Array.from(new Set(rows.map(r=>r.day.slice(0,7)))).map(month=><div key={month}><h4>{month}</h4>{rows.filter(r=>r.day.startsWith(month)).map(r=><p key={r.key}><small>{r.day.slice(5)}</small>　{r.title}</p>)}</div>)}
  </details>
  <details className="panel"><summary>{l("我的年度故事","私の年間物語")}</summary>
   {stored&&<p className="annualStoryText">{story}</p>}
   {!stored&&!editing&&<p>{l("尚未保存故事。","まだ物語を保存していません。")}</p>}
   {!editing?<><button type="button" className="add" disabled={collision} onClick={()=>start(false)}>{l("编辑 / 粘贴 AI 核对后的故事","編集・確認済みのAI文章を貼付")}</button>{!stored&&<button type="button" className="add" disabled={collision||!rows.length} onClick={()=>start(true)}>{l("从记录生成事实草稿","記録から事実の下書き")}</button>}</>:<>
    <label>{l("正文（中文或原文）","本文（原文）")}<textarea maxLength={STORY_LIMIT} rows={9} value={note} onChange={e=>Note(e.target.value)}/></label><small>{note.length}/{STORY_LIMIT} · {l("存档单篇正文上限；超长文章可先精简。","本文の保存上限。長い文章は短く編集してください。")}</small>
    <label>{l("日文版本（可选）","日本語版（任意）")}<textarea maxLength={STORY_LIMIT} rows={5} value={jNote} onChange={e=>JNote(e.target.value)}/></label>
    {changed&&<p role="alert">{l("记录已在其他地方改变，请保留草稿并关闭后重新读取。","別の場所で更新されました。下書きを控えて再読み込みしてください。")}</p>}
    <button type="button" className="gold" onClick={confirm} disabled={blocked||collision||changed||!pending||submitting}>{submitting?l("保存中…","保存中…"):l("确认保存（不发经验）","確認して保存（EXPなし）")}</button>
    <button type="button" className="line" disabled={submitting} onClick={()=>{if((note.trim()!==(stored?.note?.trim()||"")||jNote.trim()!==(stored?.jNote?.trim()||""))&&!window.confirm(l("放弃未保存草稿？","未保存の下書きを破棄しますか？")))return;Edit(false)}}>{l("取消","取消")}</button>
   </>}
   {collision&&<p role="alert">{l("年度故事编号冲突，未覆盖原记录。","記録IDが競合しています。上書きしません。")}</p>}
  </details>
  <details className="panel"><summary>{l("社媒故事画报（4:5）","SNS物語カード（4:5）")}</summary>
   <small>{l("默认不选择任何私人内容；勾选后仅在本机生成，先核对预览再保存图片。不包含金额、照片或备注，除非你亲自选中故事或含有这些内容的标题。","初期状態は未選択。端末内で生成し、確認後に保存。選択した物語・見出しに含む場合を除き金額・写真・メモは出力しません。")}</small>
   <small className="annualStorySelectionCount" role="status" aria-live="polite">{l("已选 "+selectedCount+" 项","選択中 "+selectedCount+" 件")}</small>
   {rows.map(r=><button type="button" className="annualStoryChoice" aria-pressed={selected.has(r.key)} key={r.key} onClick={()=>toggle(r.key)}><span className="annualStoryMark" aria-hidden="true">{selected.has(r.key)?"✓":""}</span><span className="annualStoryChoiceText">{r.day.slice(5)}　{r.title}</span></button>)}
   {stored&&<button type="button" className="annualStoryChoice" aria-pressed={includeStory} onClick={()=>{cancelCover();IncludeStory(v=>!v);Preview(null)}}><span className="annualStoryMark" aria-hidden="true">{includeStory?"✓":""}</span><span className="annualStoryChoiceText">{l("包含已保存的年度故事全文（可能含私人信息）","保存した物語全文を含む（個人情報に注意）")}</span></button>}
   <button type="button" className="add" disabled={!lines.length} onClick={draw}>{l("生成选中内容的图片预览","選択内容の画像プレビュー")}</button>
   {single&&<button className="add" type="button" disabled={coverBusy} onClick={()=>void drawMilestone()}>{coverBusy?l("画报生成中…","作成中…"):l("生成里程碑插画画报","節目のイラストカードを作成")}</button>}
   {selectedCount>0&&!pages.length&&<button type="button" className="line" onClick={clearChoices}>{l("清除选择","選択を解除")}</button>}
   {pages.map((url,i)=><div className="annualStoryExport" key={i}><SiteImage unoptimized src={url} width={CARD_WIDTH} height={CARD_HEIGHT} alt={l("画报第 "+(i+1)+" 张","カード "+(i+1)+" 枚目")} className="vPreview" style={{height:"auto"}}/><a className="line" download={fileName(i)} href={url}>{l("保存 PNG","PNG保存")} · {i+1}/{pages.length}</a><button type="button" className="line" onClick={()=>share(i)}>{l("分享此图","この画像を共有")}</button></div>)}
   {!!pages.length&&<small>{l("若下载不生效，可尝试长按预览图片保存，或使用系统分享。","保存できない場合は画像を長押し、または共有をお試しください。")}</small>}{!!pages.length&&<button type="button" className="line" onClick={clearChoices}>{l("清除预览与选项","プレビューと選択を解除")}</button>}
  </details>
  {message&&<p role="status">{message}</p>}
 </section>
}
