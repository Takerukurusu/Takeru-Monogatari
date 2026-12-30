// Real WebKit regression for the room's chase timer; fictional isolated room.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict")
const tool=require("node:module").createRequire(path.resolve(__dirname,"browser-lab/package.json"))
const {build}=tool("esbuild"),{webkit}=tool("playwright")
const app=path.resolve(__dirname,"../sites-v23/app"),pub=path.resolve(app,"../public")
const fixture=`
import {createRoot} from "react-dom/client"
import {HomeRoom} from "./home-room"
const root=createRoot(document.getElementById("root"))
window.renderRoom=(motion=true)=>root.render(<HomeRoom ja={false} hour={12} today="2026-12-27" motion={motion} onClose={()=>root.unmount()}/>)
window.renderRoom()
`
async function main(){
 const bundle=(await build({stdin:{contents:fixture,resolveDir:app,loader:"jsx"},bundle:true,write:false,jsx:"automatic",loader:{".css":"empty"}})).outputFiles[0].text
 const browser=await webkit.launch()
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:"no-preference"})
 await page.addInitScript(()=>{
  const nativeSet=window.setInterval.bind(window),nativeClear=window.clearInterval.bind(window)
  window.chaseTicks=0;window.chaseTimers=new Set()
  window.setInterval=(callback,delay,...args)=>{
   if(delay!==720)return nativeSet(callback,delay,...args)
   const id=nativeSet(()=>{window.chaseTicks++;callback(...args)},delay)
   window.chaseTimers.add(id);return id
  }
  window.clearInterval=id=>{window.chaseTimers.delete(id);nativeClear(id)}
  window.testHidden=false
  Object.defineProperty(document,"hidden",{configurable:true,get:()=>window.testHidden})
  window.setRoomHidden=value=>{window.testHidden=value;document.dispatchEvent(new Event("visibilitychange"))}
 })
 const errors=[];page.on("pageerror",e=>errors.push(String(e)))
 await page.route("**/*",r=>{
  const u=new URL(r.request().url())
  if(u.origin==="https://room.invalid"){
   if(u.pathname==="/")return r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+fs.readFileSync(path.join(app,"globals.css"),"utf8")+fs.readFileSync(path.join(app,"map-wall.css"),"utf8")+'</style><div class="vShell" id="root"></div><script src="/app.js"></script>'})
   if(u.pathname==="/app.js")return r.fulfill({contentType:"application/javascript",body:bundle})
   const f=path.resolve(pub,"."+u.pathname)
   if(f.startsWith(pub+path.sep)&&fs.existsSync(f)&&/\.(webp|png|svg)$/.test(f))return r.fulfill({path:f})
  }
  return r.abort()
 })
 await page.goto("https://room.invalid/")
 await page.getByRole("button",{name:"触碰骨灰盒",exact:true}).tap()
 await page.getByRole("button",{name:"两只猫一起玩"}).tap()
 await page.waitForFunction(()=>window.chaseTicks>=1)
 const snapshot=()=>page.evaluate(()=>({ticks:window.chaseTicks,timers:window.chaseTimers.size,cat:document.querySelector('[data-cat="rourou"]')?.getAttribute("style")}))
 await page.emulateMedia({reducedMotion:"reduce"})
 // Wait for the timer to actually clear instead of a fixed 200ms: under CI
 // load the media-change effect can land later, and sampling early would
 // fail on a timer that was about to stop. Baseline mode keeps the fixed
 // wait because there the timer is expected to keep running.
 if(process.env.EXPECT_BASELINE==="1")await page.waitForTimeout(200)
 else await page.waitForFunction(()=>window.chaseTimers.size===0,null,{timeout:5000})
 const before=await snapshot()
 await page.waitForTimeout(900)
 const after=await snapshot()
 if(process.env.EXPECT_BASELINE==="1"){
  assert.ok(after.ticks>before.ticks,"Baseline keeps ticking after reduced motion")
  assert.equal(after.timers,1)
  console.log("baseline: reduced motion still ticking",before.ticks,"→",after.ticks)
  return
 }
 assert.equal(before.timers,0);assert.deepEqual(after,before)
 await page.emulateMedia({reducedMotion:"no-preference"})
 await page.waitForFunction(t=>window.chaseTicks>t,after.ticks)
 await page.evaluate(()=>window.setRoomHidden(true))
 await page.waitForFunction(()=>window.chaseTimers.size===0,null,{timeout:5000})
 const hidden=await snapshot();assert.equal(hidden.timers,0)
 await page.waitForTimeout(900);assert.deepEqual(await snapshot(),hidden)
 await page.evaluate(()=>window.setRoomHidden(false))
 await page.waitForFunction(t=>window.chaseTicks>t,hidden.ticks)
 await page.evaluate(()=>window.renderRoom(false))
 await page.waitForFunction(()=>window.chaseTimers.size===0)
 const off=await snapshot();await page.waitForTimeout(900);assert.deepEqual(await snapshot(),off)
 await page.evaluate(()=>window.renderRoom(true))
 await page.waitForFunction(t=>window.chaseTicks>t,off.ticks)
 assert.equal((await snapshot()).timers,1)
 await page.getByRole("button",{name:"休息一下"}).tap()
 await page.waitForFunction(()=>window.chaseTimers.size===0,null,{timeout:5000})
 assert.equal((await snapshot()).timers,0)
 await page.getByRole("button",{name:"两只猫一起玩"}).tap()
 await page.waitForFunction(()=>window.chaseTimers.size===1)
 const started=Date.now()
 await page.waitForTimeout(1500);await page.evaluate(()=>window.renderRoom(false))
 await page.getByRole("button",{name:"两只猫一起玩"}).waitFor({timeout:12000})
 assert.ok(Date.now()-started<12500,"Deadline reset by motion toggle")
 assert.equal((await snapshot()).timers,0)
 await page.evaluate(()=>window.renderRoom(true))
 await page.getByRole("button",{name:"两只猫一起玩"}).tap()
 await page.waitForFunction(()=>window.chaseTimers.size===1)
 await page.getByRole("button",{name:"返回",exact:true}).tap()
 await page.waitForFunction(()=>window.chaseTimers.size===0,null,{timeout:5000})
 assert.equal((await snapshot()).timers,0);assert.deepEqual(errors,[])
 console.log("WebKit",browser.version(),"reduced-motion, hidden, global motion, stop, deadline, unmount PASS")
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
