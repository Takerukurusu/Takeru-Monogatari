import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
// QA17: offline copy removal / stale write races (synthetic model + source guards)
const vault=readFileSync(new URL("../sites-v23/app/vault.tsx",import.meta.url),"utf8")
const reader=readFileSync(new URL("../sites-v23/public/reader.js",import.meta.url),"utf8")
test("vault invalidates pending writes on removal and rejects stale rev",()=>{
 assert.match(vault,/gen\.current\+\+;try\{localStorage\.setItem\(genKey/)
 assert.match(vault,/addEventListener\("storage"/)
 assert.match(vault,/chain\.current\.then/)
 assert.match(vault,/未写回旧快照/)
})
test("reader clears on removal event and cancels pending unlock",()=>{
 assert.match(reader,/addEventListener\("storage"/)
 assert.match(reader,/localStorage\.getItem\(key\)!==snapshot/)
 assert.match(reader,/function cleared\(\)/)
})
test("model: removal during save does not recreate, older rev does not overwrite",()=>{
 let gen=0,stored={rev:2}
 const save=(g,rev,before)=>{if(g!==gen||(before&&!stored)||(stored&&stored.rev>rev))return false;stored={rev};return true}
 const before=stored,g=gen; gen++; stored=null
 assert.equal(save(g,3,before),false); assert.equal(stored,null)
 stored={rev:4}; assert.equal(save(gen,3,stored),false); assert.equal(stored.rev,4)
 assert.equal(save(gen,5,stored),true); assert.equal(stored.rev,5)
})
import vm from "node:vm"
// Behavioral: execute the real reader.js against a fake DOM + real WebCrypto.
async function fixtureSnapshot(){
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12))
 const material=await crypto.subtle.importKey("raw",new TextEncoder().encode("1234"),"PBKDF2",false,["deriveKey"])
 const secret=await crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations:600000},material,{name:"AES-GCM",length:256},false,["encrypt"])
 const plain={when:"2099-01-01 · REV 7",lv:3,exp:42,km:10,due:20,rows:[["SYNTH","fixture-row"]]}
 const data=await crypto.subtle.encrypt({name:"AES-GCM",iv},secret,new TextEncoder().encode(JSON.stringify(plain)))
 return JSON.stringify({when:plain.when,salt:[...salt],iv:[...iv],data:[...new Uint8Array(data)]})
}
function readerHarness(snapshot){
 const store=new Map(snapshot?[["mou-offline-1",snapshot]]:[])
 const listeners={}
 const el=()=>({hidden:false,value:"",textContent:"",children:[],append(c){this.children.push(c);this.textContent+=c.textContent}})
 const form=el(),out=el(),input=el()
 const document={hidden:false,querySelector:s=>({form,main:out,input}[s]),createElement:()=>el(),addEventListener:(t,f)=>{listeners[t]=f}}
 const window={addEventListener:(t,f)=>{listeners[t]=f}}
 const localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}
 vm.runInNewContext(reader,{document,window,localStorage,crypto,TextEncoder,TextDecoder})
 return {store,form,out,input,document,fire:(t,e)=>listeners[t](e)}
}
test("reader behavior: unlock renders, removal event clears, recreate reopens form",async()=>{
 const snap=await fixtureSnapshot(),h=readerHarness(snap)
 h.input.value="1234";await h.form.onsubmit({preventDefault(){}})
 assert.match(h.out.textContent,/fixture-row/);assert.equal(h.form.hidden,true)
 h.store.delete("mou-offline-1");h.fire("storage",{key:"mou-offline-1",newValue:null})
 assert.doesNotMatch(h.out.textContent,/fixture-row/);assert.equal(h.form.hidden,true)
 h.store.set("mou-offline-1",snap);h.fire("storage",{key:"mou-offline-1",newValue:snap})
 assert.equal(h.form.hidden,false)
})
test("reader behavior: removal during unlock prevents rendering",async()=>{
 const snap=await fixtureSnapshot(),h=readerHarness(snap)
 h.input.value="1234";const pending=h.form.onsubmit({preventDefault(){}})
 h.store.delete("mou-offline-1");h.fire("storage",{key:"mou-offline-1",newValue:null})
 await pending
 assert.doesNotMatch(h.out.textContent,/fixture-row/)
 assert.match(h.out.textContent,/没有离线快照/)
})
test("vault removal bumps stored generation so pending first save cannot write back",()=>{
 assert.match(vault,/genKey=key\+"-gen"/)
 assert.match(vault,/localStorage\.getItem\(genKey\)!==sg/)
 assert.match(vault,/setItem\(genKey/)
})
test("reader behavior: background during unlock relocks (QA06/QA20)",async()=>{
 const snap=await fixtureSnapshot()
 // Return before the pending unlock settles.
 const early=readerHarness(snap)
 early.input.value="1234";const p1=early.form.onsubmit({preventDefault(){}})
 early.document.hidden=true;early.fire("visibilitychange")
 early.document.hidden=false;early.fire("visibilitychange")
 await p1
 assert.doesNotMatch(early.out.textContent,/fixture-row/)
 assert.equal(early.form.hidden,false)
 // Return after it would have settled while hidden.
 const late=readerHarness(snap)
 late.input.value="1234";const p2=late.form.onsubmit({preventDefault(){}})
 late.document.hidden=true;late.fire("visibilitychange")
 await p2
 late.document.hidden=false;late.fire("visibilitychange")
 assert.doesNotMatch(late.out.textContent,/fixture-row/)
 assert.equal(late.form.hidden,false)
 // Fresh unlock after return still works.
 late.input.value="1234";await late.form.onsubmit({preventDefault(){}})
 assert.match(late.out.textContent,/fixture-row/)
})
test("vault checks both reader resources before saving (QA06/QA20)",()=>{
 assert.match(vault,/caches\.match\("\/reader\.html"\),caches\.match\("\/reader\.js"\)/)
 assert.match(vault,/离线阅读资源未就绪/)
 assert.match(vault,/原副本保留/)
})
test("QA22 failure completion does not erase a newly typed passphrase",async()=>{
 const snap=await fixtureSnapshot(),h=readerHarness(snap)
 h.input.value="wrong";const pending=h.form.onsubmit({preventDefault(){}})
 h.input.value="new-fixture-secret";h.input.oninput?.()
 await pending
 assert.equal(h.input.value,"new-fixture-secret");assert.equal(h.form.hidden,false)
})
test("QA22 success completion cannot show stale content after editing same input",async()=>{
 const snap=await fixtureSnapshot(),h=readerHarness(snap)
 h.input.value="1234";const pending=h.form.onsubmit({preventDefault(){}})
 h.input.value="new-fixture-secret";h.input.oninput?.()
 await pending
 assert.equal(h.input.value,"new-fixture-secret");assert.equal(h.form.hidden,false)
 assert.doesNotMatch(h.out.textContent,/fixture-row/)
})
test("QA22 typing and deleting back to initial value still invalidates pending",async()=>{
 const snap=await fixtureSnapshot(),h=readerHarness(snap)
 h.input.value="1234";const pending=h.form.onsubmit({preventDefault(){}})
 h.input.value="123";h.input.oninput?.()
 h.input.value="1234";h.input.oninput?.()
 await pending
 assert.equal(h.input.value,"1234");assert.equal(h.form.hidden,false)
 assert.doesNotMatch(h.out.textContent,/fixture-row/)
})

test("vault removal clears passphrase and reports storage failure truthfully",()=>{
 // Success path: removeItem inside try, cached label and pin both cleared.
 assert.match(vault,/try\{localStorage\.removeItem\(key\);Z\(""\)\;K\(""\)/)
 assert.match(vault,/本机副本已移除/)
 // Failure path: pin still cleared, cached label kept for retry, note shown.
 assert.match(vault,/catch\{K\(""\)\;N\(l\("本机副本未能移除，请重试。"/)
 assert.doesNotMatch(vault,/catch\{[^}]*Z\(""\)/)
})
