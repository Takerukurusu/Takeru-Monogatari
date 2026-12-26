import test from "node:test";import assert from "node:assert/strict";import {readFileSync} from "node:fs";import {createSpeechSession,prefersKeyboardDictation} from "../sites-v23/app/speech-control.ts";
test("iOS/iPadOS avoid browser speech API, UI uses the guard",()=>{
 assert.equal(prefersKeyboardDictation({userAgent:"iPhone Safari"}),true);
 assert.equal(prefersKeyboardDictation({userAgent:"iPad Safari"}),true);
 assert.equal(prefersKeyboardDictation({userAgent:"Macintosh",maxTouchPoints:5}),true);
 assert.equal(prefersKeyboardDictation({userAgent:"Macintosh",maxTouchPoints:0}),false);
 const ui=readFileSync(new URL("../sites-v23/app/ai-assist.tsx",import.meta.url),"utf8");
 assert.match(ui,/prefersKeyboardDictation\(navigator\)\|\|!speechSupported/);assert.match(ui,/inputRef\.current\?\.focus\(\)/);assert.match(ui,/visibilitychange/);assert.match(ui,/pagehide/);assert.match(ui,/onToggle=/);
});
test("single session, stale callbacks, watchdogs and unmount",()=>{
 let now=0,id=0;const timers=new Map,events=[],recs=[];const clock={set:(f,ms)=>{timers.set(++id,{f,t:now+ms});return id},clear:i=>timers.delete(i)};const tick=ms=>{now+=ms;for(const [i,x] of [...timers])if(x.t<=now){timers.delete(i);x.f()}};
 class Fake{constructor(){recs.push(this)}start(){}stop(){this.stopped=true}abort(){this.aborted=true}}
 const s=createSpeechSession({listening:v=>events.push(["listening",v]),text:v=>events.push(["text",v]),finished:v=>events.push(["finished",v])},clock);
 assert.equal(s.start(Fake,"zh-CN"),true);assert.equal(s.start(Fake,"zh-CN"),false);assert.equal(recs.length,1);const a=recs[0],oldEnd=a.onend;a.onresult({results:[[{transcript:"a".repeat(450)}]]});assert.equal(events.at(-1)[1].length,400);s.stop();assert.equal(s.isActive(),true);assert.equal(a.stopped,true);tick(1500);assert.equal(s.isActive(),false);assert.equal(a.aborted,true);
 assert.equal(s.start(Fake,"ja-JP"),true);oldEnd();assert.equal(s.isActive(),true);recs.at(-1).onend();assert.equal(timers.size,0);assert.equal(s.isActive(),false);
 assert.equal(s.start(Fake,"zh-CN"),true);tick(15000);assert.equal(s.isActive(),false);assert.equal(recs.at(-1).aborted,true);
 class BadCtor{constructor(){throw Error("no")}}assert.equal(s.start(BadCtor,"ja-JP"),false);assert.equal(events.at(-1)[1],"error");class BadStart extends Fake{start(){throw Error("denied")}}assert.equal(s.start(BadStart,"ja-JP"),false);assert.equal(s.isActive(),false);
 assert.equal(s.start(Fake,"ja-JP"),true);const c=recs.at(-1),oldResult=c.onresult;s.cancel(false);const n=events.length;oldResult({results:[[{transcript:"stale"}]]});assert.equal(s.isActive(),false);assert.equal(c.aborted,true);assert.equal(events.length,n);assert.equal(timers.size,0);
});
