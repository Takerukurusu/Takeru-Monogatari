// Run only pinned, isolated functions. Never import the application, auth, real DB or seed.
import {readFileSync} from "node:fs"
import {stripTypeScriptTypes} from "node:module"
import {createHash} from "node:crypto"
import {join} from "node:path"
import assert from "node:assert/strict"

const read=(file,pin)=>{
  const s=readFileSync(file,"utf8")
  assert.equal(createHash("sha256").update(s).digest("hex"),pin,file)
  return s
}
const src=join(process.env.BASE,"sites-v23/app")
const data=read(join(src,"data.ts"),"c549f64f372f1143352fdc220079c8ee9723925b96e303ce8ae0e44067b5253f")
const store=read(join(src,"store.ts"),"3a4e2a05b855dcc04a94fe73731ac555bac985aeeb28fd0f3bdf4fd2cd62346b")
const route=read(join(src,"api/route.ts"),"7096afbb188508298e0a74bb575a4b9d812cd68a98d955417db711169b193c9f")
const original=process.env.CONTROL==="1"
const page=read(join(process.env.PAGE_ROOT,"sites-v23/app/page.tsx"),original?"bc17cc8d481562c7545119c25b316a721ff82f49da805059095ebc3c09226715":"9295a5ad696fdb0e93a1c77838fa42b3fb64ec9d25bd2c8b3307d2956de411ef")
const core=read(join(process.env.OVERLAY,"sites-v23/app/next-core.ts"),"7d26c934efb6befeb23b5a069fed6f3debb8fc24426832ba5b0b741ec8e332f2")
function part(s,a,b){
  const i=s.indexOf(a),j=b?s.indexOf(b,i+1):s.length
  assert.ok(i>=0 && j>i,a)
  return s.slice(i,j)
}
function compile(code,expose){
  const js=stripTypeScriptTypes(code.replace(/^export /gm,""))
  return ctx=>Function(...Object.keys(ctx),'"use strict";\n'+js+'\nreturn {'+expose+'}')( ...Object.values(ctx))
}
const domain=compile([
  part(data,"export const blank=","const rows:"),
  part(data,"export const tokyo=","export const accounts="),
  part(data,"export function spent(","export function dailyPlan("),
  part(core,"function valid(","export function health(")
].join("\n"),"blank,restore,rewind,recurring,school,effective,spent,tokyo,batchPlan")
const backend=compile([
  part(store,"export async function write(","export async function checkpoint("),
  part(store,"export async function recover("),
  part(route,"const json=","export async function GET("),
  part(route,"export async function POST(")
].join("\n"),"write,POST,recover")
const browser=compile([
  part(page,"async function requestLog(","function useOffline("),
  part(page,"async function reverseLatest(","const [wide,Wide]"),
  part(page,"const uncertain=err===","const money=")
].join("\n"),"save,reverseLatest,checkReceipt")
const clone=structuredClone
const noop=()=>{}
export function lab(){
  let now=Date.parse("2032-06-10T03:00:00Z"), seq=0
  class Clock extends Date {
    constructor(...args){super(...(args.length?args:[now]))}
    static now(){return now}
  }
  const seed=[]
  const d=domain({seed,Date:Clock})
  const make=(id,fields={})=>({...d.blank,id,title:"Example "+id,xp:30,...fields})
  seed.push(make("a"),make("b",{xp:80}),make("c",{xp:500}),make("daily",{kind:1}))
  const rows=[], snapshots=new Map(), owner="fixture"
  const io={posts:0,gets:0,fault:"",after:null,fail:false,hold:false}
  const read=async (who,after=0)=>{
    assert.equal(who,owner)
    return rows.slice(after).map(({body,stamp})=>{
      const {award,snapshotKey,...task}=JSON.parse(body)
      return {task,stamp,award,...(snapshotKey?{snap:clone(snapshots.get(snapshotKey))}:{})}
    })
  }
  // Memory stand-in for an atomic batch with a unique (owner, revision) constraint.
  const insert=values=>{
    if(io.fail) throw Error("storage")
    if(values.some((v,i)=>v.owner!==owner||v.rev!==rows.length+i+1)) return false
    rows.push(...values.map(({owner,rev,body,stamp})=>({owner,rev,body,stamp})))
    if(!io.hold)now++
    return true
  }
  const db={
    insert:()=>({values:v=>({...v,onConflictDoNothing:()=>({returning:async()=>insert([v])?[v]:[]})})}),
    batch:async values=>{
      if(!insert(values))throw Error("revision")
      const hook=io.after
      io.after=null
      if(hook)await hook()
    }
  }
  const server=backend({...d,Date:Clock,seed,read,events:{rev:"rev"},getDb:()=>db,
    id:async()=>owner,checkpoint:async()=>{},schema:{parse:clone},
    putSnapshot:async(w,snap)=>{assert.equal(w,owner);snapshots.set(++seq,clone(snap));return seq}})
  const write=changes=>server.write(owner,rows.length,changes,true)
  const send=async (path,init)=>{
    assert.equal(path,"/api")
    if(init.method!=="POST"){io.gets++;return Response.json(await read(owner))}
    io.posts++
    const fault=io.fault
    io.fault=""
    if(fault==="before")throw Error("network")
    if(fault==="timeout")return new Promise((_,reject)=>init.signal.addEventListener("abort",()=>reject(Error("aborted"))))
    const resp=await server.POST(new Request("https://fixture.invalid/api",init))
    if(fault==="after")throw Error("lost receipt")
    if(resp.ok&&fault==="wrong"){
      const a=await resp.json()
      a.at(-1).task.id="different"
      return Response.json(a)
    }
    if(resp.ok&&fault==="short")return Response.json([])
    return resp
  }
  const client=async()=>{
    const s={log:await read(owner),saving:{current:false},lock:{current:true},report:true,
      err:"",undo:null,busy:false,toasts:[],fx:[],receipt:"",reload:0}
    const bind=()=>{
      const {exp,lv}=d.restore(s.log)
      return browser({...d,...s,exp,lv,opts:{sound:false},ready:true,collision:null,edit:null,
        fetch:send,setTimeout:fn=>setTimeout(fn,25),clearTimeout,l:cn=>cn,
        A:v=>s.busy=v,H:v=>s.err=v,Receipt:v=>s.receipt=v,L:v=>s.log=v,
        Undo:v=>s.undo=v,Y:v=>s.report=v,T:v=>s.toasts.push(v),FX:v=>s.fx.push(v),
        load:()=>s.reload++,Grade:noop,P:noop,E:noop,W:noop})
    }
    return Object.assign(s,{
      save:items=>bind().save(items),
      check:()=>bind().checkReceipt(),
      reverse:()=>bind().reverseLatest(),
      plan:(ids,op="complete",date="")=>d.batchPlan(ids.map(id=>d.restore(s.log).all.find(t=>t.id===id)),op,date,d.tokyo()),
      gain:()=>d.restore(s.log).exp-d.restore([]).exp
    })
  }
  return {client,io,write,make,server,owner,log:()=>read(owner),restore:d.restore,seed}
}
