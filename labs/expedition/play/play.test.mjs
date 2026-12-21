import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,apply,inspect,pack,save,banks,report,level,keys} from './engine.mjs'
import {copy} from './words.mjs'
import vm from 'node:vm'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
const disk=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}}
test('quest order, rewards, rollover and level thresholds',()=>{
 const s=fresh('A')
 assert.throws(()=>apply(s,'take',8))
 for(let i=0;i<9;i++){apply(s,'take',i);apply(s,'finish',i);assert.throws(()=>apply(s,'finish',i))}
 assert.equal(s.exp,590);assert.deepEqual([99,100,299,300,590].map(level),[1,2,2,3,3])
 apply(s,'advance',7);assert.deepEqual(s.done,[]);assert.equal(s.coins,1190)
 assert.deepEqual(inspect(pack(s,1)).state,s)
})
test('maintenance cap and identical annual periods',()=>{
 const s=fresh('A')
 apply(s,'income',2000)
 for(let i=0;i<3;i++)apply(s,'ride',500)
 assert.throws(()=>apply(s,'ride',1));apply(s,'service')
 assert.throws(()=>apply(s,'service'));assert.throws(()=>apply(s,'expense',2000))
 for(let i=0;i<12;i++)apply(s,'advance',30)
 apply(s,'expense',100);apply(s,'advance',6);apply(s,'ride',1)
 assert.equal(report(s).before.cost,1580);assert.equal(report(s).km,1)
})
test('stale writers, quota failure, interrupted readback, fallback',()=>{
 const d=disk(),s=fresh('A')
 save(d,0,s);apply(s,'memo','a');assert.throws(()=>save(d,0,s),/conflict/)
 assert.throws(()=>save({...d,setItem(){throw Error('quota')}},1,s),/quota/)
 assert.throws(()=>save({...d,setItem(){}},1,s),/storage/)
 save(d,1,s);d.setItem(keys[1],'broken')
 assert.equal(banks(d)[0].rev,1);assert.equal(banks(d)[1].status,'bad')
})
test('migration and invalid imports',()=>{
 const data={format:'NORTH-PLAY/1',rev:1,name:'A',actions:[['take',0,0]]}
 function fixture(){
  let h=2166136261
  for(const c of JSON.stringify(data))h=Math.imul(h^c.charCodeAt(0),16777619)
  return JSON.stringify({data,check:(h>>>0).toString(16)})
 }
 assert.deepEqual(inspect(fixture()).state.active,[0])
 assert.throws(()=>inspect(fixture().replace('take','fake')))
 data.actions[0][2]=3;assert.throws(()=>inspect(fixture()),/order/)
 assert.throws(()=>inspect('{}'));assert.throws(()=>fresh('<img>'))
})
test('translations share all keys and lists',()=>{
 for(const t of Object.values(copy)){
  assert.deepEqual(Object.keys(t).sort(),Object.keys(copy.en).sort())
  for(const k of Object.keys(t))if(Array.isArray(t[k]))assert.equal(t[k].length,copy.en[k].length)
 }
})
const dir=mkdtempSync(join(tmpdir(),'north-')),out=join(dir,'play.html')
execFileSync(process.execPath,[fileURLToPath(new URL('build.mjs',import.meta.url)),out])
const html=readFileSync(out,'utf8')
rmSync(dir,{recursive:true})
function launch(localStorage){
 const nodes={lang:{value:'zh'},name:{value:'A'},memo:{value:'<b>rain</b>'},km:{value:100}}
 const handlers={},get=k=>nodes[k]??={}
 const ctx={fillRect(){},createLinearGradient:()=>({addColorStop(){}})}
 get('canvas').getContext=()=>ctx
 const document={documentElement:{},querySelector:get,getElementById:get,addEventListener:(k,h)=>handlers[k]=h}
 const env=vm.createContext({document,localStorage,matchMedia:()=>({matches:true}),performance,confirm:()=>true,cancelAnimationFrame(){},clearTimeout(){},setTimeout(){}})
 vm.runInContext(html.split('<script>')[1].split('</script>')[0],env)
 return {get,click:(op,n=0)=>handlers.click({target:{closest:()=>({dataset:{op,n}})}}),change:(id,value,files)=>handlers.change({target:Object.assign(get(id),{id,value,files})}),read:x=>vm.runInContext(x,env)}
}
test('standalone script with simulated DOM, restore preview and reload',async()=>{
 assert.doesNotMatch(html,/https?:\/\/|\bfetch\(/)
 const d=disk(),{get,click,read,change}=launch(d)
 click('new');click('take');click('finish');click('tab',1);click('memo')
 assert.match(get('body').innerHTML,/&lt;b&gt;/)
 click('tab',2);click('ride');click('tab',3)
 assert.equal(read('state.km'),100)
 for(const lang of ['ja','en','zh']){
  await change('lang',lang)
  for(let i=0;i<5;i++){click('tab',i);assert.doesNotMatch(get('body').innerHTML,/undefined|NaN/)}
 }
 click('preview',1);assert.equal(read('state.km'),100);click('restore')
 assert.equal(launch(d).read('state.km'),0)
 await change('file','',[{size:10,text:async()=>'{}'}]);assert.equal(read('state.name'),'A')
 await change('file','',[{size:100,text:async()=>pack(fresh('B'),1)}])
 assert.equal(read('state.name'),'A');click('restore');assert.equal(launch(d).read('state.name'),'B')
})
test('blocked storage keeps the session playable',()=>{
 const {click,read}=launch(null)
 click('new');click('take');click('finish');assert.equal(read('state.exp'),30);assert.equal(read('warning'),'memory')
})
test('stamp visits do not write, unlock by play and survive replay in all languages',async()=>{
 const d=disk(),{click,read,change,get}=launch(d)
 click('new');click('tab',1);click('visit',3);assert.equal(read('destination'),0)
 for(let n=0;n<9;n++){click('tab',0);click('take',n);click('finish',n)}
 click('tab',2);click('ride');click('tab',1)
 const raw=JSON.stringify(banks(d))
 for(const lang of ['zh','ja','en']){
  await change('lang',lang)
  for(let i=0;i<4;i++){click('visit',i);assert.equal(read('destination'),i);assert.match(get('body').innerHTML,/4\/4/)}
 }
 assert.equal(JSON.stringify(banks(d)),raw)
 const again=launch(d)
 assert.equal(again.read('passport(state).every(Boolean)'),true)
 again.click('new');assert.equal(again.read('destination'),0)
})
