// Offline compatibility and fault replay for two pinned app directories.
// Run with Node 24 and no network permissions. Never loads the full application.
import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {stripTypeScriptTypes} from 'node:module'
import {runInNewContext} from 'node:vm'
import {createHash,webcrypto} from 'node:crypto'

const mode=process.argv[4]??'baseline'
assert.ok(['baseline','replay','strict'].includes(mode))
const pins=[
  ['013dc41985a807b0615f6f56c8666ac1160f7ca9cf4d165e02c263da16f17837',
   '95184a7efd361405e0ffe5db7a552072525bd8679660ecf2239bb39e2648568b',
   'bae3f64244960b408e6aba210ea1e715a4ca5fdc60584cd6f5e2d1fc04569041'],
  ['c549f64f372f1143352fdc220079c8ee9723925b96e303ce8ae0e44067b5253f',
   'eb84950ae826ec4e94fd62f96afe1fa1fd01d359e05bfcc922158101a1f1a37a',
   '81166131ce398cc0a00ba85d6dafeafeffbf0f13c5ae60bd870123e260d031db']
]
function slice(s,a,b){
  const start=s.indexOf(a), end=s.indexOf(b,start+1)
  assert.ok(start>=0 && end>start && start===s.lastIndexOf(a))
  return s.slice(start,end)
}
function compile(root,index){
  const [data,portable,vault]=['data.ts','portable.ts','vault.tsx'].map((file,i)=>{
    const bytes=readFileSync(join(root,file))
    if(createHash('sha256').update(bytes).digest('hex')!==pins[index][i])
      throw Error('Input changed: '+file)
    return bytes.toString('utf8')
  })
  // Empty seed and minimal task defaults. Extract functions only, no seed rows or UI.
  const source=[
    'const seed=[],blank={status:0,kind:0,section:0};',
    slice(data,'export const tokyo=', 'export function school('),
    slice(data,'export function recurring(', 'export function lastAward('),
    slice(data,'export async function hash(', 'export const expenses='),
    portable.slice(portable.indexOf('const photoIds=')),
    slice(vault,'const ask=', 'async function download('),
    slice(vault,'async function inspect(', 'async function offline('),
    'globalThis.api={restore,snapshot,pack,unpack,inspect,confirm,hash};'
  ].join('\n').replace(/\bexport /g,'')
  return stripTypeScriptTypes(source)
}
const programs=pins.map((_,i)=>compile(process.argv[i+2],i))
const id=n=>'feedface-beef-4abc-8def-'+String(n).padStart(12,'0')
const bytes=n=>new Blob([Uint8Array.of(255,216,255,n,255,217)],{type:'image/jpeg'})
const row=(section,n,next='',award=0)=>({
  stamp:n===1?'2032-02-29T14:59:59Z':'2032-02-29T15:00:01Z',
  task:{id:'synthetic-'+n,section,status:2,kind:0,next,title:'架空 · 試験 '+n,xp:award},award
})
const log=[row(0,1,'',7),row(15,2,id(1)),row(16,3,id(2)),row(15,4,id(1))]
function sandbox(version,photos=[],fault='',offset=100){
  const state={files:new Map(photos),reads:0,writes:0,posts:0,refreshes:0,done:0,
    fault,unexpected:[],rev:11,working:false,pending:null}
  const reply=(status,value)=>({ok:status===200,status,json:async()=>value,blob:async()=>value})
  async function fake(url,init={}){
    if(!init.method){
      const key=String(url).split('=').at(-1)
      if(![id(1),id(2),id(101),id(102)].includes(key)||init.cache!=='no-store')state.unexpected.push('read')
      state.reads++
      if(state.fault==='offline')throw Error('simulated offline')
      if(state.fault==='denied')return reply(403)
      return state.files.has(key)?reply(200,state.files.get(key)):reply(404)
    }
    if(init.method!=='POST')state.unexpected.push('method')
    if(init.body instanceof Blob){
      const key=id(offset+(++state.writes))
      if(state.fault==='fail-second' && state.writes===2)return reply(503)
      state.files.set(key,init.body)
      if(state.fault==='lost-photo')throw Error('simulated lost upload receipt')
      return reply(200,{id:key})
    }
    state.posts++
    const body=JSON.parse(init.body)
    if(body.rev!==state.rev || body.op!=='import')state.unexpected.push('save')
    state.submission=body.source
    if(state.fault==='stale')return reply(409)
    if(state.fault==='lost-save')throw Error('simulated lost save receipt')
    return reply(200,body.source.data.log)
  }
  const ctx={Blob,TextEncoder,structuredClone,crypto:webcrypto,fetch:fake,
    rev:state.rev,pending:null,working:false,l:x=>x,n:String,N:()=>{},
    P:v=>{state.pending=ctx.pending=v},W:v=>{state.working=ctx.working=v},
    done:()=>state.done++,refresh:()=>state.refreshes++}
  runInNewContext(programs[version],ctx,{timeout:1000,codeGeneration:{strings:false,wasm:false}})
  return {state,...ctx.api}
}
const source=i=>sandbox(i,[[id(1),bytes(1)],[id(2),bytes(2)]])
const idle=s=>{
  assert.deepEqual(s.unexpected,[])
  assert.equal(s.working,false)
  assert.equal(s.pending,null)
}
const totals=s=>[s.reads,s.writes,s.posts,s.done,s.refreshes]
async function submit(client,file){
  await client.inspect(file)
  assert.ok(client.state.pending)
  const before=client.state.posts
  await client.confirm()
  idle(client.state)
  assert.ok(client.state.posts-before<=1)
}
for(const [from,to] of [[0,1],[1,0]]){
  const label=from?'candidate → legacy':'legacy → candidate'
  test(label+' JSON preview, cancellation and replay after snapshot',async()=>{
    const src=source(from), dst=sandbox(to)
    const rows=[row(0,5,'',13),{...row(14,6),snap:log},row(0,1,'',7)]
    const backup=await src.snapshot(rows)
    assert.equal(backup.data.revision,rows.length)
    assert.equal(backup.data.log.length,log.length+1)
    const file=new Blob([JSON.stringify(backup)])
    await dst.inspect(file)
    assert.equal(dst.state.pending.source.files,undefined)
    assert.deepEqual(totals(dst.state),[0,0,0,0,0])
    // Discard this preview. A different session performs the explicit confirmation.
    const session=sandbox(to)
    await submit(session,file)
    assert.deepEqual(totals(session.state),[0,0,1,1,0])
    const result=session.state.submission
    assert.equal(result.data.exp,session.restore([]).exp+7)
    assert.equal(result.digest,await session.hash(result.data))
    assert.deepEqual(result.data,structuredClone(backup.data))
  })
  test(label+' photo deduplication, reuse and replacement',async()=>{
    const src=source(from), dst=sandbox(to,[[id(1),bytes(1)],[id(2),bytes(9)]])
    const file=await src.pack(log)
    assert.deepEqual(totals(src.state),[2,0,0,0,0])
    const pristine=await dst.unpack(file)
    await submit(dst,file)
    const s=dst.state,b=s.submission
    assert.deepEqual(totals(s),[2,1,1,1,0])
    assert.equal(b.digest,await dst.hash(b.data))
    assert.ok(!('files' in b))
    assert.deepEqual(await s.files.get(id(101)).bytes(),await bytes(2).bytes())
    assert.deepEqual(await s.files.get(id(2)).bytes(),await bytes(9).bytes())
    for(const tasks of [b.data.records,b.data.log.map(e=>e.task)]){
      assert.equal(tasks.find(t=>t.section===16).next,id(101))
      assert.deepEqual(tasks.filter(t=>t.section===15).map(t=>t.next),[id(1),id(1)])
    }
    assert.equal((await dst.unpack(file)).digest,pristine.digest)
  })
}
test('incomplete archive never advances to confirmation',async()=>{
  const file=await source(0).pack(log), dst=sandbox(1)
  await dst.inspect(file.slice(0,file.size-1))
  idle(dst.state)
  assert.deepEqual(totals(dst.state),[0,0,0,0,0])
})
for(const fault of ['offline','denied','lost-photo','fail-second','stale','lost-save']){
  const retry=mode!=='baseline'&&['lost-photo','fail-second','stale'].includes(fault)
  for(const dest of (retry?[0,1]:[1]))test((dest?'candidate ':'legacy ')+fault+(retry?' explicit retry, '+mode:' stops without success or automatic resubmission'),async()=>{
    const file=await source(0).pack(log), dst=sandbox(dest,[],fault)
    await submit(dst,file)
    const s=dst.state
    assert.deepEqual(totals(s),{
      offline:[1,0,0,0,0],denied:[1,0,0,0,0],
      'lost-photo':[1,1,0,0,0],'fail-second':[2,2,0,0,0],
      stale:[2,2,1,0,1],'lost-save':[2,2,1,0,0]
    }[fault])
    if(!retry)return
    const abandoned=s.files.size
    s.fault=''
    await submit(dst,file)
    assert.equal(s.done,1)
    assert.equal(s.submission.data.exp,dst.restore([]).exp+7)
    assert.equal(s.submission.digest,await dst.hash(s.submission.data))
    const refs=new Set(s.submission.data.records.map(t=>t.next))
    const unused=[...s.files.keys()].filter(k=>!refs.has(k)).length
    console.log('simulated unreferenced uploads after explicit retry',dest?'candidate':'legacy',fault,unused)
    assert.equal(abandoned,fault==='stale'?2:1)
    assert.equal(unused,mode==='strict'?0:abandoned)
  })
}
test('candidate to legacy to candidate preserves award and two shared media references',async()=>{
  const current=source(1), old=sandbox(0)
  const archive=await current.pack([...log,row(0,1,'',7)])
  await submit(old,archive)
  assert.deepEqual(totals(old.state),[2,2,1,1,0])
  const restored=old.state.submission.data
  const original=await current.unpack(archive)
  assert.equal(restored.exp,original.data.exp)
  const reexport=await old.pack(restored.log)
  const next=sandbox(1,[],'',200)
  await submit(next,reexport)
  const final=next.state.submission.data
  assert.equal(final.exp,current.restore([]).exp+7)
  assert.equal(final.lv,original.data.lv)
  assert.equal(final.log.length,original.data.log.length)
  const refs=final.log.filter(e=>e.task.section===15).map(e=>e.task.next)
  assert.equal(refs.length,2)
  assert.equal(new Set(refs).size,1)
  const other=final.log.find(e=>e.task.section===16).task.next
  assert.notEqual(refs[0],other)
  assert.equal(refs[0],id(201))
  assert.equal(other,id(202))
  idle(old.state)
  assert.deepEqual(await next.state.files.get(refs[0]).bytes(),await bytes(1).bytes())
  assert.deepEqual(await next.state.files.get(other).bytes(),await bytes(2).bytes())
  assert.equal((await current.unpack(archive)).digest,original.digest)
})
test('same photo bytes in destination require no write even on conflict and retry',async()=>{
  const dst=source(1),file=await source(0).pack(log)
  dst.state.fault='stale'
  await submit(dst,file)
  assert.deepEqual(totals(dst.state),[2,0,1,0,1])
  dst.state.fault=''
  await submit(dst,file)
  assert.deepEqual(totals(dst.state),[4,0,2,1,1])
})
