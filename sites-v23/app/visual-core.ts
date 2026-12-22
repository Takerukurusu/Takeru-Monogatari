import type { Task, EventRow } from "./data"

export const ranks=["—","D","C","B","A","S","SS"]
export function ratings(note:string) {
  const fields=note.split("｜")
  return Array.from({length:9},(_,i)=>Math.max(0,ranks.indexOf(fields[i]?.trim().split(/\s+/).at(-1)??"")))
}
const dayMs=86400000
function valid(day:string) {
  return /^\d{4}-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0,10)===day
}
function shift(day:string,n:number) {
  return new Date(Date.parse(day)+dayMs*n).toISOString().slice(0,10)
}

export function challenge(dates:readonly string[], today:string, tasks:Task[]) {
  // A week is Monday through Sunday in the existing Tokyo day convention.
  const start=shift(today,-((new Date(today).getUTCDay()+6)%7))
  const end=shift(start,6)
  const days=new Set(dates.filter(d=>valid(d)&&d<=today))
  const weeks=new Map<string,number>()
  for(const day of days){
    const key=shift(day,-((new Date(day).getUTCDay()+6)%7))
    weeks.set(key,(weeks.get(key)||0)+1)
  }
  const total=weeks.get(start)||0
  let streak=0
  for(let d=total>=3?start:shift(start,-7);(weeks.get(d)||0)>=3;d=shift(d,-7)) streak++
  const suggestions=tasks.filter(t=>!t.section&&!t.arch&&t.status!==2&&t.kind!==7)
    .map(t=>({t,day:[t.due,t.date].filter(valid).sort()[0]}))
    .filter(x=>x.day?x.day<=end:x.t.priority||x.t.kind===1||x.t.kind===2)
    .sort((a,b)=>(a.day||"9999").localeCompare(b.day||"9999")||Number(Boolean(b.t.priority))-Number(Boolean(a.t.priority))||a.t.id.localeCompare(b.t.id))
    .slice(0,3).map(x=>x.t)
  return {start,end,streak,total,suggestions,days:Array.from({length:7},(_,i)=>days.has(shift(start,i)))}
}

export function curve(rows:EventRow[],today:string,tokyo:(t:number)=>string) {
  const buckets=Array.from({length:8},(_,i)=>({end:shift(today,7*(i-7)),xp:0}))
  const start=shift(today,-55)
  for (const e of rows) {
    const award=e.award??0
    if(!Number.isFinite(Date.parse(e.stamp))||!Number.isFinite(award)||award<=0) continue
    const d=tokyo(Date.parse(e.stamp))
    if(d<start||d>today)continue
    buckets[Math.floor((Date.parse(d)-Date.parse(start))/dayMs/7)].xp+=award
  }
  return buckets
}

export function oilGauge(km:number,oil:number,due:number) {
  if(![km,oil,due].every(Number.isFinite)||oil>km||due<=oil) return null
  const left=due-km
  return {left,ratio:Math.max(0,Math.min(1,left/(due-oil))),level:left<=0?"due":left<=200?"soon":"ok"}
}

export function memoryKind(t:Task,awards:Set<string>) {
  return t.section===15&&t.next?"photo":awards.has(t.id)||!t.id?"milestone":t.section===15?"memo":"task"
}
export function paintWeather(month:number,weather:number,code:number|null){
  if(code!==null && ((code>=71&&code<=77)||code===85||code===86))return 4
  if(weather===0&&(month<=2||month===12))return 4
  return weather
}

// Tile cartogram, one cell per prefecture in the order used by prefs / cnPrefs.
export const tiles=[
  [11,1],[10,2],[11,3],[11,4],[10,3],[10,4],[10,5],
  [11,6],[10,6],[9,6],[10,7],[11,8],[10,8],[10,9],
  [9,5],[8,5],[7,5],[6,6],[9,8],[8,7],[7,7],[9,9],[8,9],
  [7,10],[6,8],[5,8],[5,9],[4,8],[6,9],[5,10],
  [3,7],[2,7],[3,8],[2,8],[1,8],[4,11],[4,10],[3,10],[3,11],
  [2,10],[1,10],[1,11],[2,11],[2,12],[2,13],[1,13],[1,15]
]
export function seals(groups:number[][],selected:number[]) {
  const ids=new Set(selected)
  return groups.map(g=>({got:g.filter(id=>ids.has(id)).length,total:g.length}))
}
