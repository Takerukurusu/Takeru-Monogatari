import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {CATS_ART,MAX_ART_RETRY,MOTUAN_ART,WORKSHOP_ART,createArtRetryCoordinator,nextRetries,retryUrl,sceneryArtUrl,streetArtUrls,styleArtUrl} from "../sites-v23/app/street-visibility.ts"
const memoryArt={closet:"/outfit9/a.webp?v=1",stride:"/outfit9/b.webp?v=1",crouch:"/outfit9/c.webp?v=1"}
const urls=(o)=>streetArtUrls({suit:7,wear:7,space:0,legacy:true,memoryOutfit:9,memoryArt,...o})
test("retry is bound to the actual rendered URL for every outfit",()=>{
 assert.ok(urls({}).includes("/takeru.webp?v=21")) // idle suit 7
 assert.ok(urls({}).includes("/action.webp?v=22"))
 assert.ok(urls({suit:0,wear:0}).includes("/tunic-flap.webp?v=21"))
 assert.ok(urls({suit:4,wear:4}).includes("/rider.webp?v=21"))
 for(const f of ["closet","stride","crouch"])assert.ok(urls({suit:1,wear:1}).includes(`/${f}.webp?v=22`))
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
 assert.match(s,/coordinator\.current\?\.dispose\(\)/);assert.match(s,/committedRef\.current\[artUrl\(file\)\]/)
 assert.doesNotMatch(s,/useRef\(committed\);committedRef\.current=committed/) // no render-phase ref write (lint)
 assert.match(s,/useEffect\(\(\)=>\{committedRef\.current=committed\},\[committed\]\)/)
 assert.match(s,/createArtRetryCoordinator/)
 assert.doesNotMatch(s,/assetRetry/) // no global retry counter
 assert.doesNotMatch(s,/boardReady\|\|!legacy/) // alternate companion also gated
 assert.match(css,/\.boardReady:is\(\.trip2,\.trip3\) \.actors\{visibility:hidden\}/)
 assert.match(css,/\.trip1:not\(\.boardReady\) \.actors\{animation:none\}/)
})

test("coordinator: simultaneous fast+slow failures both retry, commit only on decode",async()=>{
 const pending=new Map(),timers=[],commits=[]
 const c=createArtRetryCoordinator({
  decode:url=>new Promise((res,rej)=>pending.set(url,{res,rej})),
  schedule:(fn,ms)=>{if(ms<4000)timers.push({fn,ms})},
  onCommit:(url,n)=>commits.push([url,n]),
 })
 const tick=async()=>{await Promise.resolve();await Promise.resolve()}
 c.ensure(["/park.webp?v=21","/takeru.webp?v=21"])
 pending.get("/park.webp?v=21").rej(new Error("fast"));await tick()
 assert.equal(timers.length,1)
 timers.shift().fn() // park retry1 starts while takeru still pending
 assert.ok(pending.has("/park.webp?v=21&retry=1"))
 assert.equal(c.committed("/park.webp?v=21"),0) // not committed before decode
 pending.get("/takeru.webp?v=21").rej(new Error("slow"));await tick()
 assert.equal(timers.length,1) // slow failure not lost
 timers.shift().fn()
 pending.get("/park.webp?v=21&retry=1").res();await tick()
 pending.get("/takeru.webp?v=21&retry=1").res();await tick()
 assert.deepEqual(commits.sort(),[["/park.webp?v=21",1],["/takeru.webp?v=21",1]])
})
test("coordinator: exhausted round reports never-succeeded; dispose stops scheduling",async()=>{
 const timers=[],commits=[]
 const c=createArtRetryCoordinator({
  decode:()=>Promise.reject(new Error("down")),
  schedule:(fn,ms)=>{if(ms<4000)timers.push(fn)},
  onCommit:(url,n)=>commits.push([url,n]),
 })
 const tick=async()=>{await Promise.resolve();await Promise.resolve()}
 c.ensure(["/board.webp?v=21"]);await tick()
 for(let i=0;i<MAX_ART_RETRY;i++){timers.shift()();await tick()}
 assert.equal(timers.length,0)
 assert.equal(c.committed("/board.webp?v=21"),0)
 assert.deepEqual(commits,[])
 const timers2=[]
 const c2=createArtRetryCoordinator({decode:()=>Promise.reject(new Error("x")),schedule:(fn,ms)=>{if(ms<4000)timers2.push(fn)},onCommit:()=>{}})
 c2.ensure(["/left.webp?v=21"]);c2.dispose();await tick()
 assert.equal(timers2.length,0)
})

test("coordinator: all fail, network returns, resetFailed succeeds; succeeded not reloaded",async()=>{
 let down=true;const timers=[],commits=[],exhausted=[],decoded=[]
 const c=createArtRetryCoordinator({
  decode:url=>{decoded.push(url);return down?Promise.reject(new Error("off")):Promise.resolve()},
  schedule:(fn,ms)=>{if(ms<4000)timers.push(fn)},
  onCommit:(url,n)=>commits.push([url,n]),
  onExhausted:url=>exhausted.push(url),
 })
 const tick=async()=>{await Promise.resolve();await Promise.resolve()}
 c.ensure(["/park.webp?v=21"]);await tick()
 for(let i=0;i<MAX_ART_RETRY;i++){timers.shift()();await tick()}
 assert.deepEqual(exhausted,["/park.webp?v=21"])
 assert.equal(c.everSucceeded("/park.webp?v=21"),false)
 down=false;c.resetFailed(["/park.webp?v=21"]);await tick()
 assert.equal(c.everSucceeded("/park.webp?v=21"),true)
 assert.deepEqual(commits,[["/park.webp?v=21",4]])
 const before=decoded.length
 c.resetFailed(["/park.webp?v=21"]);await tick()
 assert.equal(decoded.length,before) // succeeded art never reloads
})
test("coordinator: decode timeout retries, late callback ignored",async()=>{
 const pending=new Map(),timers=[],commits=[]
 const c=createArtRetryCoordinator({
  decode:url=>new Promise((res,rej)=>pending.set(url,{res,rej})),
  schedule:(fn,ms)=>timers.push({fn,ms}),
  onCommit:(url,n)=>commits.push([url,n]),
 })
 const tick=async()=>{await Promise.resolve();await Promise.resolve()}
 c.ensure(["/takeru.webp?v=21"])
 timers.find(t=>t.ms===4000).fn() // timeout fires, decode never settled
 timers.find(t=>t.ms<4000).fn() // retry attempt 1
 pending.get("/takeru.webp?v=21").res();await tick() // late success ignored
 assert.deepEqual(commits,[])
 pending.get("/takeru.webp?v=21&retry=1").res();await tick()
 assert.deepEqual(commits,[["/takeru.webp?v=21",1]])
})
test("coordinator: online/foreground during backoff cannot spawn a stale retry chain",async()=>{
 // Regression (Shiyin review of head 4b1774a0): park fails, backoff timer
 // pending, resetFailed fires first and succeeds, then the old timer
 // started a parallel chain that eventually reported exhausted even
 // though the art had recovered.
 let down=true;const timers=[],commits=[],exhausted=[],decoded=[]
 const c=createArtRetryCoordinator({
  decode:url=>{decoded.push(url);return down?Promise.reject(new Error("off")):Promise.resolve()},
  schedule:(fn,ms)=>{if(ms<4000)timers.push(fn)},
  onCommit:(url,n)=>commits.push([url,n]),
  onExhausted:url=>exhausted.push(url),
 })
 const tick=async()=>{await Promise.resolve();await Promise.resolve()}
 c.ensure(["/park.webp?v=21"]);await tick() // attempt 0 fails, backoff pending
 assert.equal(timers.length,1)
 down=false
 c.resetFailed(["/park.webp?v=21"]);await tick() // mid-round: must not restart
 c.resetFailed(["/park.webp?v=21"]);await tick() // duplicate event: still no-op
 assert.deepEqual(decoded,["/park.webp?v=21"])
 timers.shift()();await tick() // the round's own timer retries and succeeds
 assert.deepEqual(decoded,["/park.webp?v=21","/park.webp?v=21&retry=1"])
 assert.deepEqual(commits,[["/park.webp?v=21",1]])
 assert.deepEqual(exhausted,[]) // never reports exhausted after recovery
 assert.equal(timers.length,0)
})
test("coordinator: exhausted round reopened once; stale timers after success are inert",async()=>{
 let down=true;const timers=[],commits=[],exhausted=[],decoded=[]
 const c=createArtRetryCoordinator({
  decode:url=>{decoded.push(url);return down?Promise.reject(new Error("off")):Promise.resolve()},
  schedule:(fn,ms)=>{if(ms<4000)timers.push(fn)},
  onCommit:(url,n)=>commits.push([url,n]),
  onExhausted:url=>exhausted.push(url),
 })
 const tick=async()=>{await Promise.resolve();await Promise.resolve()}
 c.ensure(["/board.webp?v=21"]);await tick()
 for(let i=0;i<MAX_ART_RETRY;i++){timers.shift()();await tick()}
 assert.deepEqual(exhausted,["/board.webp?v=21"])
 down=false
 c.resetFailed(["/board.webp?v=21"]);await tick()
 c.resetFailed(["/board.webp?v=21"]);await tick() // duplicate: succeeded, no reload
 assert.equal(c.everSucceeded("/board.webp?v=21"),true)
 assert.deepEqual(exhausted,["/board.webp?v=21"]) // no second exhausted report
 const before=decoded.length
 for(const fn of timers.splice(0))fn()
 await tick()
 assert.equal(decoded.length,before) // any stale timer decodes nothing
})

test("CSS var art: legacy motuan/cats, workshop for all, scenery by phase only",()=>{
 // Legacy street renders the Motuan atlas (.motuan span, digital mask)
 // and cats atlas (Kitty); alternate companions must not load either.
 assert.ok(urls({legacy:true}).includes(MOTUAN_ART))
 assert.ok(urls({legacy:true}).includes(CATS_ART))
 assert.ok(!urls({legacy:false}).includes(MOTUAN_ART))
 assert.ok(!urls({legacy:false}).includes(CATS_ART))
 assert.equal(MOTUAN_ART,"/motuan.webp?v=23")
 assert.equal(CATS_ART,"/cats.webp?v=21")
 // Workshop backdrop is decoded on depart for every companion, from the
 // same committed attempt the coordinator retries.
 assert.ok(urls({legacy:true}).includes(WORKSHOP_ART))
 assert.ok(urls({legacy:false}).includes(WORKSHOP_ART))
 assert.equal(WORKSHOP_ART,"/workshop.webp?v=21")
 // Scenery mapping mirrors .home .art .land p0-p5; Scene ensures only
 // the current location URL, never all five.
 assert.deepEqual([0,1,2,3,4,5].map(sceneryArtUrl),
  ["/dusk.webp","/dawn.webp","/day.webp","/sunset.webp","/dusk.webp","/midnight.webp"])
 assert.equal(sceneryArtUrl(99),"/dusk.webp")
 const widgets=readFileSync(new URL("../sites-v23/app/widgets.tsx",import.meta.url),"utf8")
 assert.match(widgets,/const original=sceneryArtUrl\(location\),climate=legacyClimate\(location,phase,original\),neutral=useOptionalSceneArt\(climate.neutral\?climate.source:null\),scenery=neutral\?\?original/)
 assert.match(widgets,/useArtRetry\(\[scenery\]\)/)
 assert.match(widgets,/"--scenery-art":"url\("\+retryUrl\(scenery,artCommitted\[scenery\]\?\?0\)/)
})
test("globals.css var fallbacks keep original URLs; containers inject committed retry",()=>{
 const css=readFileSync(new URL("../sites-v23/app/globals.css",import.meta.url),"utf8")
 const street=readFileSync(new URL("../sites-v23/app/Street.tsx",import.meta.url),"utf8")
 // Every motuan/cats/workshop/scenery consumer reads the var and falls
 // back to the exact original URL, so uncoordinated containers (room,
 // status avatar, fx kitten) keep the original cache key unchanged.
 assert.equal([...css.matchAll(/var\(--motuan-art,url\(\/motuan\.webp\?v=23\)\)/g)].length,4)
 assert.equal([...css.matchAll(/var\(--cats-art,url\(\/cats\.webp\?v=21\)\)/g)].length,2)
 assert.equal([...css.matchAll(/var\(--workshop-art,url\(\/workshop\.webp\?v=21\)\)/g)].length,2)
 for(const name of ["dusk","dawn","day","sunset","midnight"])
  assert.ok(css.includes(`var(--scenery-art,url(/${name}.webp))`),name)
 // No unversioned workshop cache key remains (carLink unified to ?v=21).
 assert.doesNotMatch(css,/url\(\/workshop\.webp\)/)
 assert.match(css,/\.digitalMask\{[^}]*mask-image:var\(--motuan-art,url\(\/motuan\.webp\?v=23\)\);mask-position:0 0;mask-size:800% 1100%;mask-repeat:no-repeat/)
 // Street legacy container and Workshop container follow committed attempts.
 assert.match(street,/const cssArtVars=legacy\?\{"--motuan-art":"url\("\+retryUrl\(MOTUAN_ART,committed\[MOTUAN_ART\]\?\?0\)/)
 assert.match(street,/"--cats-art":"url\("\+retryUrl\(CATS_ART,committed\[CATS_ART\]\?\?0\)/)
 assert.match(street,/useArtRetry\(companion==="motuan"\?\[WORKSHOP_ART,MOTUAN_ART\]:\[WORKSHOP_ART\]\)/)
 assert.match(street,/"--workshop-art":"url\("\+retryUrl\(WORKSHOP_ART,artCommitted\[WORKSHOP_ART\]\?\?0\)/)
 // Depart decode already reads the committed attempt per file; workshop
 // is in that list and now also in the coordinator set above.
 assert.match(street,/"workshop"\]\)\.map\(file=>\{const img=new Image\(\);img\.src=retryUrl\(artUrl\(file\),committedRef\.current\[artUrl\(file\)\]\?\?0\)/)
})
