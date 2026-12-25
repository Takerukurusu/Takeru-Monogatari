import {isBudgetRecord,validBudgetRecord} from "./practical-logic"
import {safeText} from "./safe-text"
import {env} from "cloudflare:workers"
import {z} from "zod"
const date=z.union([z.literal(""),z.string().date()])
const safe=z.string().max(1400).refine(safeText)
const title=z.string().trim().min(1).max(80).refine(safeText)
import {getDb} from "../db"
import {events,backups} from "../db/schema"
import {eq,and,gt,desc} from "drizzle-orm"
import {blank,spent,restore,hash,recurring,tokyo,rewind,effective,fixtureBaseline,school,supportedBackupFormat} from "./data"
import type {EventRow,Task,Baseline} from "./data"
export const schema=z.object({id:z.string().regex(/^[a-z0-9-]{1,50}$/),title,cat:z.number().int().min(0).max(7),status:z.number().int().min(0).max(3),action:z.number().int().min(0).max(2),date,due:date,next:safe,note:safe,arch:z.boolean(),code:safe.and(z.string().max(50)),kind:z.number().int().min(0).max(7),xp:z.number().refine(n=>[0,10,30,80,200,500,2000].includes(n)),section:z.number().int().min(0).max(16),period:date,km:z.number().int().min(0).max(999999),cost:z.number().int().min(0).max(99999999),litres:z.number().min(0).max(100),full:z.boolean(),jTitle:safe,jNext:safe,jNote:safe,priority:z.boolean(),prerequisiteId:z.union([z.literal(""),z.string().regex(/^[a-z0-9-]{1,50}$/)]).optional()})
async function putSnapshot(owner:string,snap:EventRow[]){
 const key=owner+"/snapshots/"+await hash(snap)
 if(!env.BUCKET)throw Error("storage")
 try{if(!await env.BUCKET.head(key))await env.BUCKET.put(key,JSON.stringify(snap))}catch{throw Error("storage")}
 return key
}
async function getSnapshot(owner:string,key:string){
 if(!key.startsWith(owner+"/snapshots/"))throw Error("storage")
 const obj=await env.BUCKET?.get(key)
 if(!obj)throw Error("storage")
 const snap=await obj.json<EventRow[]>()
 if(key!==owner+"/snapshots/"+await hash(snap))throw Error("storage")
 return snap
}
let tablesReady:Promise<void>|undefined
async function ensureTables(){
 if((env as unknown as { MOU_BACKUP_MODE?: string }).MOU_BACKUP_MODE!=="1")return
 if(!env.DB)throw Error("storage")
 tablesReady??=env.DB.batch([
  env.DB.prepare("CREATE TABLE IF NOT EXISTS events (owner text NOT NULL, rev integer NOT NULL, stamp text NOT NULL, body text NOT NULL, PRIMARY KEY(owner, rev))"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS backups (owner text NOT NULL, day text NOT NULL, rev integer NOT NULL, body text NOT NULL, PRIMARY KEY(owner, day))"),
 ]).then(()=>undefined).catch(()=>{tablesReady=undefined;throw Error("storage")})
 await tablesReady
}
export async function read(owner:string,after=0):Promise<EventRow[]>{
 await ensureTables()
 const rows=await getDb().select().from(events).where(and(eq(events.owner,owner),gt(events.rev,after))).orderBy(events.rev)
 const log:EventRow[]=[]
 const cache=new Map<string,EventRow[]>()
 for(const e of rows){
 if(e.rev!==after+log.length+1)throw Error("storage")
 const {award,snap,snapshotKey,...task}=JSON.parse(e.body)
 if(snapshotKey&&!cache.has(snapshotKey))cache.set(snapshotKey,await getSnapshot(owner,snapshotKey))
 const state=snapshotKey?cache.get(snapshotKey):snap
 log.push({task,stamp:e.stamp,award,...(state?{snap:state}:{})})
 }
 return log
}
export async function write(owner:string,rev:number,changes:Partial<Task>[],settle:boolean,base:Baseline=fixtureBaseline){
 const log=await read(owner);if(log.length!==rev)throw Error("conflict")
 if(!Array.isArray(changes)||!changes.length||changes.length>60)throw Error("invalid")
 const {all,paid,sp}=restore(log,tokyo(),base),seen=new Set<string>(),stamp=new Date().toISOString()
 for(const patch of [...changes]){
 const old=all.find(t=>t.id===patch.id)
 if(old?.section===7&&all.some(t=>t.id==="linked-"+old.id&&t.code!=="detached")&&!changes.some(t=>t.id==="linked-"+old.id)){
 const v={...old,...patch};changes.push({id:"linked-"+old.id,date:v.date,cost:v.cost,arch:!v.cost,note:v.title})
 }}
 const values=changes.map((patch,i)=>{
 const old=all.find(t=>t.id===patch.id)
 const task=schema.parse({...blank,...old,...patch,id:patch.id||crypto.randomUUID()})
 if(old) for(const [src,j] of [["title","jTitle"],["next","jNext"],["note","jNote"]] as const)if(old[src]!==task[src]&&task[j]===old[j])task[j]=""
 if(task.id==="r2-0")throw Error("historical")
 if(task.id==="sync-check"&&(task.section!==9||changes.length!==1||task.date!==tokyo()||settle))throw Error("receipt")
 if(task.id==="sp-plan"&&(!/^([0-9]{1,3},){8}[0-9]{1,3}$/.test(task.note)||spent(task).reduce((a,b)=>a+b,0)>sp))throw Error("invalid")
 if(task.section===7&&(!task.date||task.date>tokyo()||task.kind>5||(!task.km&&task.kind<3)||task.kind===2&&task.litres<=0))throw Error("invalid")
 if(seen.has(task.id)||old&&old.section!==task.section||task.id==="r2-0"&&(!/^\d{1,9}$/.test(task.note)||!task.date))throw Error("invalid")
 if(old?.xp)task.xp=old.xp; if(old?.code&&!old.section)task.code=old.code
 if(!task.section&&task.code&&all.some(t=>!t.section&&t.id!==task.id&&t.code&&t.code.split(" / ").some(c=>task.code.split(" / ").includes(c))))throw Error("duplicate")
 if(!old)all.push(task)
 seen.add(task.id)
 if(recurring(task,base)){task.period=task.status===2?old?.status===2&&old.period?old.period:tokyo():"";if(task.id==="q8"&&task.status===2&&old?.status!==2&&school(tokyo(),all,base)!==1)throw Error("calendar")}
 validate(task)
 const award=settle&&task.kind!==7&&!task.arch&&!recurring(task,base)&&!task.section&&task.status===2&&!paid.has(task.id)?task.xp:0
 return {owner,rev:rev+i+1,stamp,body:JSON.stringify({...task,award})}
 })
 try{const db=getDb();const [first,...rest]=values.map(v=>db.insert(events).values(v));await db.batch([first,...rest])}catch{if((await read(owner,rev)).length)throw Error("conflict");throw Error("storage")}
 const updated=await read(owner);await checkpoint(owner,updated).catch(()=>{});return updated
}
function validate(t:Task){
 if(t.prerequisiteId&&(t.section!==0||t.prerequisiteId===t.id))throw Error("invalid")
 if(isBudgetRecord(t)&&!validBudgetRecord(t))throw Error("invalid")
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
 await ensureTables()
 const db=getDb(),day=tokyo(),rev=log.length
 const last=await db.select({rev:backups.rev}).from(backups).where(and(eq(backups.owner,owner),eq(backups.day,day))).get()
 if(last)return
 const body=JSON.stringify({snapshotKey:await putSnapshot(owner,effective(log))})
 await db.insert(backups).values({owner,day,rev,body}).onConflictDoNothing()
}
export async function daily(owner:string){
 return getDb().select({day:backups.day,rev:backups.rev}).from(backups).where(eq(backups.owner,owner)).orderBy(desc(backups.day))
}
export async function recover(owner:string,rev:number,op:string,source:unknown,base:Baseline=fixtureBaseline){
 const log=await read(owner)
 if(rev!==log.length)throw Error("conflict")
 let snap:EventRow[],title="版本恢复",jTitle="復元"
 if(op==="undo"){
  snap=rewind(log,base);title="撤销上次经验结算";jTitle="前回の精算を取り消し"
 }else if(op==="version"&&typeof source==="number"&&Number.isInteger(source)&&source>=0&&source<rev&&(!source||log[source-1].stamp!==log[source].stamp)){
  snap=effective(log.slice(0,source));title+=" · REV "+source;jTitle+=" · REV "+source
 }else if(op==="daily"){
  const row=await getDb().select().from(backups).where(and(eq(backups.owner,owner),eq(backups.day,String(source)))).get()
  if(!row)throw Error("invalid")
  const raw=JSON.parse(row.body);snap=Array.isArray(raw)?raw:await getSnapshot(owner,raw.snapshotKey);title+=" · "+row.day;jTitle+=" · "+row.day
 }else if(op==="import"){
  const {data,digest}=source as {data:{format?:string,log?:unknown,exp?:number,lv?:number,records?:unknown[],revision?:number},digest?:string}
  if(!data||!supportedBackupFormat(data.format)||digest!==await hash(data)||!Array.isArray(data.log))throw Error("invalid")
  const map=new Map(base.tasks.map(t=>[t.id,t]))
  snap=(data.log as {task:unknown,stamp:unknown,award?:number}[]).map(e=>{
   const t=schema.parse({...blank,...(e.task as object)}),old=map.get(t.id)
   validate(t)
   if(old&&old.section!==t.section||e.award&&(t.status!==2||e.award!==t.xp||t.section!==0||old?.xp&&t.xp!==old.xp)||t.section===7&&t.kind>5)throw Error("invalid")
   map.set(t.id,t)
   return {task:t,stamp:z.string().datetime().parse(e.stamp),award:e.award||0}
  })
  const result=restore(snap,tokyo(),base)
  if(result.exp!==data.exp||result.lv!==data.lv||result.all.length!==data.records?.length)throw Error("invalid")
  title="导入 JSON · REV "+data.revision;jTitle="読込 · REV "+data.revision
 }else throw Error("invalid")
 if(spent(restore(snap,tokyo(),base).all.find(x=>x.id==="sp-plan")).reduce((a,b)=>a+b,0)>restore(snap,tokyo(),base).sp)throw Error("sp")
 await checkpoint(owner,log)
 const stamp=new Date().toISOString()
 const body=JSON.stringify({...blank,id:"restore-"+(rev+1),section:14,title,jTitle,note:"EXP "+restore(log,tokyo(),base).exp+" → "+restore(snap,tokyo(),base).exp,date:tokyo(),snapshotKey:await putSnapshot(owner,snap)})

 const res=await getDb().insert(events).values({owner,rev:rev+1,stamp,body}).onConflictDoNothing().returning({rev:events.rev})
 if(!res.length)throw Error("conflict")
 const a=await read(owner);await checkpoint(owner,a).catch(()=>{});return a
}
