// Run only against an unbound QA04 app. All state is synthetic and in memory.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash,webcrypto,randomUUID} from 'node:crypto'
import {runInNewContext} from 'node:vm'

const [root,mode='baseline']=process.argv.slice(2)
assert.ok(['baseline','replay','strict'].includes(mode))
function pinned(path,digest){
  const data=readFileSync(join(root,path))
  if(![digest].flat().includes(createHash('sha256').update(data).digest('hex')))throw Error('Input drift: '+path)
  return data.toString('utf8')
}
const vault=pinned('app/vault.tsx',['e8c885e1d7a5a6b0c780502c6aba3982491ae1021466ea341b7ce758116c1c5c',
  '81166131ce398cc0a00ba85d6dafeafeffbf0f13c5ae60bd870123e260d031db'])
const worker=pinned('public/mou-sw.js','4f7221fafca81fe5cd4baf6bb917cb73d24c7c8c74799c6d6843f6b6711a7e61')
const reader=pinned('public/reader.js','42a79f7d15e092991ac06e07bbbd7985f00686165007f23479bfd162f104c4f0')
const html=pinned('public/reader.html','6b0be7d2d4dd1e890a03cdfe489d54c55f62e5a351249893eb4f0d535b32a7b9')
assert.match(html,/<script src="\/reader\.js"/)
const start=vault.indexOf('async function offline()')
const end=vault.indexOf('return <section',start)
assert.ok(start>0 && end>start)
const key=vault.match(/^const key=.*$/m)[0]
const writer=key+'\n'+vault.slice(start,end)+'\noffline()'
const origin='https:'+'//fixture.invalid'
const marker='INVENTED_ROW'
const vmOptions={timeout:1500,codeGeneration:{strings:false,wasm:false}}
const run=(src,ctx)=>runInNewContext(src,ctx,vmOptions)

function device(){
  const stores=new Map(),local=new Map(),handlers={}
  const state={local,pass:randomUUID(),connected:true,reads:0,updates:0}
  const localStorage={
    getItem(k){if(state.denied)throw Error('denied');return local.get(k)??null},
    setItem(k,v){if(state.full)throw Error('quota');local.set(k,v)},
    removeItem(k){local.delete(k)}
  }
  const caches={
    async open(name){
      if(!stores.has(name))stores.set(name,new Map())
      const entries=stores.get(name)
      return {
        match:async k=>entries.get(k)?.clone(),
        put:async(k,v)=>entries.set(k,v.clone())
      }
    },
    async match(k){
      for(const entries of stores.values())if(entries.has(k))return entries.get(k).clone()
    },
    keys:async()=>[...stores.keys()],
    delete:async name=>stores.delete(name)
  }
  const mockFetch=async path=>{
    if(!state.connected)throw Error('offline')
    state.reads++
    if(path==='/reader.js' && !state.dropScript)
      return new Response(reader,{headers:{'Content-Type':'text/javascript'}})
    if(path==='/reader.html' && !state.dropHTML)
      return new Response(html,{headers:{'Content-Type':'text/html'}})
    throw Error('not available')
  }
  const self={addEventListener:(k,f)=>handlers[k]=f,clients:{claim(){}},skipWaiting(){}}
  run(worker,{self,caches,location:{origin},URL,Response,fetch:mockFetch})
  state.install=async()=>{
    for(const name of ['install','activate']){
      let task
      handlers[name]({waitUntil(p){task=p}})
      assert.ok(task)
      await task
    }
    state.connected=false
  }
  state.navigate=async()=>{
    let result
    handlers.fetch({request:{url:origin+'/',method:'GET',mode:'navigate'},respondWith(p){result=p}})
    assert.ok(result)
    return (await result).status
  }
  state.save=async(controlled=true)=>{
    let busy=false,updated=false,cleared=false
    const rows=[{id:'fixture',section:0,title:marker,next:'fixture',status:0,kind:0}]
    await run(writer,{
      crypto:webcrypto,TextEncoder,localStorage,caches,
      navigator:{serviceWorker:{controller:controlled?{}:null}},
      pin:state.pass,rev:2,ja:false,log:[],tokyo:()=>'2032-02-29',
      restore:()=>({all:rows,exp:10,lv:1}),bike:()=>({km:3,due:4}),
      W:x=>{busy=x},Z:()=>{updated=true;state.updates++},K:v=>{cleared=v===''},
      N:()=>{},l:a=>a
    })
    assert.equal(busy,false)
    assert.equal(updated,cleared)
    return updated
  }
  state.open=()=>{
    const form={hidden:false},input={value:''},events={}
    const output={textContent:'',append(child){this.textContent+=child.textContent}}
    const document={
      hidden:false,createElement:()=>({textContent:''}),
      querySelector:k=>({form,main:output,input})[k],
      addEventListener:(k,f)=>events[k]=f
    }
    run(reader,{document,localStorage,crypto:webcrypto,TextEncoder,TextDecoder})
    return {
      form,input,output,
      unlock(){input.value=state.pass;return form.onsubmit({preventDefault(){}})},
      visibility(hidden){document.hidden=hidden;events.visibilitychange?.()}
    }
  }
  return state
}

test('complete install, update, offline navigation and ordinary background lock',async()=>{
  const d=device()
  await d.install()
  assert.equal(d.reads,2)
  assert.equal(await d.save(),true)
  assert.equal(await d.navigate(),200)
  assert.equal(d.local.size,1)
  const saved=[...d.local.values()][0]
  assert.equal(saved.includes(marker)||saved.includes(d.pass),false)
  const tab=d.open()
  await tab.unlock()
  assert.equal(tab.output.textContent.includes(marker),true)
  assert.equal(tab.input.value.length,0)
  tab.visibility(true)
  tab.visibility(false)
  assert.equal(tab.output.textContent.length,0)
  assert.equal(tab.form.hidden,false)
})
test('no controller or no HTML prevents creation',async()=>{
  const d=device()
  d.dropHTML=true
  await d.install()
  assert.equal(await d.save(),false)
  assert.equal(await d.navigate(),503)
  const e=device()
  await e.install()
  assert.equal(await e.save(false),false)
  assert.equal(d.local.size+e.local.size,0)
})
test('quota failure preserves previous copy and does not report an update',async()=>{
  const d=device()
  await d.install()
  assert.equal(await d.save(),true)
  const original=[...d.local.values()][0]
  d.full=true
  assert.equal(await d.save(),false)
  assert.equal(d.updates,1)
  assert.equal([...d.local.values()][0]===original,true)
})
test('empty device has no unlocked content',async()=>{
  const d=device(), t=d.open()
  assert.ok(t.form.hidden)
  assert.equal(t.output.textContent.includes(marker),false)
})
if(mode!=='baseline'){
  const reproduce=mode==='replay'
  test('incomplete worker install vs snapshot update indication',async()=>{
    const d=device()
    d.dropScript=true
    await d.install()
    const updated=await d.save()
    assert.equal(await d.navigate(),503)
    assert.equal(updated,reproduce)
  })
  for(const fast of [false,true])test('return '+(fast?'before':'after')+' pending unlock completes',async()=>{
    const d=device()
    await d.install()
    assert.equal(await d.save(),true)
    const t=d.open()
    const pending=t.unlock()
    // Yield to another event-loop turn. Confirm the page has not displayed data yet.
    await new Promise(resolve=>setImmediate(resolve))
    assert.equal(t.output.textContent.includes(marker),false)
    assert.equal(t.form.hidden,false)
    t.visibility(true)
    if(fast)t.visibility(false)
    await pending
    const afterCompletion=t.output.textContent.includes(marker)
    if(!fast)t.visibility(false)
    const afterReturn=t.output.textContent.includes(marker)
    assert.equal(t.input.value.length,0)
    assert.deepEqual([afterCompletion,afterReturn,t.form.hidden],[reproduce,reproduce,reproduce])
  })
}
