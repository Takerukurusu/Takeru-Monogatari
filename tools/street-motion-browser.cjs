// Real mobile WebKit preference/ride transition regression. Fictional local assets only.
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

 const errors=[];page.on("pageerror",e=>errors.push(String(e)))
 await page.addInitScript(()=>{window.hiddenTest=false;Object.defineProperty(document,"hidden",{configurable:true,get:()=>window.hiddenTest});window.hideForTest=value=>{window.hiddenTest=value;document.dispatchEvent(new Event("visibilitychange"))};const decode=HTMLImageElement.prototype.decode;window.holdDecode=false;window.pendingDecodes=[];HTMLImageElement.prototype.decode=function(){if(!window.holdDecode)return decode.call(this);return new Promise((resolve,reject)=>window.pendingDecodes.push(()=>decode.call(this).then(resolve,reject)))};window.releaseDecodes=()=>{window.holdDecode=false;window.pendingDecodes.splice(0).forEach(f=>f())}})
 await page.route("**/*",r=>{
  const u=new URL(r.request().url())
  if(u.origin==="https://ride.invalid"){
   if(u.pathname==="/")return r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+fs.readFileSync(path.join(app,"globals.css"),"utf8")+fs.readFileSync(path.join(app,"map-wall.css"),"utf8")+'</style><div id="root"></div><script src="/app.js"></script>'})
   if(u.pathname==="/app.js")return r.fulfill({contentType:"application/javascript",body:bundle})

   const f=path.resolve(pub,"."+u.pathname)
   if(f.startsWith(pub+path.sep)&&fs.existsSync(f)&&/\.(webp|png|svg)$/.test(f))return r.fulfill({path:f})
  }
  return r.abort()
 })
 const stage=page.locator(".streetStage"), scooter=page.locator(".streetStage .scooter")
 const arrivals=()=>page.evaluate(()=>window.arrivals)
 async function fresh(reduced="no-preference",motion=true){
  await page.emulateMedia({reducedMotion:reduced})
  await page.goto("https://ride.invalid/")
  await page.getByRole("button",{name:"点火",exact:true}).waitFor()
  await page.evaluate(m=>{sessionStorage.setItem("mou-bay","0");window.renderRide("motuan",0,m)},motion)
  await stage.waitFor()
 }
 const waitFrozen=()=>page.waitForFunction(()=>document.querySelector(".streetStage")?.classList.contains("frozen"))
 const waitMoving=()=>page.waitForFunction(()=>!document.querySelector(".streetStage")?.classList.contains("frozen"))
 async function once(){await page.waitForFunction(()=>window.arrivals.length===1);await page.waitForTimeout(350);assert.equal((await arrivals()).length,1)}
 async function setReduced(){await page.emulateMedia({reducedMotion:"reduce"});await waitFrozen()}
 await fresh("reduce");await waitFrozen();assert.ok(await page.locator(".walker").isDisabled());await scooter.tap();await once();assert.deepEqual(await arrivals(),[[true]]);cases.push("initial OS preference overrides saved motion=true")
 await fresh();await setReduced();assert.ok(await page.locator(".walker").isDisabled());await page.emulateMedia({reducedMotion:"no-preference"});await waitMoving();assert.ok(await page.locator(".walker").isEnabled());await setReduced();await scooter.tap();await once();cases.push("dynamic idle preference and restored motion")
 await fresh("no-preference",false);await waitFrozen();await page.emulateMedia({reducedMotion:"reduce"});await page.emulateMedia({reducedMotion:"no-preference"});assert.ok(await page.locator(".walker").isDisabled());await scooter.tap();await once();cases.push("explicit app off preserved")
 await fresh();await page.evaluate(()=>window.holdDecode=true);await scooter.tap();await page.waitForFunction(()=>document.querySelector(".scooter")?.getAttribute("aria-busy")==="true");await page.waitForFunction(()=>window.pendingDecodes.length>0);await setReduced();await once();await page.evaluate(()=>window.releaseDecodes());await page.emulateMedia({reducedMotion:"no-preference"});await page.waitForTimeout(450);assert.equal((await arrivals()).length,1);assert.ok((await stage.getAttribute("class")).includes("trip0"));cases.push("loading cancel ignores stale decode")
 for(const phase of [1,2,3]){
  await fresh();await scooter.tap();await page.locator(".streetStage.trip"+phase).waitFor({timeout:8000});await setReduced();await once();await page.emulateMedia({reducedMotion:"no-preference"});await page.waitForTimeout(250);assert.equal((await arrivals()).length,1);cases.push("active phase "+phase+" completes exactly once")
 }
 await fresh();await scooter.tap();await page.locator(".streetStage.trip2").waitFor({timeout:8000});await page.evaluate(()=>window.hideForTest(true));await waitFrozen();await setReduced();await page.waitForTimeout(400);assert.equal((await arrivals()).length,0);await page.evaluate(()=>window.hideForTest(false));await once();cases.push("hidden ride defers skip until foreground")
 await fresh();await scooter.tap();await page.locator(".streetStage.trip2").waitFor({timeout:8000});await page.evaluate(()=>window.renderRide("motuan",0,true,true));await waitFrozen();await setReduced();await page.waitForTimeout(400);assert.equal((await arrivals()).length,0);await page.evaluate(()=>window.renderRide("motuan",0,true,false));await once();cases.push("paused app view defers skip until resumed")
 await fresh();await scooter.tap();await page.locator(".streetStage.trip3").waitFor({timeout:8000});await once();assert.deepEqual(await arrivals(),[[true,"right"]]);await setReduced();await page.emulateMedia({reducedMotion:"no-preference"});await page.waitForTimeout(400);assert.equal((await arrivals()).length,1);cases.push("settled departure cannot navigate again")
 assert.deepEqual(errors,[])
 console.log("WebKit",browser.version(),JSON.stringify(cases))
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
