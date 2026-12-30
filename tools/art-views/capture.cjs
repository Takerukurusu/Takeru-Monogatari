const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict")
const tool=require("node:module").createRequire(path.join(__dirname,"../browser-lab/package.json"))
const quality=tool("./quality.cjs")
const {chromium,webkit}=tool("playwright")
const engine=process.env.BROWSER==="webkit"?webkit:chromium
const app=path.resolve(__dirname,"../../sites-v23/app")
const out=path.resolve(process.argv[2]||"art-screens"),reference=process.argv[3]
if(reference&&path.resolve(reference)===out)throw Error("Choose a separate output directory")
fs.mkdirSync(out,{recursive:true})
const read=name=>fs.readFileSync(path.join(app,name),"utf8")
const files={"/map-art/narita-scene-map.webp":1,"/yoru-narita-cover.webp":1}
async function capture(){
 const build=await tool("esbuild").build({
  stdin:{contents:fs.readFileSync(path.join(__dirname,"fixture.jsx"),"utf8"),resolveDir:app,loader:"jsx"},
  loader:{".css":"empty"},bundle:true,write:false,jsx:"automatic",plugins:[{name:"offline",setup(b){
   b.onResolve({filter:/^(next\/(image|link)|\.\/(companion-store|companion-logic|music-player|sky-hook|weather-logic))$/},a=>({path:a.path,namespace:"mock"}))
   b.onLoad({filter:/.*/,namespace:"mock"},a=>({loader:"jsx",resolveDir:app,contents:a.path==="next/image"?
    'export default function Image({unoptimized,...p}){return <img {...p}/> }':
    'export default function Link(){return null}; export const useCompanion=()=>null,outdoorCompanion=()=>null,companionLabel=()=>"",MusicPlayer=()=>null,useSky=()=>null,seasonFor=()=>3,sceneEffect=()=>0'}))
  }}]})
 const html='<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+read("globals.css")+read("map-wall.css")+read("gallery-art.css")+'</style><div class="vShell" id="root"></div><script src="/app.js"></script>'
 const monitor=quality.observer()
 const browser=await engine.launch(engine===chromium&&process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})
 const report={engine:engine.name(),version:browser.version(),compared:0,changes:[],metrics:[]}
 try{
  for(const width of [390,320,430])for(const lang of ["zh","ja"]){
   const page=await browser.newPage({viewport:{width,height:844},deviceScaleFactor:2,reducedMotion:"reduce",hasTouch:true,isMobile:true})
   page.setDefaultTimeout(20000)
   const errors=[]
   await page.clock.setFixedTime(new Date("2026-12-26T03:00:00Z"))
   page.on("pageerror",e=>{console.error(e.message);errors.push(e.message)})
   await page.route("**/*",r=>{
    const u=new URL(r.request().url())
    if(u.origin==="https://art.invalid"){
     if(u.pathname==="/")return r.fulfill({contentType:"text/html",body:html})
     if(u.pathname==="/app.js")return r.fulfill({contentType:"application/javascript",body:build.outputFiles[0].text})
     if(Object.hasOwn(files,u.pathname))return r.fulfill({path:path.join(app,"../public",u.pathname)})
    }
    errors.push(u.pathname);return r.abort()
   })
   await page.addInitScript(()=>{
    window.labels=[]
    const draw=CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText=function(...args){
     window.labels.push(String(args[0]))
     return draw.apply(this,args)
    }
   })
   await page.addInitScript({content:monitor})
   await page.goto("https://art.invalid/?"+lang)
   await page.locator(".sceneMapImage").evaluate(img=>img.decode())
   await page.evaluate(async()=>{await document.fonts.ready;const img=new Image();img.src="/yoru-narita-cover.webp";await img.decode()})
   await page.addStyleTag({content:"*{transition:none!important;animation:none!important;scroll-behavior:auto!important}"})
   const sections=page.locator("main>section")
   assert.equal(await sections.count(),6)
   const save=(name,buf)=>{
    const file=lang+"-"+width+"-"+name+".png"
    fs.writeFileSync(path.join(out,file),buf)
    if(reference){
     const diff=quality.compare(fs.readFileSync(path.join(reference,file)),buf,path.join(out,file+".diff.png"))
     report.compared++
     if(!diff.equal)report.changes.push({file,...diff})
    }
   }
   for(const [i,name] of ["map","vinyl","medals","progress","seasons","year"].entries()){
    const el=sections.nth(i)
    assert.ok(await el.evaluate(e=>e.scrollWidth<=e.clientWidth+1),name+" overflow")
    if(name==="progress"||name==="year"){
     await el.locator("button.add").click()
     const url=await el.locator("a[download]").getAttribute("href")
     assert.match(url,/^data:image\/png;base64,/)
     const buf=Buffer.from(url.split(",")[1],"base64")
     assert.deepEqual([buf.readUInt32BE(16),buf.readUInt32BE(20)],[1080,1350])
     save(name,buf)
     const labels=await page.evaluate(()=>window.labels.splice(0))
     assert.ok(!labels.some(s=>s.includes("PRIVATE_FIXTURE")))
     if(name==="progress"){
      assert.ok(labels.includes("CHAPTER 06"))
      await el.locator("input").check()
      await el.locator("button.line").nth(1).click()
      assert.ok(await page.evaluate(()=>window.labels.splice(0).includes("PRIVATE_FIXTURE")))
     }else for(let i=1;i<=12;i++)assert.ok(labels.includes(String(i).padStart(2,"0")))
    }else save(name,await el.screenshot())
   }
   assert.equal(await page.locator(".lifeMedal").count(),9)
   await page.locator(".v61Gallery button").nth(1).click()
   assert.equal(await page.locator(".lifeMedal").count(),4)
   await page.locator(".musicWall button").first().tap();await page.waitForFunction(()=>window.chosen)
   assert.equal(await page.evaluate(()=>window.chosen),"yoru-narita-8bit")
   const tapPin=async pin=>{
    if(engine!==webkit)return pin.tap()
    await pin.scrollIntoViewIfNeeded()
    const {x,y,hit}=await pin.evaluate(el=>{
     const rect=el.getBoundingClientRect()
     const x=Math.round(rect.left+rect.width/2),y=Math.round(rect.top+rect.height/2)
     return {x,y,hit:el.contains(document.elementFromPoint(x,y))}
    })
    assert.ok(hit,"Map pin center obscured: "+await pin.getAttribute("aria-label"))
    await page.touchscreen.tap(x,y)
   }
   await page.locator(".sceneMapCanvas").evaluate(e=>e.scrollIntoView({block:"center",behavior:"instant"}))
   for(const [i,id] of ["residential","airport","station","convenience","omotesando"].entries()){
    const pin=page.locator(".sceneMapPin-"+id)
    assert.ok(await pin.evaluate(e=>e.offsetWidth>=44&&e.offsetHeight>=44&&e.scrollHeight<=e.clientHeight+1),id)
    await tapPin(pin);await page.waitForFunction(n=>window.place===n,i+1)
    assert.equal(await page.evaluate(()=>window.place),i+1)
   }
   await page.locator(".sceneMapZoom button").nth(1).click()
   await page.waitForFunction(()=>document.querySelector(".sceneMapZoom output").textContent!=="1.0×")
   save("zoom",await sections.first().screenshot())
   await page.locator(".sceneMapZoom button").last().click()
   await page.waitForFunction(()=>document.querySelector(".sceneMapZoom output").textContent==="1.0×")
   await tapPin(page.locator(".sceneMapPin-station"))
   await page.waitForFunction(()=>window.place===3)
   const metrics=await page.evaluate(()=>window.labMetrics)
   assert.ok(metrics?.LCP&&metrics.INP&&metrics.CLS,"metrics observer missing")
   report.metrics.push({lang,width,...metrics})
   await page.goto("https://art.invalid/?"+lang+"&many")
   await page.locator(".musicWall__pending").waitFor()
   assert.equal(await page.locator(".musicWall button").count(),3)
   assert.ok(await page.locator(".musicWall button").evaluateAll(list=>list.every(e=>e.scrollWidth<=e.clientWidth+1)))
   const locked=page.locator(".musicWall__disc--locked small")
   assert.ok(await locked.count()>0)
   assert.ok(await locked.evaluateAll((list,t)=>list.every(e=>e.textContent===t&&e.offsetWidth>0),lang==="ja"?"未発売":"未发行"))
   assert.deepEqual(errors,[])
   console.log(lang,width,"OK")
   await page.close()
  }
  assert.equal(report.changes.length,0,"Screenshot changes: see quality.json")
 }finally{
  await browser.close()
  quality.writeReport(out,report)
 }
}
capture().catch(e=>{console.error(e);process.exitCode=1})
