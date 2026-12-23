// 6.5 AI assist (rule/template only, zero cost, no external API).
// Drafts never settle or save by themselves: the owner confirms first.
export type DraftTask={title:string;due:string;xp:number}
export function addDays(day:string,n:number):string{const d=new Date(day+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
export function splitGoal(text:string,today:string,xp=30):DraftTask[]{
 const clean=text.replace(/\s+/g," ").trim().slice(0,400)
 if(!clean)return[]
 const parts=clean.split(/[。；;、，,\n]|然后|接着|之后|and then/i).map(s=>s.trim()).filter(s=>s.length>=2)
 const items=(parts.length?parts:[clean]).slice(0,7)
 return items.map((title,i)=>({title:title.slice(0,80),due:addDays(today,i),xp:[10,30,80,200].includes(xp)?xp:30}))
}
export function chapterDraft(done:string[],today:string,ja=false):string{
 const items=done.map(s=>s.trim()).filter(Boolean).slice(0,8)
 if(!items.length)return ja?"今日の記録はまだない。完了したクエストから章の下書きを作れる。":"今天还没有完成记录。完成任务后，这里可以生成章节草案。"
 const list=items.map((s,i)=>`${i+1}. ${s}`).join("\n")
 return ja?`【${today}】\n今日、猛は一歩ずつ進んだ。\n${list}\n小さな達成が積み重なり、物語は続く。次の一手は、明日の自分が決める。`
 :`【${today}】\n今天，来栖一步一步向前走。\n${list}\n小小的达成累积起来，故事继续。下一步，由明天的自己决定。`
}
export function speechSupported(w:unknown):boolean{const o=w as Record<string,unknown>|null;return!!o&&(typeof o.SpeechRecognition==="function"||typeof o.webkitSpeechRecognition==="function")}
