// Node 24.24. Pinned logic only. Simulated hooks, visibility, image decode and clock.
// No component markup, media files, browser, audio playback, account or storage.
import assert from 'node:assert/strict'
import test from 'node:test'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {join} from 'node:path'
import {runInNewContext} from 'node:vm'

const [root,mode='strict',...rest]=process.argv.slice(2)
assert.ok(['strict','replay'].includes(mode)&&!rest.length)
const replay=mode==='replay'
const read=file=>readFileSync(join(root,file),'utf8')
const digest=text=>createHash('sha256').update(text).digest('hex')
const street=read('Street.tsx'),page=read('page.tsx')
const prior=digest(street)==='b46ec273b6d8a5caa7deabf6a7d2d9639d5b7308186003e3d2b1d2a55f3826c9'
assert.ok(prior||digest(street)==='18647099a2a206dbb27b2f857cb50242a557257206fb0ae3998732ab049fc6e3')
assert.equal(digest(page),prior?'ad1a65ddd2d4670381995a5056d86dd862983d916f92292d8a3b93d6016ad6e1':
  'a2ee073e054a6cba4aa2f9f05cdec131c5dbe2dc941d2ad301d73d08ef54685c')
const begin=street.indexOf('const poses='),end=street.indexOf('const frame=')
assert.ok(begin>0&&end>begin)
const logic=stripTypeScriptTypes(street.slice(begin,end).replace('export function','function')+
  '\nreturn {depart,ride,space,loading,hidden}}\n;Sprites')
const ui=page.split('\n').filter(s=>s.includes('document.documentElement.lang=')||
  s.startsWith('const editOpen=')||s.includes('modal.current?.showModal()'))
assert.equal(ui.length,prior?2:3)
const options={timeout:1000,codeGeneration:{strings:false,wasm:false}}

function create(overrides={},decode='ok'){
  let time=0,serial=0,index=0,dirty=false,frame,closed=false
  const slots=[],active=new Map(),timers=new Map(),listeners=new Map()
  const sound=[],arrivals=[]
  let work=new Map()
  function timer(fn,ms,interval=false){
    timers.set(++serial,{fn,at:time+ms,period:interval?ms:0})
    return serial
  }
  const clear=id=>timers.delete(id)
  const events={
    addEventListener:(k,v)=>listeners.set(k,v),
    removeEventListener:(k,v)=>{if(listeners.get(k)===v)listeners.delete(k)}
  }
  const ctx={
    document:{...events,hidden:false},window:{...events,setTimeout:timer},
    setTimeout:timer,clearTimeout:clear,setInterval:(f,n)=>timer(f,n,true),clearInterval:clear,
    sessionStorage:{getItem:()=>null,setItem:()=>{}},
    performance:{now:()=>time},artUrl:()=>'',effect:(kind,value)=>sound.push([kind,value,time]),
    Image:class{decode(){
      if(decode==='hang')return new Promise(()=>{})
      return decode==='error'?Promise.reject(Error('simulated')):Promise.resolve()
    }},
    useRef(v){return slots[index++]??={current:v}},
    useState(v){
      const i=index++
      if(!(i in slots))slots[i]=typeof v==='function'?v():v
      return [slots[i],value=>{
        const next=typeof value==='function'?value(slots[i]):value
        if(!Object.is(next,slots[i])){slots[i]=next;dirty=true}
      }]
    },
    useEffect(fn,deps){
      const i=index++,prev=active.get(i)?.deps
      if(!deps||!prev||deps.length!==prev.length||deps.some((v,j)=>!Object.is(v,prev[j])))
        work.set(i,{fn,deps})
    }
  }
  const render=runInNewContext(logic,ctx,options)
  function close(){
    closed=true
    for(const e of active.values())e.cleanup?.()
    active.clear()
  }
  const props={motion:true,ja:false,motor:1,...overrides,profile:(ridden,side)=>{
    arrivals.push({ridden,side,time})
  }}
  function update(change={}){
    Object.assign(props,change)
    for(let pass=0;pass<12;pass++){
      if(closed)return
      dirty=false;index=0;work=new Map()
      frame=render(props)
      if(dirty)continue
      for(const i of work.keys())active.get(i)?.cleanup?.()
      for(const [i,e] of work){e.cleanup=e.fn();active.set(i,e)}
      if(arrivals.length)close()
      if(!dirty)return
    }
    assert.fail('render loop')
  }
  function tick(ms){
    const until=time+ms
    let steps=0
    for(;;){
      const head=[...timers].sort((a,b)=>a[1].at-b[1].at||a[0]-b[0])[0]
      if(!head||head[1].at>until)break
      assert.ok(++steps<500)
      const [id,e]=head
      time=e.at
      if(e.period)e.at+=e.period
      else timers.delete(id)
      e.fn()
      if(arrivals.length)close()
      else if(dirty)update()
    }
    time=until
  }
  function pause(how,value){
    if(how==='dialog')update({paused:value})
    else{
      ctx.document.hidden=value
      listeners.get('visibilitychange')()
      update()
    }
  }
  update()
  return {arrivals,sound,tick,update,pause,close,
    async depart(){
      frame.depart()
      update()
      await new Promise(done=>setImmediate(done))
      if(dirty)update()
    },
    clean(){assert.equal(timers.size,0);assert.equal(listeners.size,0)}
  }
}
for(const place of [0,1,2,3]){
  test('bay '+place+' reaches the correct side once',async()=>{
    const s=create({place})
    await s.depart()
    s.tick(3969)
    assert.equal(s.arrivals.length,0)
    s.tick(10000)
    assert.deepEqual(s.arrivals,[{ridden:true,side:place%2?'left':'right',time:3970}])
    assert.deepEqual(s.sound,[['engine',1,1050],['stop',1,3710]])
    s.clean()
  })
}
test('pending stop reads latest motor setting without replaying engine',async()=>{
  const s=create()
  await s.depart()
  s.tick(2800)
  s.update({motor:2})
  s.tick(1500)
  assert.deepEqual(s.sound,[['engine',1,1050],['stop',prior&&replay?1:2,3710]])
  s.clean()
})
for(const how of ['dialog','hidden'])for(const offset of [259,261,800,1101]){
  test(how+' during arrival +'+offset+'ms',async()=>{
    const s=create()
    await s.depart()
    s.tick(2610+offset)
    const count=s.sound.length
    s.pause(how,true)
    s.tick(5000)
    assert.equal(s.arrivals.length,0)
    assert.equal(s.sound.length,count)
    s.pause(how,false)
    s.tick(3000)
    assert.deepEqual(s.arrivals,[{ridden:true,side:'right',time:8970}])
    s.clean()
    const missing=replay&&[261,800].includes(offset)
    assert.deepEqual(s.sound.map(x=>x[0]),missing?['engine']:['engine','stop'])
  })
}
for(const mode of ['error','hang']){
  test('synthetic decode '+mode+' falls back once',async()=>{
    const s=create({},mode)
    await s.depart()
    s.tick(9000)
    assert.deepEqual(s.arrivals,[{ridden:true,side:undefined,time:mode==='hang'?4000:0}])
    assert.equal(s.sound.length,0)
    s.clean()
  })
}
test('motion disabled bypasses timers',async()=>{
  const s=create({motion:false})
  await s.depart()
  s.tick(9000)
  assert.equal(s.arrivals.length,1)
  assert.equal(s.sound.length,0)
  s.clean()
})
test('unmount cancels pending stop and navigation',async()=>{
  const s=create()
  await s.depart()
  s.tick(2900);s.close();s.tick(9000)
  assert.deepEqual(s.sound,[['engine',1,1050]])
  assert.equal(s.arrivals.length,0)
  s.clean()
})
test('dialog edits do not reopen and language follows settings',()=>{
  const calls=[],effects=[]
  let i
  const ctx={document:{documentElement:{},body:{classList:{toggle(){}}}},
    modal:{current:{showModal:()=>calls.push('show'),close:()=>calls.push('close')}},
    useEffect(fn,deps){
      const old=effects[i]
      if(!old||deps.some((v,j)=>old[j]!==v))fn()
      effects[i++]=deps
    }}
  const render=runInNewContext('(edit,report,opts,ja)=>{'+ui.join('\n')+'\n}',ctx,options)
  for(const [edit,report,ja] of [[null,false,false],[{},false,false],[{},false,true],
    [null,false,true],[null,true,true],[null,false,false]]){
    i=0
    render(edit,report,{motion:true,lang:Number(ja)},ja)
    assert.equal(ctx.document.documentElement.lang,ja?'ja':'zh-CN')
  }
  assert.deepEqual(calls,['close','show','close','show','close'])
})
