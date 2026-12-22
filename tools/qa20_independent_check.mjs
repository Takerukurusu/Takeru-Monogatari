import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {MusicController} from '../sites-v23/app/music-logic.ts';
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}}
const tick=()=>new Promise(r=>setImmediate(r));
const key='mou-offline-1',genKey=key+'-gen';
const vsrc=readFileSync('./sites-v23/app/vault.tsx','utf8')
const vscript=stripTypeScriptTypes(vsrc.slice(vsrc.indexOf(' function offline(){'),vsrc.indexOf(' return <section className="vault">')));
const hVault=({before=null,readerHtml=true,readerJs=true,rev=2}={})=>{
 const store=new Map(before?[[key,before]]:[]);const note=[],calls=[];
 const gate=deferred(),entered=deferred();
 const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
 const c={key,genKey,gen:{current:0},chain:{current:Promise.resolve()},rev,log:[],ja:false,restore:()=>({all:[],exp:2,lv:1}),bike:()=>({km:10,due:20}),pin:'inventedpin',tokyo:()=>'2099-01-01',W:()=>{},N:s=>note.push(s),Z:()=>{},K:()=>{},l:s=>s,localStorage,navigator:{serviceWorker:{controller:true}},caches:{match:async k=>{calls.push(k);return k==='/reader.html'?readerHtml:readerJs}},TextEncoder,crypto:{getRandomValues:a=>a,subtle:{importKey:async()=>{},deriveKey:async()=>{},encrypt:async()=>{entered.resolve();return gate.promise}}}}
 vm.runInNewContext(vscript,c);
 return {c,store,note,gate,entered,calls}
}
test('actual vault first save: cross-window remove generation visible before storage event',async()=>{
 const h=hVault();const p=h.c.offline();await h.entered.promise;h.store.set(genKey,'1');h.store.delete(key);h.gate.resolve(new Uint8Array([1]));await p;assert.equal(h.store.has(key),false);assert.match(h.note.at(-1),/未写回旧快照/)
})
test('actual vault overwrite: newer revision wins while encryption pending',async()=>{
 const h=hVault({before:JSON.stringify({when:'2099-01-01 · REV 1'})});const p=h.c.offline();await h.entered.promise;const recent=JSON.stringify({when:'2099-01-01 · REV 3'});h.store.set(key,recent);h.gate.resolve(new Uint8Array([1]));await p;assert.equal(h.store.get(key),recent);assert.match(h.note.at(-1),/未写回旧快照/)
})
test('actual vault: missing reader.js keeps old snapshot and no crypto/write',async()=>{
 const before=JSON.stringify({when:'2099-01-01 · REV 1'});const h=hVault({before,readerJs:false});await h.c.offline();assert.deepEqual(h.calls,['/reader.html','/reader.js']);assert.equal(h.store.get(key),before);assert.match(h.note.at(-1),/原副本保留/)
})
test('actual vault: both cached resources and unchanged generation allow new save',async()=>{
 const h=hVault();const p=h.c.offline();await h.entered.promise;h.gate.resolve(new Uint8Array([1]));await p;assert.equal(JSON.parse(h.store.get(key)).when,'2099-01-01 · REV 2');assert.match(h.note.at(-1),/已更新/)
})
const rsrc=readFileSync('./sites-v23/public/reader.js','utf8');
function hReader(){
 const snap1=JSON.stringify({salt:[1],iv:[1],data:[1]});const snap2=JSON.stringify({salt:[2],iv:[2],data:[2]});
 const store=new Map([[key,snap1]]),listeners={},gates=[];
 const el=()=>({hidden:false,value:'',textContent:'',append(c){this.textContent+=c.textContent}});
 const form=el(),out=el(),input=el(),doc={hidden:false,querySelector:s=>({form,main:out,input}[s]),createElement:el,addEventListener:(t,f)=>listeners[t]=f};
 vm.runInNewContext(rsrc,{document:doc,window:{addEventListener:(t,f)=>listeners[t]=f},localStorage:{getItem:k=>store.get(k)??null},TextEncoder,TextDecoder,crypto:{subtle:{importKey:async()=>{},deriveKey:async()=>{},decrypt:()=>{const d=deferred();gates.push(d);return d.promise}}}});
 const unlock=async()=>{input.value='inventedpin';const p=form.onsubmit({preventDefault(){}});await tick();return {p:()=>p,gate:gates.at(-1)}};
 const plain=s=>new TextEncoder().encode(JSON.stringify({when:'2099-01-01',lv:1,exp:1,km:1,due:2,rows:[[s]]}));
 const change=value=>{if(value===null)store.delete(key);else store.set(key,value);listeners.storage({key,newValue:value})};
 const visible=hidden=>{doc.hidden=hidden;listeners.visibilitychange()};
 return {form,out,input,unlock,plain,change,visible,snap1,snap2}
}
test('actual reader: pending unlock, background then foreground, stale completion does not render',async()=>{
 const h=hReader(),u=await h.unlock();h.visible(true);h.visible(false);u.gate.resolve(h.plain('OLD'));await u.p();assert.doesNotMatch(h.out.textContent,/OLD/);assert.equal(h.form.hidden,false)
})
test('actual reader: old pending unlock cannot hide recreated-snapshot unlock form',async()=>{
 const h=hReader(),u=await h.unlock();h.change(null);h.change(h.snap2);assert.equal(h.form.hidden,false);u.gate.resolve(h.plain('OLD'));await u.p();assert.doesNotMatch(h.out.textContent,/OLD/);assert.equal(h.form.hidden,false,'new snapshot exists, form must stay actionable')
})
test('actual reader: old unlock cannot clear newly successful unlock after background',async()=>{
 const h=hReader(),u=await h.unlock();h.visible(true);h.visible(false);const v=await h.unlock();v.gate.resolve(h.plain('NEW'));await v.p();assert.match(h.out.textContent,/NEW/);u.gate.resolve(h.plain('OLD'));await u.p();assert.match(h.out.textContent,/NEW/);assert.equal(h.form.hidden,true)
})
test('actual music different handle close/reopen: stale success cannot pause current or rewrite pref',async()=>{
 const gates=[deferred(),deferred()], calls=[{pause:0},{pause:0}],pref=[],revoke=[];let i=0;
 const c=new MusicController({loadAudio:()=>{const n=i++;return Promise.resolve({url:'A'+n,play:()=>gates[n].promise,pause:()=>calls[n].pause++})},loadCover:()=>Promise.resolve('C'+i),remember:x=>pref.push(x),revoke:x=>revoke.push(x)});
 const first=c.toggle();await tick();c.close();const second=c.toggle();await tick();gates[1].resolve();await second;const before=calls[1].pause;gates[0].resolve();await first;assert.equal(c.state,'playing');assert.equal(calls[1].pause,before);assert.deepEqual(pref,[false,true]);assert.ok(revoke.includes('A0'));assert.ok(!revoke.includes('A1'))
})
