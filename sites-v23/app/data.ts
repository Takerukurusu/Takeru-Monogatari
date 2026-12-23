import type {ProfileDefaults} from "./profile-defaults"
import type {ProfilePresentation} from "./profile-presentation"
export const cats=["在留与行政手续","工作与签证规划","学习与日语训练","家庭与宠物来日","住房与搬家","车辆与保养","财务与预算","升学与长期目标"]
export const states=["未开始","进行中","已完成","待确认"],actions=["无需处理","需办理","需回复"]
export const blank={id:"",title:"",cat:0,status:0,action:1,date:"",due:"",next:"",note:"",arch:false,code:"",kind:0,xp:0,section:0,priority:false,jTitle:"",jNext:"",jNote:"",km:0,cost:0,litres:0,full:false,period:""}
export type Task=typeof blank & { prerequisiteId?: string }
export const groups=["主线","每日","周常","支线","限时","等待触发","规划","已取消"]
export const tabs=["任务","角色","资产","成就","履历","关系","创作","车库","培养","同步","财务","保养节点","互动","校历","存档操作","回忆录","车库档案"]
// Public source fixture only. Never deploy this as a replacement for a private Sites seed.
// These neutral generated examples are deliberately unrelated to any real person's records.
export const PUBLIC_FIXTURE_XP = 150
export const PUBLIC_FIXTURE_DATE = "2035-01-01"
const sampleTasks:Task[]=Array.from({length:22},(_,i)=>({...blank,
 id:"s"+i,code:"DEMO-S"+i,title:"示例任务 "+(i+1),jTitle:"架空タスク "+(i+1),
 cat:i%8,kind:0,status:i===0?2:0,action:i===0?0:1,
 xp:i===0?50:0,date:i===0?PUBLIC_FIXTURE_DATE:"",note:"虚构示例",jNote:"架空の例"
}))
const exampleQuests:Task[]=Array.from({length:47},(_,i)=>({...blank,
 id:"q"+i,code:"DEMO-Q"+i,title:"示例委托 "+(i+1),jTitle:"架空依頼 "+(i+1),
 cat:i%8,kind:0,note:"虚构示例",jNote:"架空の例"
}))
// Preserve legacy UI structural IDs; no personal record values or completion statuses.
const profileSections:Task[]=Object.entries({1:7,2:12,3:6,4:9,5:10,6:4}).flatMap(([key,count])=>
 Array.from({length:count},(_,i)=>({...blank,id:"r"+key+"-"+i,section:Number(key),
 title:"示例项目 "+key+"-"+i,jTitle:"架空項目 "+key+"-"+i,action:0,
 note:"虚构示例",jNote:"架空の例"})))
const notes:Record<string,string>={"r1-0":"虚构玩家｜示例","r1-1":Array(9).fill("C").join("｜"),
 "r1-3":"示例章节","r2-0":"0","r2-8":"0 / 47","r6-0":"0 / 12",
 "r6-1":"示例音轨"}
for(const t of profileSections){if(notes[t.id]!==undefined){t.note=notes[t.id];t.jNote=notes[t.id]}}
export const seed:Task[]=[...sampleTasks,...exampleQuests,...profileSections]
// AS-01 isolation seam: the baseline (seed tasks + starting EXP) is injectable so a
// private deployment can serve its real baseline only through the owner-gated API
// and inject it at runtime, instead of compiling it into the static client bundle.
// The default is the public fixture, so existing callers keep identical behavior.
// Optional independent Japanese translations keyed by task ID. A private
// deployment may deliver this table only inside the owner-gated baseline so
// legacy translations stay out of the task records themselves; the public
// fixture omits it and behavior is unchanged.
export type JaTranslation={jTitle?:string,jNext?:string,jNote?:string}
export type Baseline={tasks:Task[],xp:number,jaTranslations?:Record<string,JaTranslation>,profileDefaults?:ProfileDefaults,profilePresentation?:ProfilePresentation}
export const fixtureBaseline:Baseline={tasks:seed,xp:PUBLIC_FIXTURE_XP}
export type EventRow={task:Task,stamp:string,award?:number,snap?:EventRow[]}
export const tokyo=(stamp=Date.now())=>new Date(stamp+32400000).toISOString().slice(0,10)
export const weekStart=(date:string)=>{const d=new Date(date);d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10)}
export function effective(log:EventRow[]){
 for(let i=log.length-1;i>=0;i--)if(log[i].snap)return [...log[i].snap!,...log.slice(i+1)]
 return log
}
export function school(date:string,all:Task[],base:Baseline=fixtureBaseline){
 const override=all.find(t=>t.id==="cal-"+date&&!t.arch)
 if(override)return override.kind
 const policy=base.profileDefaults?.school
 if(policy){
  if(policy.specialUnknown.includes(date))return 2
  if(date>policy.unknownAfter&&![0,6].includes(new Date(date).getUTCDay()))return 2
  if(date>=policy.breakStart&&date<=policy.breakEnd)return 0
 }
 return [0,6].includes(new Date(date).getUTCDay())?0:1
}
export function recurring(t:Task,base:Baseline=fixtureBaseline){return !t.section&&[1,2].includes(t.kind)&&!base.tasks.some(x=>x.id===t.id&&x.status===2)}
export function restore(log:EventRow[],date=tokyo(),base:Baseline=fixtureBaseline){
 const map=new Map(base.tasks.map(t=>[t.id,t])),paid=new Set(base.tasks.filter(t=>!t.section&&t.status===2).map(t=>t.id))
 let exp=base.xp
 const periods=new Map<string,string>()
 for(const e of effective(log)){
   const t={...blank,...map.get(e.task.id),...e.task}
   if(recurring(t,base)&&t.status===2){
     if(map.get(t.id)?.status!==2||!periods.has(t.id))periods.set(t.id,t.period||tokyo(Date.parse(e.stamp)))
   }else periods.delete(t.id)
   map.set(t.id,t)
   if(e.award&&e.award>0&&!paid.has(t.id)){exp+=e.award;paid.add(t.id)}
 }
 const all=[...map.values()]
 for(const t of all){
   const d=periods.get(t.id)
   if(d&&d<(t.kind===1?date:t.id==="s8"?date.slice(0,7)+"-01":weekStart(date)))map.set(t.id,{...t,status:0,action:1,date:"",due:"",period:""})
 }
 const lv=Math.floor((1+Math.sqrt(1+exp*.08))/2), progress=exp-50*lv*(lv-1)
 return {all:[...map.values()],paid,exp,lv,progress,sp:lv-1}
}
export function lastAward(log:EventRow[]){
 const a=effective(log),e=[...a].reverse().find(x=>x.award&&x.award>0)
 return e?a.filter(x=>x.stamp===e.stamp&&x.award&&x.award>0):[]
}
export function rewind(log:EventRow[],base:Baseline=fixtureBaseline){
 const a=effective(log),items=lastAward(log)
 if(!items.length)throw Error("empty")
 const prior=restore(a.slice(0,a.indexOf(items[0])),tokyo(),base),affected=new Set(items.map(e=>e.task.id))
 const out=a.map(e=>{
   if(!affected.has(e.task.id)||e.stamp<items[0].stamp||e.stamp!==items[0].stamp&&e.task.status!==2)return e
   const old=prior.all.find(x=>x.id===e.task.id)
   return {...e,award:0,task:{...e.task,status:old?.status??0,priority:old?.priority??false,action:old?.action??1}}
 })
 const {all,sp}=restore(out,tokyo(),base)
 if(spent(all.find(t=>t.id==="sp-plan")).reduce((s,n)=>s+n,0)>sp)throw Error("sp")
 return out
}
export const accounts=["示例账户 A","示例账户 B","示例账户 C","示例负债 A","示例负债 B","示例负债 C"]
export const banksJa=["架空口座 A","架空口座 B","架空口座 C","架空負債 A","架空負債 B","架空負債 C"]
export function funds(all:Task[],date=tokyo(),base:Baseline=fixtureBaseline){
 const rows=all.filter(t=>t.section===10&&(!t.arch||t.id.startsWith("linked-")&&t.code!=="detached")&&t.date<=date).sort((a,b)=>a.date.localeCompare(b.date))
 const start=base.profileDefaults?.fundsStart.slice()??[null,null,null,null,null,null] as (number|null)[]
 const dates=base.profileDefaults?.fundsDates.slice()??["","","","","",""]
 for(const t of rows)if(t.kind<6&&t.date>=dates[t.kind]){dates[t.kind]=t.date;start[t.kind]=t.cost}
 const sum=(a:(number|null)[])=>a.reduce<number>((s,b)=>s+(b??0),0)
 const asset=sum(start.slice(0,4)),debt=sum(start.slice(4)),net=start.includes(null)?null:asset-debt
 const cashflow=(month:string)=>[6,7].map(k=>rows.filter(t=>t.kind===k&&t.date.startsWith(month)).reduce((s,t)=>s+t.cost,0))
 return {amounts:start,dates,asset,debt,net,cashflow}
}
export function maintenance(all:Task[],date=tokyo(),base:Baseline=fixtureBaseline){
 const b=bike(all,base),defaults=base.profileDefaults?.maintenance
 const checks=Array.from({length:7},(_,kind)=>{
 const r=all.find(t=>!t.arch&&t.id==="maint-"+kind)
 const service=b.entries.find(t=>t.kind===3&&t.code==="part-"+kind&&t.date<=date&&(!r||t.date>r.date))
 const from=service?service.km:r?.km||(defaults?.from[kind]??0)
 const last=service?.date||r?.date||defaults?.last[kind]||""
 const target=r?r.cost:(defaults?.target[kind]??0),due=r?r.due:kind===6?defaults?.insuranceDue??"":""
 const left=target?target-b.km:null,days=due?(Date.parse(due)-Date.parse(date))/86400000:null
 return {kind,from,last,target,due,left,days,service,alert:left!==null&&left<=200||days!==null&&days<=30}
 })
 return checks
}
export async function hash(data:unknown){
 const h=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(data)))
 return Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,"0")).join("")
}
// Version 2 prevents older importers from silently stripping new optional fields.
export const backupFormat="MOU-001/2"
export const supportedBackupFormat=(value:unknown)=>value==="MOU-001/1"||value===backupFormat
export async function snapshot(log:EventRow[],base:Baseline=fixtureBaseline){
 const s=restore(log,tokyo(),base),data={format:backupFormat,revision:log.length,exp:s.exp,lv:s.lv,sp:s.sp,records:s.all,log:effective(log)}
 return {data,digest:await hash(data)}
}
export const expenses=Array<number>(11).fill(0)
export const expenseNames=["车价","维修保养","防盗","实用装备","外观","工具","骑行装备","保险","燃油","动力改装","登记税费"]
export const expenseJa=["車体","整備","防犯","実用装備","外装","工具","ライディング用品","保険","燃料","性能改造","登録・税金"]
export const garageTypes=["里程","换油和机滤","加油","维修保养","改装","其他支出"]
export const garageJa=["走行距離","オイル・フィルター交換","給油","整備","カスタム","その他の支出"]
export function bike(all:Task[],base:Baseline=fixtureBaseline){
 const entries=all.filter(t=>t.section===7&&!t.arch).sort((a,b)=>b.date.localeCompare(a.date)||b.km-a.km)
 const min=base.profileDefaults?.mileageMinimum
 const latest=entries.filter(t=>min===undefined?t.km>0:t.km>=min).sort((a,b)=>b.km-a.km)[0]
 const km=latest?.km||(base.profileDefaults?.vehicleStartKm??0),oil=Math.max(base.profileDefaults?.vehicleOilKm??0,...entries.filter(t=>t.kind===1).map(t=>t.km)),due=oil+1500
 const totals=(base.profileDefaults?.expenses??expenses).slice()
 all.filter(t=>t.section===7).forEach(t=>totals[[1,1,8,1,9,3][t.kind]]+=t.cost)
 const cost=totals.reduce((s,a)=>s+a,0)
 return {km,date:latest?.date||base.profileDefaults?.vehicleStartDate||"",oil,due,remain:due-km,cost,totals,entries}
}
export function spent(t?:Task){return (t?.note||"0,0,0,0,0,0,0,0,0").split(",").map(Number)}

export function dailyPlan(all:Task[],today=tokyo(),base:Baseline=fixtureBaseline){
 const live=all.filter(t=>!t.section&&!t.arch&&t.status!==2&&t.kind!==7&&(t.id!=="q8"||school(today,all,base)===1))
 const waiting=(id:string)=>live.some(t=>t.id===id&&t.kind===5&&!t.action&&!t.due&&!t.date&&!t.priority)
 const paired=waiting("s1")&&waiting("q6")
 const days=(d:string)=>d?(Date.parse(d)-Date.parse(today))/86400000:Infinity
 const ids=live.filter(t=>days(t.due)<=1||t.kind!==5&&(t.priority&&days(t.date||today)<=0||t.action&&t.date===today)).sort((a,b)=>days(a.due)-days(b.due)||Number(b.priority)-Number(a.priority)||a.id.localeCompare(b.id)).slice(0,3).map(t=>t.id)
 return {ids,paired}
}
export function audit(log:EventRow[],today=tokyo()){
 const rev=log.length,idx=log.map(e=>e.task.id).lastIndexOf("sync-check"),last=log[idx]
 const newer=log.slice(idx+1),changed=new Set(newer.map(e=>e.task.id))
 const reset=newer.some(e=>e.snap)
 return {checkedAt:last?.stamp,checkedRev:idx<0?null:idx,pending:changed.size,reset,current:!!last&&last.task.date===today&&idx===rev-1&&tokyo(Date.parse(last.stamp))===today}
}

export function annualCompletions(log:EventRow[],year:string,base:Baseline=fixtureBaseline){
 const hits=new Map<string,Task>()
 const prev=new Map(base.tasks.map(t=>[t.id,t]))
 for(const t of base.tasks)if(!t.section&&t.status===2&&t.date.startsWith(year))hits.set(t.id,t)
 for(const e of effective(log)){
 const t=e.task,old=prev.get(t.id);prev.set(t.id,t)
 if(t.section||t.kind===7||t.status!==2)continue
 const day=t.period||tokyo(Date.parse(e.stamp))
 if(!day.startsWith(year)||old?.status===2&&(!recurring(t,base)||old.period===t.period))continue
 const key=recurring(t,base)?t.id+"/"+(t.kind===1?day:t.id==="s8"?day.slice(0,7):weekStart(day)):t.id
 hits.set(key,{...t,date:day})
 }
 return [...hits.values()]
}
