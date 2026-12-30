// Optional mobile smoke test. Run with the shared browser-lab dependencies on NODE_PATH.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict")
const {chromium,webkit}=require("playwright")
const root=path.resolve(__dirname,"../sites-v23")
const map="/map-art/narita-scene-map.webp"
// V43 has 12 additional local landmark icons; whitelist only these exact public fixture paths.
const extraLandmarks=new Set(["terminal1-arrivals","naritasan-main-hall","keisei-narita-platform","narita-city-hall","soyora-narita-newtown","kozunomori-station-plaza","naritasan-park","higashi-narita-entrance","higashi-narita-concourse","higashi-narita-platform","higashi-narita-link-corridor","narita-airport-t1-observation"].map(id=>"/narita-landmarks/"+id+".svg"))
async function main(){
 const build=await require("esbuild").build({bundle:true,write:false,jsx:"automatic",minify:true,
  stdin:{resolveDir:path.join(root,"app"),loader:"jsx",contents:`
    import {createRoot} from "react-dom/client"
    import MapView from "./narita-map"
    import {GlobalSearch} from "./search-calendar"
    import {makeTick} from "./map-tick"
    const row={id:"a",section:0,title:"Narita Airport",jTitle:"ナリタ空港"}
    const root=createRoot(document.getElementById("root"))
    import {Howler} from "howler"
    const tick=makeTick()
    window.tickGuard=async()=>{
      const zero=tick.play(0)
      Object.defineProperty(document,"hidden",{configurable:true,value:true})
      document.dispatchEvent(new Event("visibilitychange"))
      const hidden=tick.play(20)
      delete document.hidden
      document.dispatchEvent(new Event("visibilitychange"))
      await Howler.ctx.suspend()
      const interrupted=tick.play(20)
      await Howler.ctx.resume()
      return [zero,hidden,interrupted]
    }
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
  let unavailable=false
  await page.route("**/*",r=>{
    const url=r.request().url()
    if(url==="https://test.invalid/")return r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width"><div id="root" class="vShell"></div>'})
    if(url==="https://test.invalid"+map)return unavailable?r.abort():r.fulfill({path:path.join(root,"public",map)})
    if(url.startsWith("https://test.invalid/")&&extraLandmarks.has(new URL(url).pathname)&&!new URL(url).search)return unavailable?r.abort():r.fulfill({path:path.join(root,"public",new URL(url).pathname),contentType:"image/svg+xml"})
    if(unavailable&&(url==="https://test.invalid/offline-miss.webp"||url.startsWith("https://test.invalid/")&&r.request().resourceType()==="image"))return r.abort()
    errors.push(url);return r.abort()
  })
  await page.goto("https://test.invalid/")
  await page.addStyleTag({path:path.join(root,"app/globals.css")})
  await page.addStyleTag({path:path.join(root,"app/map-wall.css")})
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
  await page.waitForFunction(()=>document.querySelector(".sceneMapZoom output").textContent==="1.0×")
  assert.equal(await page.locator(".sceneMapExtraCard").count(),12)
  await page.waitForFunction(()=>[...document.querySelectorAll(".sceneMapExtraCard img")].length===12&&[...document.querySelectorAll(".sceneMapExtraCard img")].every(i=>i.complete&&i.naturalWidth>0))
  await page.locator(".sceneMapExtraCard").first().tap()
  await page.waitForFunction(()=>window.place==="terminal1-arrivals")
  const pin=page.locator(".sceneMapPin-airport")
  const {x,y,width,height}=await pin.boundingBox()
  assert.ok(await pin.evaluate(el=>{
   const b=el.getBoundingClientRect()
   return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
  }))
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
  // Exact title hides the fuzzy hint via a React state update; sampling the
  // count immediately races that commit under CI load. Wait for the hint to
  // actually detach (timeout still fails), then keep the count assertion.
  await page.getByText("相近标题").waitFor({state:"detached"})
  assert.equal(await page.getByText("相近标题").count(),0)
  // A failed image load is not proof that the browser is offline.
  const network=online=>page.evaluate(value=>{
   Object.defineProperty(navigator,"onLine",{configurable:true,value})
   window.dispatchEvent(new Event(value?"online":"offline"))
  },online)
  const widthIs=n=>page.waitForFunction(w=>document.querySelector(".sceneMapImage")?.naturalWidth===w,n)
  const miss=async()=>{
   unavailable=true
   // Force an actual image error even with WebKit's decoded bitmap cache.
   await page.evaluate(()=>{const img=document.querySelector(".sceneMapImage");if(img)img.src="/offline-miss.webp"})
   await page.locator(".sceneMapCards").waitFor()
   assert.equal(await page.locator(".sceneMapCard").count(),5)
  }
  await page.evaluate(()=>window.showMap(1))
  await widthIs(1600)
  await miss()
  await network(false)
  await widthIs(640)
  assert.equal(await page.locator(".sceneMapPin").count(),5)
  await page.locator(".sceneMapZoom button").nth(1).tap()
  await page.waitForFunction(()=>document.querySelector(".sceneMapZoom output").textContent!=="1.0×")
  const before=await page.evaluate(()=>{
   window.savedCamera=document.querySelector(".sceneMapCanvas")
   return document.querySelector(".sceneMapZoom output").textContent
  })
  unavailable=false
  await network(true)
  await widthIs(1600)
  assert.equal(await page.evaluate(()=>window.savedCamera===document.querySelector(".sceneMapCanvas")),true)
  assert.equal(await page.locator(".sceneMapZoom output").textContent(),before)
  assert.equal(await page.evaluate(()=>window.place),2)
  // Cold, empty cache: leave five usable controls instead of a broken preview.
  await page.evaluate(()=>new Promise((resolve,reject)=>{
   const req=indexedDB.deleteDatabase("narita-map-art")
   // The app closes its cache connection after each preview write, so a
   // delete requested mid-write is blocked only until that close lands.
   // Wait for the deletion itself; failing on the blocked notice races it.
   const timer=setTimeout(()=>reject(Error("cache still open")),10000)
   req.onsuccess=()=>{clearTimeout(timer);resolve()}
   req.onerror=()=>{clearTimeout(timer);reject(Error("cache delete failed"))}
  }))
  await network(false)
  await miss()
  await page.locator(".sceneMapCard").first().tap()
  await page.waitForFunction(()=>window.place===1)
  assert.deepEqual(await page.evaluate(()=>window.tickGuard()),[false,false,false])
  await page.evaluate(()=>window.cleanup())
  assert.deepEqual(errors,[])
  console.log(engine.name(),browser.version(),"PASS")
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
