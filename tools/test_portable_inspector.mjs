import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const html=readFileSync(new URL("./portable-inspector.html",import.meta.url),"utf8");
const script=html.match(/<script id="inspector">([\s\S]*?)<\/script>/)[1];
const ctx=vm.createContext({Blob,DataView,ArrayBuffer,Uint8Array,TextEncoder,crypto,Set,Array,Object,Number,Error});
vm.runInContext(script,ctx);
const {inspectBackup,makeDemo,digest}=ctx;
const fixture=()=>({format:"MOU-001/2",revision:3,exp:0,lv:1,sp:0,records:[{id:"fictional"}],log:[{task:{id:"fictional",section:0}}]});
const id="aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
async function envelope(data){return {data,digest:await digest(new TextEncoder().encode(JSON.stringify(data)))}}
async function packed(data,photos=[],parts=[]){
 const h=new Blob([JSON.stringify({backup:await envelope(data),photos})]);
 const len=new DataView(new ArrayBuffer(4));len.setUint32(0,h.size);
 return new Blob(["MOU2",len.buffer,h,...parts]);
}
test("demo and valid records JSON, with only metadata returned",async()=>{
 const result=await inspectBackup(await makeDemo());assert.equal(result.format,"MOU-001/2");assert.equal(result.mediaIncluded,true);assert.equal(result.revision,1);
 const d=fixture(),plain=await inspectBackup(new Blob([JSON.stringify(await envelope(d))]));
 assert.equal(plain.container,"JSON");assert.equal(plain.mediaIncluded,false);assert.equal(plain.events,1);
 assert.ok(!("data" in plain)&&!("log" in plain));
});
test("valid binary media has matching ordered index and hash",async()=>{
 const d=fixture();d.log.push({task:{section:15,next:id}},{task:{section:16,next:id}});
 const bytes=new Uint8Array([255,216,255,217]);
 const p={id,size:bytes.length,sha:await digest(bytes)};
 const r=await inspectBackup(await packed(d,[p],[bytes]));
 assert.equal(r.mediaRefs,1);assert.equal(r.mediaChecked,1);
 const json=await inspectBackup(new Blob([JSON.stringify(await envelope(d))]));
 assert.equal(json.mediaRefs,1);assert.equal(json.mediaChecked,0);
});
test("record digest tampering and unsupported version are rejected",async()=>{
 const d=fixture(),b=await envelope(d);b.data.revision=5;
 await assert.rejects(inspectBackup(new Blob([JSON.stringify(b)])),/DIGEST/);
 d.format="INVALID";await assert.rejects(inspectBackup(await packed(d)),/FORMAT/);
});
test("truncated, oversized header, invalid JSON and malformed structure are rejected",async()=>{
 await assert.rejects(inspectBackup(new Blob(["MOU2"])),/SIZE/);
 const len=new DataView(new ArrayBuffer(4));len.setUint32(0,0xffffffff);
 await assert.rejects(inspectBackup(new Blob(["MOU2",len.buffer,"{}"])),/HEADER/);
 await assert.rejects(inspectBackup(new Blob(["not json"])),/JSON/);
 const d=fixture();d.log=[null];await assert.rejects(inspectBackup(await packed(d)),/LAYOUT/);
});
test("media index, digest, length and trailing bytes are checked",async()=>{
 const d=fixture();d.log.push({task:{section:15,next:id}});
 const bytes=new Uint8Array([255,216,255,217]);
 const p={id,size:bytes.length,sha:await digest(bytes)};
 await assert.rejects(inspectBackup(await packed(d,[],[])),/MEDIA_INDEX/);
 await assert.rejects(inspectBackup(await packed(d,[{...p,size:50}],[bytes])),/MEDIA_INDEX/);
 await assert.rejects(inspectBackup(await packed(d,[p],[new Uint8Array([1,2,3,4])])),/MEDIA_DIGEST/);
 await assert.rejects(inspectBackup(await packed(d,[p],[bytes,new Uint8Array([1])])),/TRAILING/);
});
test("older supported record format is recognized and no outbound code/storage exists",async()=>{
 const d=fixture();d.format="MOU-001/1";
 assert.equal((await inspectBackup(await packed(d))).format,"MOU-001/1");
 assert.match(html,/connect-src 'none'/);
 assert.doesNotMatch(script,/\b(?:fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB)\b/);
 assert.doesNotMatch(html,/<script[^>]*\bsrc=|<form\b|https?:\/\//);
});
