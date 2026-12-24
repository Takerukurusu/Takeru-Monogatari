// 6.5 progress share card: whitelist only. No amounts, notes, ids
// or record strings. Title text comes from an editable record, so
// it is included only when the user explicitly opts in; chapter
// only as a strict CHAPTER nn code. Dates must be real calendar
// dates, not just date-shaped strings.
export type ProgressCard={lv:number,exp:number,progress:number,need:number,title:string,chapter:string,date:string,done:number}
const int=(v:number,max:number)=>Number.isSafeInteger(v)&&v>=0?Math.min(v,max):0
const clean=(v:string)=>String(v??"").replace(/[\u0000-\u001f\u007f]/g,"").trim().slice(0,40)
const realDate=(v:string)=>{
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v??"")
 if(!m)return ""
 const y=+m[1],mo=+m[2],d=+m[3]
 if(y<1970||y>2100||mo<1||mo>12||d<1||d>31)return ""
 const t=new Date(Date.UTC(y,mo-1,d))
 return t.getUTCFullYear()===y&&t.getUTCMonth()===mo-1&&t.getUTCDate()===d?v:""
}
const chapterCode=(v:string)=>{
 const m=/^CHAPTER (\d{1,3})$/i.exec(String(v??"").trim())
 return m?"CHAPTER "+m[1].padStart(2,"0"):""
}
export function progressCard(input:{lv:number,exp:number,progress:number,need:number,title:string,chapter:string,date:string,done:number,includeTitle?:boolean}):ProgressCard{
 const need=Math.max(1,int(input.need,999999))
 return {lv:Math.max(1,int(input.lv,999)),exp:int(input.exp,99999999),
  progress:Math.min(int(input.progress,999999),need),need,
  title:input.includeTitle===true?clean(input.title):"",
  chapter:chapterCode(input.chapter),
  date:realDate(input.date),done:int(input.done,99999)}
}
export function cardFileName(c:ProgressCard){return "Takeru-Lv"+c.lv+(c.date?"-"+c.date:"")+".png"}
