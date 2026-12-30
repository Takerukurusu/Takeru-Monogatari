// Detached, fictional view of the exact street/garage React components.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict")
const tool=require("node:module").createRequire(path.resolve(__dirname,"browser-lab/package.json"))
const {build}=tool("esbuild"),{webkit}=tool("playwright")
const app=path.resolve(__dirname,"../sites-v23/app"),pub=path.resolve(app,"../public")
const fixture=`
import {createRoot} from "react-dom/client"
import {Sprites,Workshop} from "./Street"
const root=createRoot(document.getElementById("root"))
window.arrivals=[]
window.renderRide=(companion,place=0,motion=true,paused=false)=>root.render(<div className="home moving"><div className="castBase" style={{position:"absolute",left:0,right:0,top:"63%"}}><Sprites companion={companion} place={place} motion={motion} ja={false} paused={paused} profile={(...args)=>window.arrivals.push(args)}/></div></div>)
window.renderGarage=()=>root.render(<Workshop ja={false} parts={()=>{}} open={()=>{}}/>)
window.renderGarage()
`
async function main(){
 const shim={name:"image-shim",setup(b){b.onResolve({filter:/^next\/image$/},()=>({path:"next-image",namespace:"shim"}));b.onLoad({filter:/.*/,namespace:"shim"},()=>({contents:"export default function Image(p){return null}",loader:"js"}))}}
 const bundle=(await build({stdin:{contents:fixture,resolveDir:app,loader:"jsx"},bundle:true,write:false,jsx:"automatic",loader:{".css":"empty"},plugins:[shim]})).outputFiles[0].text
 const browser=await webkit.launch()
 const cases=[]
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:"no-preference"})
 let failRig=false
 const errors=[];page.on("pageerror",e=>errors.push(String(e)))
 await page.addInitScript(()=>{window.hiddenTest=false;Object.defineProperty(document,"hidden",{configurable:true,get:()=>window.hiddenTest});window.hideForTest=value=>{window.hiddenTest=value;document.dispatchEvent(new Event("visibilitychange"))}})
 await page.route("**/*",r=>{
  const u=new URL(r.request().url())
  if(u.origin==="https://ride.invalid"){
   if(u.pathname==="/")return r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+fs.readFileSync(path.join(app,"globals.css"),"utf8")+fs.readFileSync(path.join(app,"map-wall.css"),"utf8")+'</style><div id="root"></div><script src="/app.js"></script>'})
   if(u.pathname==="/app.js")return r.fulfill({contentType:"application/javascript",body:bundle})
   if(failRig&&/\/companion\/rider-ride-.*-nocat\.webp$/.test(u.pathname))return r.abort()
   const f=path.resolve(pub,"."+u.pathname)
   if(f.startsWith(pub+path.sep)&&fs.existsSync(f)&&/\.(webp|png|svg)$/.test(f))return r.fulfill({path:f})
  }
  return r.abort()
 })
 await page.goto("https://ride.invalid/")
 const garageStyle=()=>page.evaluate(()=>{const x=getComputedStyle(document.querySelector(".shopScene>span"));return {animation:x.animationName,translate:x.translate,transform:x.transform}})
 await page.getByRole("button",{name:"点火",exact:true}).tap()
 // Wait for the ignition state to actually commit before sampling.
 // Sampling right after the tap can read the pre-ignition style: the
 // commit landing inside the 250ms window then flakes the stability
 // check, and landing after it false-passes without ever testing the
 // ignited state. Same race class as #251.
 await page.waitForFunction(()=>document.querySelector(".shopScene")?.classList.contains("ignition"),null,{timeout:5000})
 const active=await garageStyle()
 assert.equal(active.animation,"none");await page.waitForTimeout(250);assert.deepEqual(await garageStyle(),active)
 await page.getByRole("button",{name:"车辆视角"}).tap()
 await page.waitForFunction(()=>document.querySelector(".shopScene")?.classList.contains("port"),null,{timeout:5000})
 const left=await garageStyle();assert.equal(left.animation,"none");await page.waitForTimeout(250);assert.deepEqual(await garageStyle(),left)
 cases.push("garage parked ignition both views stable")
 const sample=()=>page.evaluate(()=>{const stand=document.querySelector(".standArm"),s=getComputedStyle(stand);return {visibility:s.visibility,display:s.display,angle:s.transform,animation:s.animationName,stage:stand.closest(".streetStage").className,paused:s.animationPlayState,clocks:stand.getAnimations().map(a=>({state:a.playState,time:a.currentTime}))}})
 const startRide=async(companion,place,fail=false)=>{
  failRig=fail
  await page.evaluate(([id,p])=>{window.renderGarage();window.arrivals=[];sessionStorage.setItem("mou-bay","0");window.renderRide(id,p)},[companion,place])
  // renderGarage and renderRide can batch; use a separate navigation/render
  // to create clean phase state for each case.
  await page.waitForFunction(p=>document.querySelector(".streetStage")?.classList.contains("bay"+p),place)
  await page.locator(".streetStage .scooter").tap()
  await page.locator(".streetStage.trip2").waitFor({timeout:8000})
 }
 // Full shared rider art should never expose separately animated stand.
 await startRide("rourou",0)
 await page.locator(".streetStage.fullRideRig.trip2").waitFor()
 await page.waitForTimeout(920)
 const full=await sample()
 if(process.env.EXPECT_BASELINE==="1"){assert.equal(full.visibility,"visible");assert.notEqual(full.display,"none");console.log("baseline: full rig overlays extra support during mount",full);return}
 assert.ok(full.display==="none"||full.visibility==="hidden",JSON.stringify(full))
 await page.locator(".streetStage.trip3").waitFor();assert.ok((await sample()).display==="none")
 await page.waitForFunction(()=>window.arrivals.length===1)
 cases.push("right full rig suppresses duplicate stand and navigates once")
 await page.reload();await page.getByRole("button",{name:"点火",exact:true}).waitFor()
 await startRide("ruanruan",1)
 await page.locator(".streetStage.fullRideRig.trip2.reverseBay").waitFor()
 await page.waitForTimeout(920)
 const fullLeft=await sample();assert.ok(fullLeft.display==="none"||fullLeft.visibility==="hidden",JSON.stringify(fullLeft))
 await page.waitForFunction(()=>window.arrivals.length===1)
 cases.push("left full rig suppresses duplicate stand")
 await page.reload();await page.getByRole("button",{name:"点火",exact:true}).waitFor()
 await startRide("motuan",0)
 await page.waitForFunction(()=>{const s=document.querySelector(".trip2 .standArm");return !!s&&getComputedStyle(s).visibility==="visible"&&getComputedStyle(s).display!=="none"},{},{timeout:2200})
 let mount=await sample();assert.equal(mount.visibility,"visible");assert.notEqual(mount.display,"none")
 await page.evaluate(()=>window.hideForTest(true))
 await page.waitForFunction(()=>document.querySelector(".streetStage")?.classList.contains("frozen"))
 // WebKit can briefly report a still-advancing clock after the pause
 // command, then settle back to the true frozen time (observed
 // 929 -> 880 on #243). Wait for two identical samples 100ms apart
 // before measuring, so the 400ms check below tests the pause
 // itself, not the settle. Never settling is a failure, not a skip.
 let hidden=await sample(),settled=false
 for(let i=0;i<20&&!settled;i++){await page.waitForTimeout(100);const next=await sample();settled=JSON.stringify(next.clocks)===JSON.stringify(hidden.clocks);hidden=next}
 assert.ok(settled,"paused clocks never settled: "+JSON.stringify(hidden))
 assert.equal(hidden.paused,"paused");assert.ok(hidden.clocks.length>0&&hidden.clocks.every(c=>c.state==="paused"),JSON.stringify(hidden))
 await page.waitForTimeout(400);const still=await sample();assert.deepEqual(still.clocks,hidden.clocks,JSON.stringify({hidden,still}));assert.equal(still.angle,hidden.angle);assert.equal(still.stage,hidden.stage)
 await page.evaluate(()=>window.hideForTest(false))
 await page.locator(".streetStage.trip3").waitFor();assert.equal((await sample()).display,"none")
 await page.waitForFunction(()=>window.arrivals.length===1)
 cases.push("legacy right stand folds, pauses, leaves once");console.log(cases.at(-1))
 await page.reload();await page.getByRole("button",{name:"点火",exact:true}).waitFor()
 await startRide("motuan",1)
 await page.waitForFunction(()=>{const s=document.querySelector(".trip2 .standArm");return !!s&&getComputedStyle(s).visibility==="visible"&&getComputedStyle(s).display!=="none"},{},{timeout:2200});mount=await sample();assert.equal(mount.visibility,"visible",JSON.stringify(mount))
 await page.locator(".streetStage.trip3").waitFor();assert.equal((await sample()).display,"none")
 await page.waitForFunction(()=>window.arrivals.length===1)
 cases.push("legacy left stand folds, hides on departure");console.log(cases.at(-1))
 await page.reload();await page.getByRole("button",{name:"点火",exact:true}).waitFor()
 await startRide("rourou",0,true)
 assert.ok(!(await sample()).stage.includes("fullRideRig"))
 await page.waitForFunction(()=>{const s=document.querySelector(".trip2 .standArm");return !!s&&getComputedStyle(s).visibility==="visible"&&getComputedStyle(s).display!=="none"},{},{timeout:2200});mount=await sample();assert.equal(mount.visibility,"visible",JSON.stringify(mount))
 await page.locator(".streetStage.trip3").waitFor();assert.equal((await sample()).display,"none")
 await page.waitForFunction(()=>window.arrivals.length===1)
 cases.push("fallback retains stand fold")
 await page.reload();await page.getByRole("button",{name:"点火",exact:true}).waitFor()
 await page.evaluate(()=>{window.renderRide("motuan",0,false);window.arrivals=[]})
 await page.locator(".streetStage .scooter").tap()
 assert.equal(await page.evaluate(()=>window.arrivals.length),1);assert.ok((await sample()).stage.includes("trip0"));cases.push("motion off direct navigation")
 assert.deepEqual(errors,[])
 console.log("WebKit",browser.version(),JSON.stringify(cases))
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
