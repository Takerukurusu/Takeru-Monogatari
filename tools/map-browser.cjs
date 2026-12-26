// Optional mobile smoke test. Run with the shared browser-lab dependencies on NODE_PATH.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict")
const {chromium,webkit}=require("playwright")
const root=path.resolve(__dirname,"../sites-v23")
const map="/map-art/narita-scene-map.webp"
async function main(){
 const build=await require("esbuild").build({bundle:true,write:false,jsx:"automatic",minify:true,
  stdin:{resolveDir:path.join(root,"app"),loader:"jsx",contents:`
    import {createRoot} from "react-dom/client"
    import MapView from "./narita-map"
    import {GlobalSearch} from "./search-calendar"
    import {makeTick} from "./map-tick"
    const row={id:"a",section:0,title:"Narita Airport",jTitle:"ナリタ空港"}
    const root=createRoot(document.getElementById("root"))
    const tick=makeTick()
    window.cleanup=()=>{tick.dispose();root.unmount()}
    window.showSearch=()=>root.render(<GlobalSearch records={[row]} l={s=>s} title={t=>t.title}
      sectionLabel={()=>"Test"} close={()=>{}} open={t=>window.picked=t.id}/>)
    window.showMap=n=>root.render(<main key={n} className="deck" onClickCapture={e=>{
      if(e.target.closest(".sceneMapZoom button"))window.tick=tick.play(20)
    }}><MapView currentTheme={3} onReturnHome={()=>{}} onSelectScene={n=>window.place=n}/></main>)
    localStorage.setItem("mou5",JSON.stringify({sky:false,weather:2,motion:true}))
    window.showMap(0)
  `},plugins:[{name:"fixtures",setup(b){
    b.onResolve({filter:/^(next\/link|\.\/(companion-store|companion-logic|music-player|sky-hook))$/},a=>({path:a.path,namespace:"fake"}))
    b.onLoad({filter:/.*/,namespace:"fake"},()=>({contents:'export default ()=>null;export const useCompanion=()=>null,outdoorCompanion=()=>null,companionLabel=()=>"",MusicPlayer=()=>null,useSky=()=>null'}))
  }}]})
 const engine=process.env.BROWSER==="webkit"?webkit:chromium
 const browser=await engine.launch(engine===chromium&&process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  page.setDefaultTimeout(12000)
  const errors=[]
  page.on("pageerror",e=>{console.error(e);errors.push(e.message)})
  let offline=false
  await page.route("**/*",r=>{
    const url=r.request().url()
    if(url==="https://test.invalid/")return r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width"><div id="root" class="vShell"></div>'})
    if(url==="https://test.invalid"+map)return offline?r.abort():r.fulfill({path:path.join(root,"public",map)})
    if(offline&&(url==="https://test.invalid/offline-miss.webp"||url.startsWith("https://test.invalid/")&&r.request().resourceType()==="image"))return r.abort()
    errors.push(url);return r.abort()
  })
  await page.goto("https://test.invalid/")
  await page.addStyleTag({path:path.join(root,"app/globals.css")})
  await page.evaluate(()=>{window.framesDrawn=0;const proto=WebGL2RenderingContext.prototype;for(const k of ["drawElements","drawArrays","drawElementsInstanced"]){const draw=proto[k];proto[k]=function(...args){window.framesDrawn++;return draw.apply(this,args)}}})
  await page.addScriptTag({content:build.outputFiles[0].text})
  await page.waitForFunction(()=>document.querySelector(".sceneMapImage")?.naturalWidth===1600)
  await page.waitForFunction(()=>document.querySelector(".sceneMapCanvas canvas")?.width===320)
  await page.waitForFunction(()=>window.framesDrawn>1)
  await page.waitForFunction(async()=>new Promise(resolve=>{
   const req=indexedDB.open("narita-map-art")
   req.onsuccess=()=>{const db=req.result
    if(!db.objectStoreNames.contains("art")){db.close();resolve(false);return}
    const read=db.transaction("art").objectStore("art").get("overview")
    read.onsuccess=()=>{db.close();resolve(!!read.result)}
   }
   req.onerror=()=>resolve(false)
  }))
  await page.locator(".sceneMapZoom button").nth(1).tap()
  assert.equal(await page.evaluate(()=>window.tick),true)
  await page.locator(".sceneMapZoom button").last().tap()
  const pin=page.locator(".sceneMapPin-airport")
  const {x,y,width,height}=await pin.boundingBox()
  await page.touchscreen.tap(x+width/2,y+height/2)
  await page.waitForFunction(()=>window.place===2)
  await page.emulateMedia({reducedMotion:"reduce"})
  await page.locator(".sceneMapCanvas canvas").waitFor({state:"detached"})
  await page.evaluate(()=>window.showSearch())
  const input=page.locator('input[type="search"]')
  await input.fill("Airpot")
  await page.getByText("相近标题").waitFor()
  await input.press("Enter")
  await page.waitForFunction(()=>window.picked==="a")
  await input.fill("Narita Airport")
  assert.equal(await page.getByText("相近标题").count(),0)
  offline=true
  await page.evaluate(()=>{Object.defineProperty(navigator,"onLine",{value:false});window.showMap(1)})
  // WebKit can reuse its decoded bitmap even after going offline. Force a real image error.
  await page.locator(".sceneMapImage").evaluate(img=>{if(img.src.startsWith("https:"))img.src="/offline-miss.webp"})
  await page.waitForFunction(()=>document.querySelector(".sceneMapImage")?.naturalWidth===640)
  assert.equal(await page.locator(".sceneMapPin").count(),5)
  await page.evaluate(()=>window.cleanup())
  assert.deepEqual(errors,[])
  console.log(engine.name(),browser.version(),"PASS")
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
