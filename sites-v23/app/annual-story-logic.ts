import {blank,recurring,type Task,type Baseline} from "./data"
import {safeText} from "./safe-text"
export const STORY_LIMIT=1400
export type YearMilestone={key:string,day:string,title:string}
export const annualStoryId=(year:number)=>"annual-story-"+year
const validDay=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d
export function annualMilestones(done:Task[],all:Task[],year:number,today:string,title:(t:Task)=>string,baseline:Baseline):YearMilestone[]{
 const seen=new Set<string>(),out:YearMilestone[]=[]
 const inYear=(d:string)=>validDay(d)&&d.startsWith(year+"-")&&d<=today
 for(const t of [...done,...all.filter(t=>t.section===15&&t.code!=="annual-story")]){
  if(t.arch||!inYear(t.date)||(t.section===0&&(t.status!==2||t.kind===7||recurring(t,baseline)))||![0,15].includes(t.section))continue
  const key=t.section+":"+t.id+":"+t.date
  const label=title(t).trim()
  if(seen.has(key)||!label)continue
  seen.add(key);out.push({key,day:t.date,title:label})
 }
 return out.sort((a,b)=>a.day.localeCompare(b.day)||a.key.localeCompare(b.key))
}
export function currentStory(all:Task[],year:number){
 return all.find(t=>t.id===annualStoryId(year))
}
export function makeStory(year:number,today:string,note:string,jNote:string,current?:Task):Task|null{
 const text=note.trim(),jp=jNote.trim()
 if(!Number.isInteger(year)||year<2000||year>+today.slice(0,4)||!validDay(today)||!text||text.length>STORY_LIMIT||jp.length>STORY_LIMIT||!safeText(text)||!safeText(jp))return null
 const id=annualStoryId(year)
 if(current&&(current.id!==id||current.section!==15||current.code!=="annual-story"||current.next))return null
 if(current&&!current.arch&&current.note===text&&current.jNote===jp)return null
 return {...blank,...current,id,section:15,code:"annual-story",title:year+" · 年度人生物语",jTitle:year+" · 年間人生物語",date:(year===+today.slice(0,4)?today:year+"-12-31"),note:text,jNote:jp,next:"",jNext:"",action:0,status:0,xp:0,arch:false}
}
export function storyDraft(rows:YearMilestone[],year:number,ja:boolean){
 const header=ja?year+"年の歩み（記録に基づく下書き）":year+" 年的足迹（根据记录整理的草稿）"
 const chunks=[header]
 for(const r of rows){
  const next=r.day.slice(5)+" · "+r.title
  if(chunks.join("\n").length+1+next.length>STORY_LIMIT)break
  chunks.push(next)
 }
 return chunks.join("\n")
}
// Share allowlist: only explicitly selected records and the explicitly selected story.
// No note, photo, identifier, balance or raw event is part of the returned payload.
export function chosenShareLines(rows:YearMilestone[],selected:ReadonlySet<string>,includeStory:boolean,story:string):string[]{
 const lines=rows.filter(r=>selected.has(r.key)).map(r=>r.day.slice(5)+"  ·  "+r.title)
 if(includeStory&&story.trim())lines.push(...(lines.length?[""]:[]),...story.trim().split(/\r?\n/))
 return lines
}
// The renderer uses the actual canvas font measurement to paginate without clipping.
// No truncation, no split surrogate pairs, and explicit newline preservation.
export function paginateLines(lines:readonly string[],measure:(s:string)=>number,width:number,pageLines:number):string[][]{
 if(width<=0||pageLines<1||!Number.isInteger(pageLines))return []
 const wrapped:string[]=[]
 for(const raw of lines){
  for(const part of raw.split(/\r?\n/)){
   let line=""
   for(const char of part){
    if(line&&measure(line+char)>width){wrapped.push(line);line=char}
    else line+=char
   }
   wrapped.push(line)
  }
 }
 const pages:string[][]=[]
 for(let i=0;i<wrapped.length;i+=pageLines)pages.push(wrapped.slice(i,i+pageLines))
 return pages
}
