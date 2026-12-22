// Node 24. Read only Git metadata, the pinned worker and its app manifest.
// No browser, service registration, asset reads, real requests or cache changes.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {runInNewContext} from 'node:vm'
import {test} from 'node:test'

const [folder,publicDir,...rest]=process.argv.slice(2)
assert.ok(folder && publicDir && !rest.length)
const pins={
  base:'ff70aa64cc55824cc6dee8693ab4390ba23e6acf',
  donor:'a6570a4227ff07664b82b86c898ef6a9abd2e9a6',
  main:'8a27305527521ae205b181e18ac1c3b23c62a0f3',
}
const image=/\.(?:webp|png|jpg)$/i
function gitId(type,bytes){
  return createHash('sha1').update(type+' '+bytes.length+'\0').update(bytes).digest('hex')
}
function treeId(map){
  const entries=[...map.keys()].sort().map(path=>Buffer.concat([
    Buffer.from('100644 '+path.slice(1)+'\0'),Buffer.from(map.get(path),'hex')
  ]))
  return gitId('tree',Buffer.concat(entries))
}
function readInventory(data,id){
  const rows=data.split('\0')
  if(rows.pop()!=='')throw Error('truncated')
  const paths=new Map()
  for(const row of rows){
    const match=/^100644 blob ([0-9a-f]{40})\tsites-v23\/public(\/[A-Za-z0-9_-][A-Za-z0-9._-]*)$/.exec(row)
    if(!match||paths.has(match[2]))throw Error('invalid entry')
    paths.set(match[2],match[1])
  }
  if(treeId(paths)!==id)throw Error('inventory mismatch')
  return paths
}
const load=key=>readFileSync(resolve(folder,key+'.tree'),'utf8')
const inventory=key=>readInventory(load(key),pins[key])
const base=inventory('base'), donor=inventory('donor'), main=inventory('main')
function source(name,sha256){
  const bytes=readFileSync(resolve(publicDir,name))
  if(createHash('sha256').update(bytes).digest('hex')!==sha256)throw Error('source mismatch')
  for(const map of [base,donor,main])assert.equal(map.get('/'+name),gitId('blob',bytes))
  return bytes.toString()
}
const worker=source('mou-sw.js','4f7221fafca81fe5cd4baf6bb917cb73d24c7c8c74799c6d6843f6b6711a7e61')
const icons=JSON.parse(source('manifest.webmanifest','2c05cbd2c3691cad0a4a000b717ef5f7477bd7ce84491a6223bed122bf885ffb')).icons.map(x=>x.src)
const paths=[...base.keys()].filter(path=>image.test(path))
const aliases=paths.filter(p=>p.startsWith('/takeru-gatari-'))
function restore(candidate,source){
  const copy=new Map(candidate)
  for(const path of paths){
    if(source.get(path)!==base.get(path))throw Error('unverified source')
    if(copy.has(path)&&copy.get(path)!==base.get(path))throw Error('collision')
    copy.set(path,source.get(path))
  }
  if(treeId(copy)!==pins.donor)throw Error('unexpected result')
  return copy
}

// One synthetic browser profile persists across virtual file-set switches.
// The same worker blob is shared, so switching does not force a reinstall.
async function profile(initial){
  const stores=new Map(),events={},origin='https://fixture.invalid'
  let files=initial
  const self={
    addEventListener:(name,fn)=>{events[name]=fn},
    skipWaiting:async()=>{},clients:{claim:async()=>{}}
  }
  const caches={
    keys:async()=>[...stores.keys()],delete:async name=>stores.delete(name),
    async open(name){
      if(!stores.has(name))stores.set(name,new Map())
      const entries=stores.get(name)
      return {
        match:async path=>entries.get(path)?.clone(),
        put:async(path,response)=>{entries.set(path,response.clone())},
      }
    }
  }
  let requests=0,offline=false
  const offlineError=new Error("synthetic network unavailable")
  async function route(input){
    const url=new URL(typeof input==='string'?input:input.url,origin)
    const path=url.pathname
    assert.equal(url.origin,origin)
    assert.ok(paths.includes(path)||['/reader.html','/reader.js'].includes(path))
    requests++
    if(offline)throw offlineError
    if(!files.has(path))return new Response('missing',{status:404})
    const mime={html:'text/html',js:'text/javascript',jpg:'image/jpeg'}[path.split('.').at(-1)]||'image/'+path.split('.').at(-1)
    return new Response('synthetic',{headers:{'Content-Type':mime}})
  }
  runInNewContext(worker,{URL,Response,self,location:{origin},caches,fetch:route},{timeout:1000})
  for(const key of ['install','activate']){
    let promise
    events[key]({waitUntil:p=>{promise=p}})
    assert.ok(promise)
    await promise
  }
  return async function visit(next,subset=paths,disconnected=false){
    offline=disconnected
    files=next
    const counts={ok:0,missing:0,hits:0,icons:0,aliases:0}
    for(const path of subset){
      const before=requests
      const request={method:'GET',mode:'same-origin',url:origin+path}
      let pending
      events.fetch({request,respondWith:p=>{pending=p}})
      let reply
      try{reply=await (pending??route(request))}
      catch(error){
        if(!offline||error!==offlineError)throw error
        counts.missing++
        continue
      }
      assert.ok([200,404].includes(reply.status))
      if(requests===before)counts.hits++
      if(reply.ok){
        counts.ok++
        if(icons.includes(path))counts.icons++
        if(aliases.includes(path))counts.aliases++
      }else counts.missing++
    }
    return counts
  }
}

test('pins, image paths, manifest icons and legacy pairs',()=>{
  assert.equal(paths.length,45)
  assert.equal(icons.length,2)
  assert.equal(aliases.length,4)
  assert.ok(icons.every(x=>paths.includes(x)))
  for(const path of aliases)assert.equal(base.get(path),base.get(path.replace('gatari','monogatari')))
  for(const [path,id] of base)assert.equal(donor.get(path),id)
  for(const [path,id] of main)assert.equal(donor.get(path),id)
})
test('reject truncated, duplicate, wrong tree and unexpected mode',()=>{
  const data=load('main')
  for(const bad of [data.slice(0,-1),data+data,load('base'),data.replace('100644','120000')]){
    assert.throws(()=>readInventory(bad,pins.main))
  }
})
test('refuse overwrite, missing source and unrelated extra entry',()=>{
  const incomplete=new Map(donor)
  incomplete.delete(paths[0])
  assert.throws(()=>restore(main,incomplete),/unverified/)
  assert.throws(()=>restore(new Map(main).set(paths[0],'0'.repeat(40)),donor),/collision/)
  assert.throws(()=>restore(new Map(main).set('/fake','0'.repeat(40)),donor),/unexpected/)
  assert.equal(treeId(main),pins.main)
})
const full={ok:45,missing:0,hits:0,icons:2,aliases:4}
const cold={ok:0,missing:45,hits:0,icons:0,aliases:0}
const warm={ok:28,missing:17,hits:28,icons:2,aliases:0}
test('cold main, repeated misses, then virtual rollback to base',async()=>{
  const visit=await profile(main)
  assert.deepEqual(await visit(main),cold)
  assert.deepEqual(await visit(main),cold)
  assert.deepEqual(await visit(base),full)
})
test('warm cache hides missing images, including both manifest icons',async()=>{
  for(const previous of [base,donor]){
    const visit=await profile(previous)
    assert.deepEqual(await visit(previous),full)
    assert.deepEqual(await visit(main),warm)
    assert.deepEqual(await visit(previous),{...full,hits:28})
  }
})
test('virtual repair and fresh-profile rollback have zero missing paths',async()=>{
  const fixed=restore(main,donor)
  assert.equal(treeId(fixed),pins.donor)
  assert.deepEqual(await (await profile(fixed))(fixed),full)
  assert.deepEqual(await (await profile(base))(base),full)
  assert.equal(treeId(main),pins.main)
})
test('icons-only visit masks exactly two absent paths',async()=>{
  const visit=await profile(base)
  assert.deepEqual(await visit(base,icons),{...full,ok:2,aliases:0})
  assert.deepEqual(await visit(main),{ok:2,missing:43,hits:2,icons:2,aliases:0})
})
test('file rollback while offline requires reconnection for uncached images',async()=>{
  const coldVisit=await profile(main)
  assert.deepEqual(await coldVisit(main),cold)
  assert.deepEqual(await coldVisit(base,paths,true),cold)
  assert.deepEqual(await coldVisit(base),full)
  assert.deepEqual(await coldVisit(base,paths,true),warm)
  const warmVisit=await profile(donor)
  assert.deepEqual(await warmVisit(donor),full)
  assert.deepEqual(await warmVisit(main,paths,true),warm)
  assert.deepEqual(await warmVisit(base,paths,true),warm)
  assert.deepEqual(await warmVisit(base),{...full,hits:28})
})
