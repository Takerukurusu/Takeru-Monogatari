import "./server-profile"
import {env} from "cloudflare:workers"
import {z} from "zod"
const date=z.union([z.literal(""),z.string().date()])
const safe=z.string().max(1400).refine(v=>!/(?:\d[ -]*){10}|[a-z]{2}\d{8}[a-z]{2}|\b[a-z]\d{8}\b|\b[a-z]{2}\d{7}\b|(?:密码|口令|暗証番号|PIN码?|银行卡号|個人番号|my number)\s*[:：=是]/i.test(v.normalize("NFKC")))
import {getDb} from "../db"
import {events,backups} from "../db/schema"
import {eq,and,gt,desc} from "drizzle-orm"
import {blank,spent,restore,hash,recurring,tokyo,rewind,effective,seed,school,EventRow,Task} from "./data"
const schema=z.object({id:z.string().regex(/^[a-z0-9-]{1,50}$/),title:safe.and(z.string().trim().min(1).max(80)),cat:z.number().int().min(0).max(7),status:z.number().int().min(0).max(3),action:z.number().int().min(0).max(2),date,due:date,next:safe,note:safe,arch:z.boolean(),code:safe.and(z.string().max(50)),kind:z.number().int().min(0).max(7),xp:z.number().refine(n=>[0,10,30,80,200,500,2000].includes(n)),section:z.number().int().min(0).max(16),period:date,km:z.number().int().min(0).max(999999),cost:z.number().int().min(0).max(99999999),litres:z.number().min(0).max(100),full:z.boolean(),jTitle:safe,jNext:safe,jNote:safe,priority:z.boolean()})
async function putSnapshot(owner:string,snap:EventRow[]){
 const key=owner+"/snapshots/"+await hash(snap)
 if(!env.BUCKET)throw Error("storage")
 try{
  if(!await env.BUCKET.head(key))await env.BUCKET.put(key,JSON.stringify(snap))
  // Do not publish a D1 pointer until the object can be read and verified.
  await getSnapshot(owner,key)
 }catch{throw Error("storage")}
 return key
}
async function getSnapshot(owner:string,key:string){
 if(!key.startsWith(owner+"/snapshots/"))throw Error("storage")
 const obj=await env.BUCKET?.get(key).catch(()=>null)
 if(!obj)throw Error("storage")
 const snap=await obj.json<EventRow[]>().catch(()=>null)
 if(!Array.isArray(snap))throw Error("storage")
 if(key!==owner+"/snapshots/"+await hash(snap))throw Error("storage")
 return snap
}
export async function read(owner:string,after=0):Promise<EventRow[]>{
 try{
 const db=getDb()
 const rows=await db.select().from(events).where(and(eq(events.owner,owner),gt(events.rev,after))).orderBy(events.rev)
 // An empty delta is only valid if the requested revision exists.
 if(after>0&&!rows.length&&!await db.select({rev:events.rev}).from(events).where(and(eq(events.owner,owner),eq(events.rev,after))).get())throw Error("storage")
 const log:EventRow[]=[]
 const cache=new Map<string,EventRow[]>()
 for(const e of rows){
 if(e.rev!==after+log.length+1)throw Error("storage")
 const {award,snap,snapshotKey,beforeSnapshotKey,...task}=JSON.parse(e.body)
 if(snapshotKey&&!cache.has(snapshotKey))cache.set(snapshotKey,await getSnapshot(owner,snapshotKey))
 const state=snapshotKey?cache.get(snapshotKey):snap
 log.push({task,stamp:e.stamp,award,...(state?{snap:state}:{}),...(task.section===14&&typeof beforeSnapshotKey==="string"?{protected:true}:{})})
 }
 return log
 }catch{throw Error("storage")}
}
export async function write(owner:string,rev:number,changes:Partial<Task>[],settle:boolean){
 const log=await read(owner);if(log.length!==rev)throw Error("conflict")
 if(!Array.isArray(changes)||!changes.length||changes.length>60||changes.some(p=>!p||typeof p!=="object"||Array.isArray(p)))throw Error("invalid")
 // Keep caller-owned inputs immutable; generated linked entries are local.
 changes=[...changes]
 const {all,paid,sp}=restore(log),seen=new Set<string>(),stamp=new Date().toISOString()
 const byId=new Map(all.map(t=>[t.id,t]))
 for(const patch of [...changes]){
 const old=patch.id?byId.get(patch.id):undefined
 if(old?.section===7&&byId.has("linked-"+old.id)&&byId.get("linked-"+old.id)?.code!=="detached"&&!changes.some(t=>t.id==="linked-"+old.id)){
 const v={...old,...patch};changes.push({id:"linked-"+old.id,date:v.date,cost:v.cost,arch:!v.cost,note:v.title})
 }}
 const values=changes.map((patch,i)=>{
 const old=patch.id?byId.get(patch.id):undefined
 const task=schema.parse({...blank,...old,...patch,id:patch.id||crypto.randomUUID()})
 if(old) for(const [src,j] of [["title","jTitle"],["next","jNext"],["note","jNote"]] as const)if(old[src]!==task[src]&&task[j]===old[j])task[j]=""
 if(task.id==="r2-0")throw Error("historical")
 if(task.id==="sync-check"&&(task.section!==9||changes.length!==1||task.date!==tokyo()||settle))throw Error("receipt")
 if(task.id==="sp-plan"&&(!/^([0-9]{1,3},){8}[0-9]{1,3}$/.test(task.note)||spent(task).reduce((a,b)=>a+b,0)>sp))throw Error("invalid")
 if(task.section===7&&(!task.date||task.date>tokyo()||task.kind>5||(!task.km&&task.kind<3)||task.kind===2&&task.litres<=0))throw Error("invalid")
 if(seen.has(task.id)||old&&old.section!==task.section||task.id==="r2-0"&&(!/^\d{1,9}$/.test(task.note)||!task.date))throw Error("invalid")
 if(old?.xp)task.xp=old.xp; if(old?.code&&!old.section)task.code=old.code
 if(!task.section&&task.code&&all.some(t=>!t.section&&t.id!==task.id&&t.code&&t.code.split(" / ").some(c=>task.code.split(" / ").includes(c))))throw Error("duplicate")
 if(!old){all.push(task);byId.set(task.id,task)}
 seen.add(task.id)
 if(recurring(task)){task.period=task.status===2?old?.status===2&&old.period?old.period:tokyo():"";if(task.id==="q8"&&task.status===2&&old?.status!==2&&school(tokyo(),all)!==1)throw Error("calendar")}
 validate(task)
 const award=settle&&task.kind!==7&&!task.arch&&!recurring(task)&&!task.section&&task.status===2&&!paid.has(task.id)?task.xp:0
 return {owner,rev:rev+i+1,stamp,body:JSON.stringify({...task,award})}
 })
 try{const db=getDb();const [first,...rest]=values.map(v=>db.insert(events).values(v));await db.batch([first,...rest])}catch{if((await read(owner,rev)).length)throw Error("conflict");throw Error("storage")}
 const updated=await read(owner);await checkpoint(owner,updated).catch(()=>{});return updated
}
function validate(t:Task){
 if(t.section===14)throw Error("reserved")
 if(t.section>=10&&!t.date)throw Error("date")
 if(t.section===11&&t.id!=="maint-"+t.kind||t.section===13&&(t.kind>2||t.id!=="cal-"+t.date))throw Error("key")
 if(t.section===10&&t.kind<6&&t.id!=="bal-"+t.kind+"-"+t.date)throw Error("key")
 if(t.section===12&&!t.next)throw Error("contact")
 if(t.section===11&&t.kind>6)throw Error("kind")
 if(t.id==="r2-8"&&t.next&&!/^\d{1,2}(,\d{1,2}){0,46}$/.test(t.next))throw Error("region")
 if(t.id==="sp-plan"&&!/^([0-9]{1,3},){8}[0-9]{1,3}$/.test(t.note))throw Error("sp")
}
export async function checkpoint(owner:string,log:EventRow[]){
 const db=getDb(),day=tokyo(),rev=log.length
 const last=await db.select({rev:backups.rev}).from(backups).where(and(eq(backups.owner,owner),eq(backups.day,day))).get()
 if(last){await verifyDay(owner,day);return day}
 const snapshotKey=await putSnapshot(owner,effective(log))
 // Backward readable. Binds the row to its immutable object against accidental swaps.
 const body=JSON.stringify({snapshotKey,version:2,check:await hash([owner,day,rev,snapshotKey])})
 await db.insert(backups).values({owner,day,rev,body}).onConflictDoNothing()
 // Verify the actual daily winner, including a concurrent insert.
 await verifyDay(owner,day)
 return day
}
export async function daily(owner:string){
 return getDb().select({day:backups.day,rev:backups.rev}).from(backups).where(eq(backups.owner,owner)).orderBy(desc(backups.day))
}
export async function verifyDay(owner:string,day:string){
 const row=await getDb().select().from(backups).where(and(eq(backups.owner,owner),eq(backups.day,day))).get()
 if(!row)throw Error("storage")
 try{
  if(row.owner!==owner||row.day!==day||!Number.isSafeInteger(row.rev)||row.rev<0)throw Error()
  const raw=JSON.parse(row.body)
  if(!Array.isArray(raw)){
   if(!raw||typeof raw.snapshotKey!=="string")throw Error()
   if("version" in raw||"check" in raw){
    if(raw.version!==2||raw.check!==await hash([owner,day,row.rev,raw.snapshotKey]))throw Error()
   }
  }
  const snap=Array.isArray(raw)?raw:await getSnapshot(owner,raw.snapshotKey)
  // Semantic check: a structurally valid but corrupt snapshot must not pass.
  const awards=[0,10,30,80,200,500,2000]
  if(!snap.every(e=>e?.snap===undefined&&typeof e?.task?.id==="string"&&/^[a-z0-9-]{1,50}$/.test(e.task.id)
   &&typeof e.stamp==="string"&&!Number.isNaN(Date.parse(e.stamp))
   &&(e.award===undefined||awards.includes(e.award))
   &&(e.task.status===undefined||Number.isInteger(e.task.status)&&e.task.status>=0&&e.task.status<=3)
   &&(e.task.kind===undefined||Number.isInteger(e.task.kind)&&e.task.kind>=0&&e.task.kind<=7)
   &&(e.task.section===undefined||Number.isInteger(e.task.section)&&e.task.section>=0&&e.task.section<=16)))throw Error()
  const paid=new Set<string>()
  for(const e of snap)if(e.award){
   if(paid.has(e.task.id))throw Error()
   paid.add(e.task.id)
  }
  return snap as EventRow[]
 }catch{throw Error("storage")}
}
export async function recover(owner:string,rev:number,op:string,source:unknown){
 const log=await read(owner)
 if(rev!==log.length)throw Error("conflict")
 let snap:EventRow[],title="版本恢复",jTitle="復元"
 if(op==="undo"){
  snap=rewind(log);title="撤销上次经验结算";jTitle="前回の精算を取り消し"
 }else if(op==="version"&&Number.isInteger(source)&&(source as number)>=0&&(source as number)<rev&&(!source||log[(source as number)-1].stamp!==log[source as number].stamp)){
  snap=effective(log.slice(0,source as number));title+=" · REV "+source;jTitle+=" · REV "+source
 }else if(op==="protected"){
  if(typeof source!=="number"||!Number.isSafeInteger(source)||source<1||source>rev||!log[source-1]?.protected)throw Error("invalid")
  const row=await getDb().select().from(events).where(and(eq(events.owner,owner),eq(events.rev,source))).get()
  if(!row)throw Error("storage")
  const {beforeSnapshotKey,section}=JSON.parse(row.body)
  if(section!==14||typeof beforeSnapshotKey!=="string")throw Error("storage")
  snap=await getSnapshot(owner,beforeSnapshotKey);title+=" · REV "+(source-1);jTitle+=" · REV "+(source-1)
 }else if(op==="daily"){
  if(typeof source!=="string")throw Error("invalid")
  snap=await verifyDay(owner,source);title+=" · "+source;jTitle+=" · "+source
 }else if(op==="import"){
  const {data,digest}=(source??{}) as {data?:{format?:string,log?:unknown,records?:unknown,exp?:number,lv?:number,sp?:number,revision?:number},digest?:string}
  if(!data||data.format!=="MOU-001/1"||digest!==await hash(data)||!Array.isArray(data.log)||!Array.isArray(data.records)||typeof data.revision!=="number"||!Number.isSafeInteger(data.revision)||data.revision<0)throw Error("invalid")
  const map=new Map(seed.map(t=>[t.id,t])),paid=new Set(seed.filter(t=>!t.section&&t.status===2).map(t=>t.id))
  snap=(data.log as {task:Partial<Task>,award?:number,stamp:string,snap?:unknown}[]).map(e=>{
   if(!e||typeof e!=="object"||!e.task||typeof e.task!=="object"||Array.isArray(e.task)||e.snap!==undefined||e.award!==undefined&&![0,10,30,80,200,500,2000].includes(e.award))throw Error("invalid")
   const t=schema.parse({...blank,...e.task}),old=map.get(t.id)
   validate(t)
   if(old&&old.section!==t.section||e.award&&(t.status!==2||e.award!==t.xp||t.section!==0||t.kind===7||t.arch||recurring(t)||old?.xp&&t.xp!==old.xp)||t.section===7&&t.kind>5)throw Error("invalid")
   if(e.award){if(paid.has(t.id))throw Error("invalid");paid.add(t.id)}
   map.set(t.id,t)
   return {task:t,stamp:z.string().datetime().parse(e.stamp),award:e.award||0}
  })
  const result=restore(snap)
  if(result.exp!==data.exp||result.lv!==data.lv||result.sp!==data.sp||result.all.length!==data.records.length)throw Error("invalid")
  // Records are a day-dependent display projection; IDs must still match the log.
  const ids=new Set(data.records.map(t=>t?.id))
  if(ids.size!==data.records.length||result.all.some(t=>!ids.has(t.id)))throw Error("invalid")
  title="导入 JSON · REV "+data.revision;jTitle="読込 · REV "+data.revision
 }else throw Error("invalid")
 const target=restore(snap),current=restore(log)
 if(spent(target.all.find(x=>x.id==="sp-plan")).reduce((a,b)=>a+b,0)>target.sp)throw Error("sp")
 // A damaged daily backup must not prevent recovery. Protect the actual
 // current revision and publish its pointer in the same restore event.
 await checkpoint(owner,log).catch(()=>{})
 const beforeSnapshotKey=await putSnapshot(owner,effective(log))
 const stamp=new Date().toISOString()
 const body=JSON.stringify({...blank,id:"restore-"+(rev+1),section:14,title,jTitle,note:"EXP "+current.exp+" → "+target.exp,date:tokyo(),snapshotKey:await putSnapshot(owner,snap),beforeSnapshotKey})

 // RETURNING verifies our own row without a second D1 query or a latest-row race.
 let committed
 try{
  const rows=await getDb().insert(events).values({owner,rev:rev+1,stamp,body}).onConflictDoNothing()
   .returning({rev:events.rev,owner:events.owner,stamp:events.stamp,body:events.body})
  committed=rows[0]
 }catch{throw Error("storage")}
 if(!committed)throw Error("conflict")
 if(committed.owner!==owner||committed.rev!==rev+1||committed.stamp!==stamp||committed.body!==body)throw Error("storage")
 const a=await read(owner)
 if(a.length<=rev||!a[rev]?.protected||a[rev].stamp!==stamp)throw Error("storage")
 await checkpoint(owner,a).catch(()=>{});return a
}
