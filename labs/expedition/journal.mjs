// Immutable, memory-only lab journal. Hashes detect accidental changes, not authorship.
import {hash,restore} from '../../sites-v23/app/data.ts'
const copy=structuredClone
function check(rows,prior=[]){
 if(!Array.isArray(rows))throw Error('rows')
 const paid=new Set(prior.filter(e=>e.award).map(e=>e.task.id))
 const known=new Map(prior.map(e=>[e.task.id,e.task.section]))
 for(const e of rows){
  const t=e?.task
  if(typeof t?.id!=='string'||!/^mock-[a-z0-9-]+$/.test(t?.id)||typeof t.title!=='string'||typeof e.stamp!=='string'||!Number.isFinite(Date.parse(e.stamp))||e.snap!==undefined||
    ![t.km,t.cost,t.litres,t.xp].every(v=>Number.isFinite(v)&&v>=0)||typeof t.date!=='string'||typeof t.code!=='string'||
    !Number.isInteger(t.section)||t.section<0||t.section>16||t.section===14||![0,1,2,3].includes(t.status)||
    !Number.isInteger(t.kind)||t.kind<0||t.kind>7||typeof t.arch!=='boolean'||![0,10,30,80,200,500,2000].includes(e.award??0)||
    known.has(t.id)&&known.get(t.id)!==t.section)throw Error('invalid fixture')
  known.set(t.id,t.section)
  if(e.award){
   if(paid.has(t.id)||t.status!==2||t.xp!==e.award||t.section||t.arch||[1,2,7].includes(t.kind))throw Error('award')
   paid.add(t.id)
  }
 }
}
export function journal(){
 let frames=[],log=[],generation=0
 const read=()=>({revision:frames.length,rows:copy(log)})
 async function publish(rev,rows,mode,fail){
  const start=generation
  if(rev!==frames.length)throw Error('conflict')
  const batch=copy(rows)
  check(batch,mode==='full'?[]:log)
  if(!batch.length&&mode==='delta')throw Error('empty')
  const body={revision:rev+1,previous:frames.at(-1)?.digest??null,mode,rows:batch}
  const frame={body,digest:await hash(body)}
  if(fail)throw Error('interrupted')
  if(start!==generation)throw Error('conflict')
  log=mode==='full'?batch:log.concat(batch)
  frames.push(frame);generation++
  return read()
 }
 async function recover(archive,{salvage=false}={}){
  const start=generation,items=copy(archive)
  if(items?.format!=='TM-LAB/2'||!Array.isArray(items.frames)||!items.frames.length)throw Error('archive')
  let next=[],accepted=[]
  for(const frame of items.frames){
   try{
    const {body,digest}=frame
    if(body.revision!==accepted.length+1||body.previous!==(accepted.at(-1)?.digest??null)||!['full','delta'].includes(body.mode)||
     (!accepted.length&&body.mode!=='full')||digest!==await hash(body))throw Error('damaged')
    check(body.rows,body.mode==='full'?[]:next)
    next=body.mode==='full'?body.rows:next.concat(body.rows)
    accepted.push(frame)
   }catch{if(!salvage||!accepted.length)throw Error('damaged');break}
  }
  if(!accepted.length)throw Error('no valid frames')
  if(!salvage&&(items.tip!==accepted.at(-1).digest||items.count!==accepted.length))throw Error('incomplete')
  if(start!==generation||frames.length)throw Error('use empty journal')
  frames=accepted;log=next;generation++
  return {...read(),partial:items.count!==accepted.length||items.tip!==accepted.at(-1).digest||accepted.length!==items.frames.length}
 }
 async function migrate(input){
  const {data,digest}=copy(input)
  if(data?.format!=='MOU-001/1'||digest!==await hash(data)||!Number.isSafeInteger(data.revision)||data.revision<0)throw Error('legacy')
  check(data.log)
  const result=restore(data.log)
  if(!Array.isArray(data.records)||data.records.length!==result.all.length||result.exp!==data.exp||result.lv!==data.lv||result.sp!==data.sp)throw Error('projection')
  const ids=new Set(data.records.map(t=>t.id))
  if(result.all.some(t=>!ids.has(t.id)))throw Error('projection')
  return publish(0,data.log,'full')
 }
 return {read,append:(rev,rows,{interrupt=false}={})=>publish(rev,rows,rev?'delta':'full',interrupt),
  checkpoint:rev=>publish(rev,log,'full'),archive:()=>copy({format:'TM-LAB/2',count:frames.length,tip:frames.at(-1)?.digest,frames}),recover,migrate}
}
