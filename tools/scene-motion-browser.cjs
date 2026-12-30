// Real Scene mobile browser regression, local fictional fixture and existing public artwork.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict")
const tool=require("node:module").createRequire(path.resolve(__dirname,"browser-lab/package.json"))
const {build}=tool("esbuild"),{webkit}=tool("playwright")
const app=path.resolve(__dirname,"../sites-v23/app"),pub=path.resolve(app,"../public")
const fixture=`
import {useEffect} from "react"
import {createRoot} from "react-dom/client"
import {Scene} from "./widgets"
const root=createRoot(document.getElementById("root"))
// Unique render-confirmation marker per setScene request. It is only set
// from an effect after that render commits, never synchronously in
// setScene, so waiting on it proves the new scene actually rendered
// instead of sampling the previous scene's already-matching state.
window.__sceneSeq=0
window.__committedSeq=0
function CommitMark({seq}){useEffect(()=>{window.__committedSeq=seq},[seq]);return null}
window.setScene=(hour,month,theme,weather,motion=true)=>{const seq=++window.__sceneSeq;root.render(<div className="home"><Scene hour={hour} month={month} theme={theme} weather={weather} motion={motion}/><CommitMark seq={seq}/><button id="touch">tap</button></div>);return seq}
window.setScene(21,12,2,7,true)
`
async function main(){
 const bundle=(await build({stdin:{contents:fixture,resolveDir:app,loader:"jsx"},bundle:true,write:false,jsx:"automatic",loader:{".css":"empty"}})).outputFiles[0].text
 const baseline=process.env.SCENE_BASELINE==="1"
 const css=["globals.css","map-wall.css","street-particles.css"].map(f=>baseline&&f==="street-particles.css"?require("node:child_process").execFileSync("git",["show","HEAD:sites-v23/app/"+f],{cwd:path.resolve(app,"../.."),encoding:"utf8"}):fs.readFileSync(path.join(app,f),"utf8")).join("\n")
 const browser=await webkit.launch()
 const results=[]
 try{
 for(const width of [320,390,430]){
  const page=await browser.newPage({viewport:{width,height:844},hasTouch:true,isMobile:true,reducedMotion:"no-preference"})
  const errors=[];page.on("pageerror",e=>errors.push(String(e)))
  await page.addInitScript(()=>{window._hidden=false;Object.defineProperty(document,"hidden",{configurable:true,get:()=>window._hidden});window.setHidden=value=>{window._hidden=value;document.dispatchEvent(new Event("visibilitychange"))}})
  await page.route("**/*",r=>{
   const u=new URL(r.request().url())
   if(u.origin==="https://scene.invalid"){
    if(u.pathname==="/")return r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style><div id="root"></div><script src="/fixture.js"></script>'})
    if(u.pathname==="/fixture.js")return r.fulfill({contentType:"application/javascript",body:bundle})
    const file=path.resolve(pub,"."+u.pathname)
    if(file.startsWith(pub+path.sep)&&fs.existsSync(file)&&/\.(webp|png|svg)$/.test(file))return r.fulfill({path:file})
   }
   return r.abort()
  })
  await page.goto("https://scene.invalid/")
  const art=page.locator(".art")
  await art.waitFor()
  const sample=()=>art.evaluate(e=>{
   const a=e.getAnimations({subtree:true})
   return {nodes:e.querySelectorAll("*").length,live:a.filter(x=>x.playState==="running").length,paused:a.filter(x=>x.playState==="paused").length,
     names:a.map(x=>x.animationName||"unknown"),pausedAttr:e.hasAttribute("data-sky-paused"),
     star:e.querySelectorAll(".vStar").length,aurora:e.querySelectorAll(".vAurora").length,
     rain:[...e.querySelectorAll(".f2")].filter(x=>getComputedStyle(x).display!=="none").length,
     land:getComputedStyle(e).getPropertyValue("--scenery-art"),phase:e.dataset.lightPhase}
  })
  // Wait until the sampled state actually settles instead of a fixed sleep:
  // under CI load the render/media effect can land after 150-250ms and the
  // sample then races it. On timeout return the last sample so the original
  // assertion still fails with its JSON evidence.
  async function settle(pred){
   const end=Date.now()+5000
   let current=await sample()
   while(!pred(current)&&Date.now()<end){await page.waitForTimeout(50);current=await sample()}
   return current
  }
  async function scene(hour,month,theme,weather,motion,pred){
   const seq=await page.evaluate(v=>window.setScene(...v),[hour,month,theme,weather,motion])
   // First wait for this exact request to commit; only then settle on the
   // asserted state, so a predicate the previous scene already satisfied
   // (e.g. rain===0 right after the motion-disabled scene) cannot pass on
   // a stale sample before the new scene renders.
   await page.waitForFunction(s=>window.__committedSeq>=s,seq,{timeout:5000})
   if(pred)return settle(pred)
   await page.waitForTimeout(250)
  }
  async function hidden(value,pred){
    await page.evaluate(v=>window.setHidden(v),value)
    if(pred)return settle(pred)
    await page.waitForTimeout(150)
  }
  async function reduced(value,pred){
    await page.emulateMedia({reducedMotion:value?"reduce":"no-preference"})
    if(pred)return settle(pred)
    await page.waitForTimeout(150)
  }
  const night=await sample();assert.ok(night.star===14&&night.aurora===1&&night.live>0,JSON.stringify(night))
  const staticNight=await reduced(true,s=>s.live===0);assert.equal(staticNight.live,0,JSON.stringify(staticNight));assert.equal(staticNight.star,14);assert.equal(staticNight.aurora,1)
  assert.ok((await reduced(false,s=>s.live>0)).live>0)
  const bg=await hidden(true,s=>s.pausedAttr&&s.live===0);assert.ok(bg.pausedAttr&&bg.live===0,JSON.stringify(bg))
  assert.ok((await hidden(false,s=>s.live>0)).live>0)
  const rain=await scene(12,12,2,2,true,s=>s.star===0&&s.rain>0&&s.live>0);assert.equal(rain.star,0);assert.ok(rain.rain>0&&rain.live>0)
  await hidden(true,s=>s.pausedAttr);await page.waitForFunction(()=>document.querySelector(".art").getAnimations({subtree:true}).every(a=>a.animationName==="wet"||a.playState!=="running"),{},{timeout:2500});const rainHidden=await sample();if(!baseline)assert.equal(rainHidden.live,0,JSON.stringify(rainHidden))
  await hidden(false,s=>s.live>0);const rainReduced=await reduced(true,s=>s.rain===0&&(baseline||s.live===0));if(!baseline)assert.equal(rainReduced.live,0,JSON.stringify(rainReduced));assert.equal(rainReduced.rain,0)
  await reduced(false,s=>s.live>0);const disabled=await scene(12,12,2,2,false,s=>s.live===0&&s.rain===0);assert.equal(disabled.live,0,JSON.stringify(disabled));assert.equal(disabled.rain,0)
  const off=await scene(12,12,2,5,true,s=>s.rain===0);assert.equal(off.rain,0)
  const dusk=await scene(17,12,2,7,false,s=>s.phase==="3"&&s.live===0);assert.equal(dusk.land,night.land);assert.equal(dusk.phase,"3");assert.equal(dusk.live,0)
  await page.locator("#touch").tap()
  assert.deepEqual(errors,[])
  if(width===390&&process.env.SCENE_SCREENSHOT){
   await scene(12,12,2,2,true)
   await page.evaluate(async()=>{const image=new Image();image.src="/day.webp";await image.decode();await document.fonts.ready})
   await art.screenshot({path:process.env.SCENE_SCREENSHOT,animations:"disabled"})
  }
  results.push({width,night,staticNight,bg,rain,rainHidden,rainReduced,disabled,off,dusk})
  await page.close()
 }
 if(baseline)assert.ok(results.some(x=>x.rainHidden.live>0)&&results.some(x=>x.rainReduced.live>0),"baseline did not reproduce both running pseudo animations")
 console.log(JSON.stringify({engine:"webkit",version:browser.version(),baseline,results}))
 }finally{await browser.close()}
}
// Gate linkage (#257): quality-gate.yml lists this script explicitly, so the
// asset-predecode browser regression runs here as a child process and is
// executed by the same WebKit gate until the workflow list can name it
// directly (the connector lacks workflows permission). Failure propagates.
main().then(()=>{
 const {spawnSync}=require("node:child_process")
 const r=spawnSync(process.execPath,[path.join(__dirname,"asset-predecode-browser.cjs")],{stdio:"inherit",env:process.env})
 if(r.error)throw r.error
 if(r.status!==0)throw new Error("asset-predecode-browser regression failed with exit code "+r.status)
}).catch(e=>{console.error(e);process.exitCode=1})
