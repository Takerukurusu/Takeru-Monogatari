import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {pathToFileURL,fileURLToPath} from 'node:url'
const cwd=fileURLToPath(new URL("../sites-v23/",import.meta.url)).replace(/\/$/,"")
const get=async p=>import(pathToFileURL(cwd+'/'+p))
const {createArtRetryCoordinator,streetArtUrls,styleArtUrl}=await get('app/street-visibility.ts')
const {MEMORY_ART,MEMORY_WALK,MEMORY_PET_PAIR}=await get('app/outfit-nine.ts')
const {regularPassingUrl,HELMET_WALK_PAIR,outfitEmoteUrl,regularPassingStyle,helmetWalkingStyle,outfitEmoteStyle}=await get('app/outfit-motion.ts')
const tick=async()=>{await Promise.resolve();await Promise.resolve()}
test('nine outfits, both bays and all companions use shipped URLs including newly approved art',()=>{
 for(const suit of [0,1,2,3,4,5,6,7,9])for(const legacy of [true,false])for(const space of [0,1]){
  const core=streetArtUrls({suit,wear:suit,space,legacy,memoryOutfit:9,memoryArt:MEMORY_ART})
  const extra=[...Object.values(HELMET_WALK_PAIR),regularPassingUrl(suit),outfitEmoteUrl(suit)]
  if(suit===9){extra.push(MEMORY_WALK);if(legacy)extra.push(...Object.values(MEMORY_PET_PAIR))}
  for(const url of [...core,...extra].filter(Boolean))assert.ok(existsSync(cwd+'/public'+url.split('?')[0]),url)
 }
 assert.equal(outfitEmoteUrl(1),'/outfit-pass/outfit1-emotes.webp?v=3')
 assert.equal(outfitEmoteUrl(2),'/outfit-pass/outfit2-emotes.webp?v=2')
 assert.equal(styleArtUrl(outfitEmoteStyle(1,'rain')),outfitEmoteUrl(1))
 assert.equal(styleArtUrl(regularPassingStyle(3)),regularPassingUrl(3))
 assert.equal(styleArtUrl(helmetWalkingStyle('pass',true)),HELMET_WALK_PAIR.pass)
})
test('original and retry successes update actual V38 ready map, pair guards and no healthy reload',async()=>{
 const ready=[],commits=[],errors=[],timers=[],req=[]
 const c=createArtRetryCoordinator({decode:url=>{req.push(url);return url.includes('retry')||url.includes('helmet')?Promise.resolve():Promise.reject(new Error('simulated'))},schedule:(fn,ms)=>{if(ms<4000)timers.push(fn)},onCommit:(u,n)=>commits.push([u,n]),onReady:(u,n)=>ready.push([u,n]),onExhausted:u=>errors.push(u)})
 const sources=[...Object.values(MEMORY_ART),MEMORY_WALK,...Object.values(MEMORY_PET_PAIR),...Object.values(HELMET_WALK_PAIR),outfitEmoteUrl(1),regularPassingUrl(2)]
 c.ensure(sources);await tick()
 while(timers.length){timers.shift()();await tick()}
 assert.deepEqual(new Set(ready.map(x=>x[0])),new Set(sources))
 assert.equal(commits.length,sources.length-2)
 assert.equal(errors.length,0)
 assert.ok(Object.values(HELMET_WALK_PAIR).every(u=>c.everSucceeded(u)))
 const before=req.length;c.resetFailed(sources);await tick();assert.equal(req.length,before)
})
test('online backoff does not restart, confirmed success invalidates old timer',async()=>{
 let down=true;const pending=[],ready=[],errors=[],decoded=[]
 const c=createArtRetryCoordinator({decode:url=>{decoded.push(url);return down?Promise.reject(Error('fail')):Promise.resolve()},schedule:(f,ms)=>{if(ms<4000)pending.push(f)},onCommit:()=>{},onReady:(u,n)=>ready.push([u,n]),onExhausted:u=>errors.push(u)})
 const url='/park.webp?v=21';c.ensure([url]);await tick();assert.equal(pending.length,1)
 down=false;c.resetFailed([url]);c.resetFailed([url]);await tick();assert.equal(decoded.length,1)
 pending.shift()();await tick();assert.deepEqual(ready,[[url,1]]);assert.equal(errors.length,0);assert.equal(decoded.length,2)
})
test('real integration preserves V38 render paths and guarded trip hiding, no unguarded CSS',()=>{
 const s=readFileSync(cwd+'/app/Street.tsx','utf8'),css=readFileSync(cwd+'/app/globals.css','utf8')
 for(const value of ['regularPassingUrl','HELMET_WALK_PAIR','outfitEmoteUrl','memoryWalkFrame','MEMORY_PET_PAIR','MotuanSleep','companionMotion(companion,walking','withRetry(heroBase,heroUrl)','withRetry(petFrame as CSSProperties,petUrl)','withRetry({},parkedUrl)','withRetry({},boardUrl)','withRetry({},artUrl("rider"))','committedRef.current[artUrl(file)]'])assert.ok(s.includes(value),value)
 assert.match(s,/legacy&&<b style=/)
 assert.match(s,/Object.values\(MEMORY_PET_PAIR\).every\(src=>ready\[src\]\)/)
 assert.match(s,/Object.values\(HELMET_WALK_PAIR\).every\(src=>ready\[src\]\)/)
 assert.match(css,/\.streetStage\.boardReady:is\(\.trip2,\.trip3\) \.actors\{visibility:hidden\}/)
 assert.match(css,/\.streetStage\.boardReady:is\(\.trip2,\.trip3\) \.scooter>span\{opacity:0\}/)
 assert.doesNotMatch(css,/\.streetStage:is\(\.trip2,\.trip3\) \.actors\{visibility:hidden\}/)
 assert.match(css,/\.streetStage\.alternateCompanion:is\(\.trip2,\.trip3\) \.scooter>span\{opacity:1\}/)
})
test('renewed rounds never repeat failed URLs, even after timeout and duplicate online',async()=>{
 const timers=[],requests=[],errors=[],ready=[]
 let fail=true
 const jobs=[]
 const c=createArtRetryCoordinator({decode:url=>{requests.push(url);return new Promise((resolve,reject)=>jobs.push({resolve,reject}))},schedule:(f,ms)=>timers.push({f,ms}),onCommit:()=>{},onReady:(u,n)=>ready.push([u,n]),onExhausted:u=>errors.push(u)})
 const url='/park.webp?v=21'
 const nextBackoff=()=>{const i=timers.findIndex(x=>x.ms<4000);assert.notEqual(i,-1);timers.splice(i,1)[0].f()}
 c.ensure([url]);await tick()
 for(let i=0;i<4;i++){
  jobs.shift().reject(Error('offline'));await tick()
  if(i<3){c.resetFailed([url]);c.resetFailed([url]);nextBackoff();await tick()}
 }
 assert.deepEqual(requests,[url,url+'&retry=1',url+'&retry=2',url+'&retry=3'])
 assert.equal(errors.length,1)
 c.resetFailed([url]);c.resetFailed([url]);await tick()
 assert.equal(requests.at(-1),url+'&retry=4')
 // Timeout the fifth decode. All stale timers from the first round are harmless.
 for(const t of timers.splice(0).filter(t=>t.ms===4000))t.f()
 await tick(); const late=jobs.shift();late.resolve();await tick()
 assert.equal(c.everSucceeded(url),false)
 nextBackoff();await tick()
 assert.equal(requests.at(-1),url+'&retry=5');jobs.shift().resolve();await tick()
 assert.deepEqual(ready,[[url,5]]);assert.equal(c.committed(url),5)
 assert.equal(new Set(requests).size,requests.length)
 const count=requests.length;c.resetFailed([url]);c.ensure([url]);await tick();assert.equal(requests.length,count)
})
test('asset cache namespace advances without widening cache scope, all Motuan CSS URLs consistent',()=>{
 const sw=readFileSync(cwd+'/public/mou-sw.js','utf8'),css=readFileSync(cwd+'/app/globals.css','utf8'),manifest=JSON.parse(readFileSync(cwd+'/public/motuan/manifest.json','utf8'))
 assert.match(sw,/mou-art-takeru-monogatari-v65-3/)
 assert.match(sw,/url\.origin!==location\.origin\|\|e\.request\.method!=="GET"\|\|url\.search\)return/)
 assert.doesNotMatch(css,/motuan\.webp\?v=22/)
 assert.equal([...css.matchAll(/url\(\/motuan\.webp\?v=23\)/g)].length,4)
 assert.match(JSON.stringify(manifest),/motuan\.webp\?v=23/)
})
