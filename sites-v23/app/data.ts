export const cats=["在留与行政手续","工作与签证规划","学习与日语训练","家庭与宠物来日","住房与搬家","车辆与保养","财务与预算","升学与长期目标"]
export const states=["未开始","进行中","已完成","待确认"],actions=["无需处理","需办理","需回复"]
export const blank={id:"",title:"",cat:0,status:0,action:1,date:"",due:"",next:"",note:"",arch:false,code:"",kind:0,xp:0,section:0,priority:false,jTitle:"",jNext:"",jNote:"",km:0,cost:0,litres:0,full:false,period:""}
export type Task=typeof blank
export const groups=["主线","每日","周常","支线","限时","等待触发","规划","已取消"]
export const tabs=["任务","角色","资产","成就","履历","关系","创作","车库","培养","同步","财务","保养节点","互动","校历","存档操作","回忆录","车库档案"]
type Profile=typeof import("./server-profile").profile
let current:Profile|undefined
export let seed:Task[]=[]
export function privateInfo(){
 if(!current)throw Error("Missing private profile")
 return current
}
export function installProfile(value:Profile){
 if(value?.version!==1||!Array.isArray(value.seed)||!value.seed.length||
    !Array.isArray(value.translations)||!Array.isArray(value.expenses)||
    !Array.isArray(value.start)||!Array.isArray(value.dates)||!Number.isSafeInteger(value.initialXp))
   throw Error("Invalid private profile")
 current=value
 seed=value.seed
 expenses=value.expenses
}
export type EventRow={task:Task,stamp:string,award?:number,snap?:EventRow[],protected?:boolean}
export const tokyo=(stamp=Date.now())=>new Date(stamp+32400000).toISOString().slice(0,10)
export const weekStart=(date:string)=>{const d=new Date(date);d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10)}
export function effective(log:EventRow[]){
 for(let i=log.length-1;i>=0;i--)if(log[i].snap)return [...log[i].snap!,...log.slice(i+1)]
 return log
}
export function school(date:string,all:Task[]){
 const override=all.find(t=>t.id==="cal-"+date&&!t.arch)
 if(override)return override.kind
 if(date==="2026-12-24"||date==="2026-12-25")return 2
 if(date>"2027-01-05"&&![0,6].includes(new Date(date).getUTCDay()))return 2
 return date>="2026-12-26"&&date<="2027-01-05"||[0,6].includes(new Date(date).getUTCDay())?0:1
}
export function recurring(t:Task){return !t.section&&[1,2].includes(t.kind)&&!seed.some(x=>x.id===t.id&&x.status===2)}
export function restore(log:EventRow[],date=tokyo()){
 // Cache the seed index on the function object; it only changes on installProfile.
 const cache=restore as unknown as {seedSource?:Task[],seedIndex?:Map<string,Task>,seedPaid?:Set<string>,seedCompleted?:Set<string>}
 if(cache.seedSource!==seed){cache.seedSource=seed;cache.seedIndex=new Map(seed.map(t=>[t.id,t]));cache.seedPaid=new Set(seed.filter(t=>!t.section&&t.status===2).map(t=>t.id));cache.seedCompleted=new Set(seed.filter(t=>t.status===2).map(t=>t.id))}
 const map=new Map(cache.seedIndex),paid=new Set(cache.seedPaid)
 let exp=privateInfo().initialXp
 const periods=new Map<string,string>()
 for(const e of effective(log)){
   const old=map.get(e.task.id),t={...blank,...old,...e.task}
   if(!t.section&&(t.kind===1||t.kind===2)&&!cache.seedCompleted?.has(t.id)&&t.status===2){
     if(old?.status!==2||!periods.has(t.id))periods.set(t.id,t.period||tokyo(Date.parse(e.stamp)))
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
 const a=effective(log);let e:EventRow|undefined
 for(let i=a.length-1;i>=0;i--)if(a[i].award&&a[i].award!>0){e=a[i];break}
 return e?a.filter(x=>x.stamp===e.stamp&&x.award&&x.award>0):[]
}
export function rewind(log:EventRow[]){
 const a=effective(log),items=lastAward(log)
 if(!items.length)throw Error("empty")
 const prior=restore(a.slice(0,a.indexOf(items[0]))),affected=new Set(items.map(e=>e.task.id))
 const out=a.map(e=>{
   if(!affected.has(e.task.id)||e.stamp<items[0].stamp||e.stamp!==items[0].stamp&&e.task.status!==2)return e
   const old=prior.all.find(x=>x.id===e.task.id)
   return {...e,award:0,task:{...e.task,status:old?.status??0,priority:old?.priority??false,action:old?.action??1}}
 })
 const {all,sp}=restore(out)
 if(spent(all.find(t=>t.id==="sp-plan")).reduce((s,n)=>s+n,0)>sp)throw Error("sp")
 return out
}
export const accounts=["ゆうちょ","スルガ銀行","メルペイ","现金","信用卡应付","其他负债"]
export const banksJa=["ゆうちょ","スルガ銀行","メルペイ","現金","カード未払","その他の負債"]
export function funds(all:Task[],date=tokyo()){
 const rows=all.filter(t=>t.section===10&&(!t.arch||t.id.startsWith("linked-")&&t.code!=="detached")&&t.date<=date).sort((a,b)=>a.date.localeCompare(b.date))
 const start=privateInfo().start.slice()
 const dates=privateInfo().dates.slice()
 for(const t of rows)if(t.kind<6&&t.date>=dates[t.kind]){dates[t.kind]=t.date;start[t.kind]=t.cost}
 const sum=(a:(number|null)[])=>a.reduce<number>((s,b)=>s+(b??0),0)
 const asset=sum(start.slice(0,4)),debt=sum(start.slice(4)),net=start.includes(null)?null:asset-debt
 const cashflow=(month:string)=>[6,7].map(k=>rows.filter(t=>t.kind===k&&t.date.startsWith(month)).reduce((s,t)=>s+t.cost,0))
 return {amounts:start,dates,asset,debt,net,cashflow}
}
export function maintenance(all:Task[],date=tokyo()){
 const b=bike(all)
 const checks=Array.from({length:7},(_,kind)=>{
 const r=all.find(t=>!t.arch&&t.id==="maint-"+kind)
 const service=b.entries.find(t=>t.kind===3&&t.code==="part-"+kind&&t.date<=date&&(!r||t.date>r.date))
 const from=service?service.km:r?.km||[12755,12755,0,12625,0,0,0][kind]
 const last=service?.date||r?.date||["2026-09-13","2026-09-13","2026-09-28","2026-09-02","2026-09-28","2026-09-10","2026-09-01"][kind]
 const target=r?r.cost:[16000,21000,0,0,0,0,0][kind],due=r?r.due:kind===6?"2031-09-01":""
 const left=target?target-b.km:null,days=due?(Date.parse(due)-Date.parse(date))/86400000:null
 return {kind,from,last,target,due,left,days,service,alert:left!==null&&left<=200||days!==null&&days<=30}
 })
 return checks
}
export async function hash(data:unknown){
 const h=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(data)))
 return Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,"0")).join("")
}
export async function snapshot(log:EventRow[]){
 const s=restore(log),data={format:"MOU-001/1",revision:log.length,exp:s.exp,lv:s.lv,sp:s.sp,records:s.all,log:effective(log)}
 return {data,digest:await hash(data)}
}
export let expenses:number[]=[]
export const expenseNames=["车价","维修保养","防盗","实用装备","外观","工具","骑行装备","保险","燃油","动力改装","登记税费"]
export const expenseJa=["車体","整備","防犯","実用装備","外装","工具","ライディング用品","保険","燃料","性能改造","登録・税金"]
export const garageTypes=["里程","换油和机滤","加油","维修保养","改装","其他支出"]
export const garageJa=["走行距離","オイル・フィルター交換","給油","整備","カスタム","その他の支出"]
export function bike(all:Task[]){
 const entries=all.filter(t=>t.section===7&&!t.arch).sort((a,b)=>b.date.localeCompare(a.date)||b.km-a.km)
 const latest=entries.filter(t=>t.km>=14302).sort((a,b)=>b.km-a.km)[0]
 const km=latest?.km||14302,oil=Math.max(14234,...entries.filter(t=>t.kind===1).map(t=>t.km)),due=oil+1500
 const totals=expenses.slice()
 all.filter(t=>t.section===7).forEach(t=>totals[[1,1,8,1,9,3][t.kind]]+=t.cost)
 const cost=totals.reduce((s,a)=>s+a,0)
 return {km,date:latest?.date||"2026-12-15",oil,due,remain:due-km,cost,totals,entries}
}
export function spent(t?:Task){return (t?.note||"0,0,0,0,0,0,0,0,0").split(",").map(Number)}

export function dailyPlan(all:Task[],today=tokyo()){
 const live=all.filter(t=>!t.section&&!t.arch&&t.status!==2&&t.kind!==7&&(t.id!=="q8"||school(today,all)===1))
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

export function annualCompletions(log:EventRow[],year:string){
 const hits=new Map<string,Task>()
 const prev=new Map(seed.map(t=>[t.id,t]))
 for(const t of seed)if(!t.section&&t.status===2&&t.date.startsWith(year))hits.set(t.id,t)
 for(const e of effective(log)){
 const t=e.task,old=prev.get(t.id);prev.set(t.id,t)
 if(t.section||t.kind===7||t.status!==2)continue
 const day=t.period||tokyo(Date.parse(e.stamp))
 if(!day.startsWith(year)||old?.status===2&&(!recurring(t)||old.period===t.period))continue
 const key=recurring(t)?t.id+"/"+(t.kind===1?day:t.id==="s8"?day.slice(0,7):weekStart(day)):t.id
 hits.set(key,{...t,date:day})
 }
 return [...hits.values()]
}
