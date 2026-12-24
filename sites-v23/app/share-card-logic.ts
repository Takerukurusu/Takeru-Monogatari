// 6.5 progress share card: whitelist only. No amounts, notes, ids or record strings.
export type ProgressCard={lv:number,exp:number,progress:number,need:number,title:string,chapter:string,date:string,done:number}
const int=(v:number,max:number)=>Number.isSafeInteger(v)&&v>=0?Math.min(v,max):0
const clean=(v:string)=>String(v??"").replace(/[\u0000-\u001f\u007f]/g,"").trim().slice(0,40)
export function progressCard(input:{lv:number,exp:number,progress:number,need:number,title:string,chapter:string,date:string,done:number}):ProgressCard{
 const need=Math.max(1,int(input.need,999999))
 return {lv:Math.max(1,int(input.lv,999)),exp:int(input.exp,99999999),
  progress:Math.min(int(input.progress,999999),need),need,
  title:clean(input.title),chapter:clean(input.chapter),
  date:/^\d{4}-\d{2}-\d{2}$/.test(input.date)?input.date:"",done:int(input.done,99999)}
}
export function cardFileName(c:ProgressCard){return "Takeru-Lv"+c.lv+(c.date?"-"+c.date:"")+".png"}
