// QA13. Local, synthetic end-to-end replay of pinned functions only.
// No app startup, bundled user rows, network, persistence or wall-clock input.
import {readFileSync} from 'node:fs'
import {createHash, webcrypto} from 'node:crypto'
import {createRequire,stripTypeScriptTypes} from 'node:module'
import {join,resolve,dirname} from 'node:path'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import test from 'node:test'

const [oldDir,dir,provider,mode='strict',...extra]=process.argv.slice(2)
assert.ok(!extra.length&&['replay','strict'].includes(mode))
assert.ok(['project','playwright'].includes(provider))
const require=createRequire(resolve(dir,'probe.cjs'))
function validator(){
  if(provider==='project'){
    assert.equal(require('zod/package.json').version,'3.25.76')
    return require('zod').z
  }
  const pw=dirname(require.resolve('playwright-core'))
  assert.equal(require(join(pw,'package.json')).version,'1.62.1')
  const {z}=require(join(pw,'lib/utilsBundle.js'))
  const {major,minor,patch}=z.core.version
  assert.equal([major,minor,patch].join('.'),'4.4.3')
  return z
}
const z=validator()
function pinned(root,file,pin){
  const bytes=readFileSync(join(root,file))
  if(createHash('sha256').update(bytes).digest('hex')!==pin)throw Error('changed input '+file)
  return bytes.toString()
}
const old=pinned(oldDir,'data.ts','013dc41985a807b0615f6f56c8666ac1160f7ca9cf4d165e02c263da16f17837')
const current=pinned(dir,'data.ts','c549f64f372f1143352fdc220079c8ee9723925b96e303ce8ae0e44067b5253f')
const store=pinned(dir,'store.ts','3a4e2a05b855dcc04a94fe73731ac555bac985aeeb28fd0f3bdf4fd2cd62346b')
const vault=pinned(dir,'vault.tsx','e8c885e1d7a5a6b0c780502c6aba3982491ae1021466ea341b7ce758116c1c5c')
const portable=pinned(dir,'portable.ts','95184a7efd361405e0ffe5db7a552072525bd8679660ecf2239bb39e2648568b')
assert.equal(pinned(oldDir,'portable.ts','95184a7efd361405e0ffe5db7a552072525bd8679660ecf2239bb39e2648568b'),portable)
function part(s,a,b){
  const i=s.indexOf(a),j=b?s.indexOf(b,i+1):s.length
  if(i<0||i!==s.lastIndexOf(a)||j<=i)throw Error('unexpected boundary')
  return s.slice(i,j)
}
function compile(data,receiver){
  const parts=[
    'const seed=[]',
    part(data,'export const blank=','const rows:'),
    part(data,'export const tokyo=','export const accounts='),
    part(data,'export async function hash(','export const expenses='),
    part(data,'export function spent(','export function dailyPlan('),
    part(portable,'const photoIds='),
  ]
  if(receiver)parts.push(
    part(store,'const date=','import {getDb}'),
    part(store,'const schema=','export async function write('),
    part(store,'function validate(','export async function checkpoint('),
    part(store,'export async function recover('),
    part(vault,'const ask=','async function download('),
    part(vault,'async function inspect(','async function offline('),
  )
  const names=receiver?'inspect,confirm,recover,restore,lastAward,effective,read':'snapshot,pack,blank'
  return stripTypeScriptTypes(parts.join('\n').replace(/^export /gm,'')+'\n;globalThis.api={'+names+'}')
}
const sender=compile(old,false), receiver=compile(current,true)
function start(program,ctx={}){
  let instant=Date.UTC(2051,0,1)
  class Clock extends Date{
    static now(){return instant}
    constructor(...args){super(...(args.length?args:[instant++]))}
  }
  Object.assign(ctx,{Date:Clock,Blob,TextEncoder,structuredClone,crypto:webcrypto})
  runInNewContext(program,ctx,{timeout:1500,codeGeneration:{strings:false,wasm:false}})
  return ctx.api
}
const writer=start(sender)
function target(){
  const journal=[],objects=new Map(),owner='fixture'
  const state={posts:0,completed:0,refreshes:0,unexpected:0}
  const db={
    select:()=>({from:()=>({where:()=>({orderBy:async()=>journal.slice()})})}),
    insert:()=>({values:row=>({onConflictDoNothing:()=>({returning:async()=>{
      assert.equal(row.owner,owner)
      assert.equal(row.rev,journal.length+1)
      journal.push(row)
      return [{rev:row.rev}]
    }})})}),
  }
  const bucket={
    head:async k=>objects.has(k),
    put:async(k,v)=>objects.set(k,v),
    get:async k=>objects.has(k)?{json:async()=>JSON.parse(objects.get(k))}:null,
  }
  const ctx={
    z,env:{BUCKET:bucket},events:{},getDb:()=>db,eq:()=>true,gt:()=>true,and:()=>true,
    checkpoint:async()=>{},pending:null,rev:0,working:false,l:a=>a,n:String,
    P:v=>ctx.pending=v,N:()=>{},W:v=>ctx.working=v,
    done:()=>state.completed++,refresh:()=>state.refreshes++,
    async fetch(path,init){
      if(path!=='/api'||init?.method!=='POST'){state.unexpected++;throw Error('unexpected call')}
      const body=JSON.parse(init.body)
      state.posts++
      assert.equal(body.op,'import')
      let log
      try{log=await ctx.api.recover(owner,body.rev,body.op,body.source)}
      catch(error){
        if(error?.issues?.some(i=>i.path?.join('.')==='xp'))state.invalidXP=true
        throw error
      }
      return {ok:true,status:200,json:async()=>structuredClone(log)}
    }
  }
  const api=start(receiver,ctx)
  const read=()=>api.read(owner)
  const gain=log=>api.restore(log).exp-api.restore([]).exp
  return {api,ctx,state,owner,read,gain}
}
const day=86400000,base=Date.UTC(2030,0,1,14,59,59,999)
function row(i){
  return {task:{...writer.blank,id:'example-'+i,title:'example',status:2,xp:30},
    stamp:new Date(base+i*day).toISOString(),award:30}
}
async function file(rows,format){
  if(format==='bundle')return writer.pack(rows)
  return new Blob([JSON.stringify(await writer.snapshot(rows))],{type:'application/json'})
}
async function cycle(rows,format,expectedXP){
  const t=target()
  await t.api.inspect(await file(rows,format))
  assert.equal(t.ctx.pending?.op,'import')
  await t.api.confirm()
  assert.deepEqual(t.state,{posts:1,completed:1,refreshes:0,unexpected:0})
  const imported=await t.read()
  assert.equal(imported.length,1)
  const normalized=t.api.effective(imported)
  assert.equal(normalized.length,rows.length)
  assert.ok(rows.every((r,i)=>{
    const x=normalized[i]
    return x.task.id===r.task.id&&x.stamp===r.stamp&&x.award===r.award&&x.task.status===r.task.status
  }))
  assert.equal(t.gain(imported),expectedXP)
  const preview=t.api.lastAward(imported).reduce((sum,r)=>sum+(r.award||0),0)
  const after=await t.api.recover(t.owner,1,'undo',null)
  const deduction=expectedXP-t.gain(after)
  const restored=await t.api.recover(t.owner,2,'version',1)
  assert.equal(t.gain(restored),expectedXP)
  assert.ok(JSON.stringify(t.api.effective(restored))===JSON.stringify(normalized))
  assert.equal(restored.length,3)
  return [preview,deduction]
}
for(const format of ['json','bundle']){
  for(const scenario of ['single','pair','edit','midnight','tied']){
    test(format+' / '+scenario,async()=>{
      const rows=[row(0)]
      if(scenario==='pair')rows.push({...row(1),stamp:rows[0].stamp})
      if(scenario==='edit')rows.push({...row(0),task:{...row(0).task,title:'revised'},award:0,stamp:new Date(base+1).toISOString()})
      if(scenario==='midnight')rows.push({...row(0),stamp:new Date(base+1).toISOString()})
      if(scenario==='tied')rows.push(row(0))
      const result=await cycle(rows,format,scenario==='pair'?60:30)
      const evidence={edit:[30,30],single:[30,30],pair:[60,60],midnight:[30,0],tied:[60,30]}
      if(mode==='replay')assert.deepEqual(result,evidence[scenario])
      else if(['midnight','tied'].includes(scenario))assert.equal(result[0],result[1])
      else assert.deepEqual(result,evidence[scenario])
    })
  }
  test(format+' / unsupported XP is stopped by the receiver after preview',async()=>{
    const t=target(),item=row(0)
    item.task.xp=item.award=7
    await t.api.inspect(await file([item],format))
    assert.equal(t.ctx.pending?.op,'import')
    await t.api.confirm()
    assert.deepEqual(t.state,{posts:1,completed:0,refreshes:0,unexpected:0,invalidXP:true})
    assert.equal((await t.read()).length,0)
  })
  test(format+' / incomplete file never submitted',async()=>{
    const t=target(),b=await file([row(0)],format)
    await t.api.inspect(b.slice(0,b.size-1))
    assert.equal(t.ctx.pending,null)
    assert.equal(t.state.posts,0)
    assert.equal((await t.read()).length,0)
  })
}
for(const years of [10,20]){
  const days=(Date.UTC(2030+years,0,1)-Date.UTC(2030,0,1))/day
  for(const repeated of [false,true]){
    test(years+' years / '+days+' days / repeated='+repeated,async()=>{
      const rows=Array.from({length:days},(_,i)=>row(i))
      if(repeated)rows.push({...row(0),stamp:row(days).stamp})
      const result=await cycle(rows,'json',30*days)
      if(mode==='strict'&&repeated)assert.equal(result[0],result[1])
      else assert.deepEqual(result,[30,repeated?0:30])
    })
  }
}
