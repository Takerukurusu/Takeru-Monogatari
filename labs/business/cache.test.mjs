import {test} from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'

const origin='https://fixture.invalid'
const code=readFileSync(new URL('../../sites-v23/public/mou-sw.js',import.meta.url),'utf8')
function fixture(){
 const handlers={}, entries=new Map(), calls=[], deleted=[]
 const f={entries,calls,deleted}
 const storage={
  open:async()=>{if(f.unavailable)throw Error('no storage')
   return {match:async k=>entries.get(k)?.clone(),put:async(k,v)=>{
    if(f.full)throw Error('quota')
    entries.set(k,v)
   }}},
  keys:async()=>['mou-art-old','unrelated'],
  delete:async k=>deleted.push(k)
 }
 const reply=(path,policy='public',type=path.endsWith('.js')?'application/javascript':'text/html',body='fixture')=>
  new Response(body,{headers:{'Content-Type':type,'Cache-Control':policy}})
 const fakeFetch=async r=>{
  const path=typeof r==='string'?r:new URL(r.url).pathname
  calls.push(path)
  if(f.offline)throw Error('offline')
  return f.next??reply(path)
 }
 const self={addEventListener:(k,v)=>handlers[k]=v,skipWaiting(){},clients:{claim(){f.claimed=true}}}
 vm.runInNewContext(code,{URL,Response,self,location:{origin},caches:storage,fetch:fakeFetch},{timeout:1000})
 f.get=(path,method='GET',mode='same-origin')=>{
  let result
  handlers.fetch({request:{url:new URL(path,origin).href,method,mode},respondWith:p=>{result=p}})
  return result
 }
 f.run=event=>new Promise(resolve=>handlers[event]({waitUntil:resolve}))
 f.reply=reply
 return f
}
test('nonpublic, query, cross-origin and non-GET requests bypass the worker',()=>{
 const f=fixture()
 for(const args of [['/api'],['/profile'],['/private/image'],['/reader.js?mock=1'],['https://other.invalid/reader.js'],['/reader.js','POST'],['/?mock=1','GET','navigate']])
  assert.equal(f.get(...args),undefined)
 assert.equal(f.calls.length+f.entries.size,0)
})
test('sensitive or mislabelled responses never populate storage',async()=>{
 for(const policy of ['private','public, No-Store','max-age=60, PRIVATE="x"','no-store, max-age=600','public']){
  const f=fixture()
  f.next=f.reply('/reader.js',policy,policy==='public'?'text/html':'text/javascript')
  await f.get('/reader.js')
  assert.equal(f.entries.size,0)
 }
})
test('cached no-store data cannot be served as a hit',async()=>{
 const f=fixture()
 f.entries.set('/reader.js',f.reply('/reader.js','no-store','text/javascript','hidden'))
 assert.equal(await (await f.get('/reader.js')).text(),'fixture')
 assert.deepEqual(f.calls,['/reader.js'])
})
test('storage denial or quota does not break loading the reader',async()=>{
 for(const key of ['unavailable','full']){
  const f=fixture(); f[key]=true
  assert.equal((await f.get('/reader.js')).status,200)
  assert.equal(f.entries.size,0)
 }
})
test('activation preserves unrelated caches',async()=>{
 const f=fixture(); await f.run('activate')
 assert.deepEqual(f.deleted,['mou-art-old']);assert.equal(f.claimed,true)
})
test('offline fallback requires both parts and otherwise returns uncacheable 503',async()=>{
 for(const missing of [null,'/reader.js','/reader.html','both']){
  const f=fixture();await f.run('install')
  assert.equal(f.entries.size,2)
  if(missing==='both') f.entries.clear()
  else if(missing) f.entries.delete(missing)
  f.offline=true
  const response=await f.get('/','GET','navigate')
  assert.equal(response.status,missing?503:200)
  if(missing)assert.equal(response.headers.get('cache-control'),'no-store')
  else assert.equal(await response.text(),'fixture')
  assert.equal(f.entries.has('/'),false)
 }
})
test('online navigation does not store a personalized document',async()=>{
 const f=fixture()
 f.next=f.reply('/','private','text/html','fixture-private')
 assert.equal(await (await f.get('/','GET','navigate')).text(),'fixture-private')
 assert.equal(f.entries.size,0)
})
