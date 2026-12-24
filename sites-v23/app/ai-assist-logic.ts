// 6.5 AI assist (rule/template only, zero cost, no external API).
// Drafts never settle or save by themselves: the owner confirms first.
// Consolidated from PR #155 (UI wiring) + PR #156 (dedupe, filler trim,
// settlement guard); #155 is the single candidate line, #156 not merged.
export type DraftTask={title:string;due:string;xp:number}
export function addDays(day:string,n:number):string{const d=new Date(day+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
export function splitGoal(text:string,today:string,xp=30):DraftTask[]{
 const clean=text.replace(/\s+/g," ").trim().slice(0,400)
 if(!clean)return[]
 const parts=clean.split(/[。；;、，,\n]|然后|接着|之后|还有|另外|and then/i)
  .map(s=>s.trim().replace(/^(我要|我想|帮我|请帮我|请|记得|今天|明天)\s*/u,"").trim())
  .filter(s=>s.length>=2)
 const seen=new Set<string>()
 const items=(parts.length?parts:[clean]).filter(s=>{const k=s.toLowerCase().replace(/\s+/g,"");if(seen.has(k))return false;seen.add(k);return true}).slice(0,7)
 // Draft EXP caps at B (80): bigger ranks stay a deliberate owner decision.
 return items.map((title,i)=>({title:title.slice(0,80),due:addDays(today,i),xp:[10,30,80].includes(xp)?xp:30}))
}
// Settlement guard: EXP settles only after the owner confirms actual
// completion, and never twice for the same draft.
export function canSettle(ownerConfirmedDone:boolean,alreadySettled:boolean):boolean{
 return ownerConfirmedDone===true&&!alreadySettled
}
export function chapterDraft(done:string[],today:string,ja=false):string{
 const seen=new Set<string>()
 const items=done.map(s=>s.trim()).filter(s=>{if(!s||seen.has(s))return false;seen.add(s);return true}).slice(0,8)
 if(!items.length)return ja?"今日の記録はまだない。完了したクエストから章の下書きを作れる。":"今天还没有完成记录。完成任务后，这里可以生成章节草案。"
 const list=items.map((s,i)=>`${i+1}. ${s}`).join("\n")
 return ja?`【${today}】\n今日、猛は一歩ずつ進んだ。\n${list}\n小さな達成が積み重なり、物語は続く。次の一手は、明日の自分が決める。`
 :`【${today}】\n今天，来栖一步一步向前走。\n${list}\n小小的达成累积起来，故事继续。下一步，由明天的自己决定。`
}
export function speechSupported(w:unknown):boolean{const o=w as Record<string,unknown>|null;return!!o&&(typeof o.SpeechRecognition==="function"||typeof o.webkitSpeechRecognition==="function")}
// Draft validation before owner confirmation: real calendar date, not in
// the past, non-empty title, whitelisted EXP. Invalid drafts never save.
export function validDraft(d:DraftTask,today:string):boolean{
 if(!d.title.trim()||d.title.trim().length>80)return false
 if(![10,30,80].includes(d.xp))return false
 if(!/^\d{4}-\d{2}-\d{2}$/.test(d.due)||d.due<today)return false
 const dt=new Date(d.due+"T12:00:00Z")
 return !Number.isNaN(dt.getTime())&&dt.toISOString().slice(0,10)===d.due
}
export function draftsValid(ds:DraftTask[],today:string):boolean{
 if(!ds.length||!ds.every(d=>validDraft(d,today)))return false
 // Edited drafts must not duplicate the same title on the same due date.
 const seen=new Set<string>()
 return ds.every(d=>{const k=d.title.trim().toLowerCase().replace(/\s+/g,"")+"|"+d.due;if(seen.has(k))return false;seen.add(k);return true})
}
// Idempotency after a lost response: drafts keep the stable id assigned at
// creation; on retry, ids already present in the refreshed journal are
// dropped instead of being written again under a fresh id.
export function pendingDrafts<T extends {id:string}>(ds:T[],existingIds:string[]):T[]{
 const existing=new Set(existingIds)
 return ds.filter(d=>!existing.has(d.id))
}
