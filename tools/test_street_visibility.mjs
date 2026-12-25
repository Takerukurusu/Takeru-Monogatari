import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {MAX_ART_RETRY,nextRetries,retryUrl,streetArtUrls,styleArtUrl} from "../sites-v23/app/street-visibility.ts"
const memoryArt={closet:"/outfit9/a.webp?v=1",stride:"/outfit9/b.webp?v=1",crouch:"/outfit9/c.webp?v=1"}
const urls=(o)=>streetArtUrls({suit:7,wear:7,space:0,legacy:true,memoryOutfit:9,memoryArt,...o})
test("retry is bound to the actual rendered URL for every outfit",()=>{
 assert.ok(urls({}).includes("/takeru.webp?v=21")) // idle suit 7
 assert.ok(urls({}).includes("/action.webp?v=21"))
 assert.ok(urls({suit:0,wear:0}).includes("/tunic-flap.webp?v=21"))
 assert.ok(urls({suit:4,wear:4}).includes("/rider.webp?v=21"))
 for(const f of ["closet","stride","crouch"])assert.ok(urls({suit:1,wear:1}).includes(`/${f}.webp?v=21`))
 for(const u of Object.values(memoryArt))assert.ok(urls({suit:9,wear:9}).includes(u))
 assert.ok(urls({space:1}).includes("/left.webp?v=21"))
 assert.ok(urls({space:1}).includes("/board-l.webp?v=21"))
 assert.ok(urls({space:0}).includes("/board.webp?v=21"))
 assert.ok(urls({legacy:false}).includes("/rider.webp?v=21")) // alternate fallback
 assert.equal(new Set(urls({suit:4,wear:7})).size,urls({suit:4,wear:7}).length)
})
test("only the failed resource retries; stale failures cannot pollute new state",()=>{
 let r={}
 r=nextRetries(r,"/park.webp?v=21",0)
 assert.deepEqual(r,{"/park.webp?v=21":1})
 assert.equal(retryUrl("/takeru.webp?v=21",r["/takeru.webp?v=21"]??0),"/takeru.webp?v=21")
 // late failure from attempt 0 after state moved on: no change
 assert.equal(nextRetries(r,"/park.webp?v=21",0),r)
 // failure for an outfit no longer worn only touches its own key
 const r2=nextRetries(r,"/closet.webp?v=21",0)
 assert.equal(r2["/park.webp?v=21"],1)
 // bounded
 let cap={"/a.webp?v=21":MAX_ART_RETRY}
 assert.equal(nextRetries(cap,"/a.webp?v=21",MAX_ART_RETRY),cap)
 assert.equal(retryUrl("/a.webp?v=21",2),"/a.webp?v=21&retry=2")
 assert.equal(retryUrl("/a.webp",1),"/a.webp?retry=1")
})
test("style URL extraction matches dress()/idle rendering",()=>{
 assert.equal(styleArtUrl({backgroundImage:"url(/rider.webp?v=21)"}),"/rider.webp?v=21")
 assert.equal(styleArtUrl({backgroundPosition:"0% 0%"}),"/takeru.webp?v=21")
 assert.equal(styleArtUrl(undefined),"/takeru.webp?v=21")
})
test("watchdog, cleanup and boardReady wiring in Street.tsx",()=>{
 const s=readFileSync(new URL("../sites-v23/app/Street.tsx",import.meta.url),"utf8")
 const css=readFileSync(new URL("../sites-v23/app/globals.css",import.meta.url),"utf8")
 assert.match(s,/if\(\(!ride&&!loading\)\|\|paused\|\|hidden\)return/) // never cancels while paused/hidden
 assert.match(s,/\[ride,loading,paused,hidden\]/) // re-arms on visible return
 assert.match(s,/for\(const t of timers\)clearTimeout\(t\)/)
 assert.match(s,/attempted\.current\.has/)
 assert.doesNotMatch(s,/assetRetry/) // no global retry counter
 assert.doesNotMatch(s,/boardReady\|\|!legacy/) // alternate companion also gated
 assert.match(css,/\.boardReady:is\(\.trip2,\.trip3\) \.actors\{visibility:hidden\}/)
 assert.match(css,/\.trip1:not\(\.boardReady\) \.actors\{animation:none\}/)
})
