const {chromium}=require("playwright")
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict")
const app=path.resolve(__dirname,"../../sites-v23/app")
const out=path.resolve(process.argv[2]||"art-screens"),reference=process.argv[3]
if(reference&&path.resolve(reference)===out)throw Error("Choose a separate output directory")
fs.mkdirSync(out,{recursive:true})
const read=name=>fs.readFileSync(path.join(app,name),"utf8")
const files={"/map-art/narita-scene-map.webp":1,"/yoru-narita-cover.webp":1}
async function capture(){
 const build=await require("esbuild").build({
  stdin:{contents:fs.readFileSync(path.join(__dirname,"fixture.jsx"),"utf8"),resolveDir:app,loader:"jsx"},
  bundle:true,write:false,jsx:"automatic",plugins:[{name:"offline",setup(b){
   b.onResolve({filter:/^(next\/(image|link)|\.\/(companion-store|companion-logic|music-player|sky-hook|weather-logic))$/},a=>({path:a.path,namespace:"mock"}))
   b.onLoad({filter:/.*/,namespace:"mock"},a=>({loader:"jsx",resolveDir:app,contents:a.path==="next/image"?
    'export default function Image({unoptimized,...p}){return <img {...p}/> }':
    'export default function Link(){return null}; export const useCompanion=()=>null,outdoorCompanion=()=>null,companionLabel=()=>"",MusicPlayer=()=>null,useSky=()=>null,seasonFor=()=>3,sceneEffect=()=>0'}))
  }}]})
 const html='<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+read("globals.css")+read("gallery-art.css")+'</style><div class="vShell" id="root"></div><script src="/app.js"></script>'
 const browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})
 try{
  for(const width of [390,320,430])for(const lang of ["zh","ja"]){
   const page=await browser.newPage({viewport:{width,height:844},deviceScaleFactor:2,reducedMotion:"reduce",hasTouch:true})
   page.setDefaultTimeout(5000)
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
   await page.goto("https://art.invalid/?"+lang)
   await page.locator(".sceneMapImage").evaluate(img=>img.decode())
   await page.evaluate(async()=>{await document.fonts.ready;const img=new Image();img.src="/yoru-narita-cover.webp";await img.decode()})
   await page.addStyleTag({content:"*{transition:none!important;animation:none!important;scroll-behavior:auto!important}"})
   const sections=page.locator("main>section")
   assert.equal(await sections.count(),6)
   const save=(name,buf)=>{
    const file=lang+"-"+width+"-"+name+".png"
    fs.writeFileSync(path.join(out,file),buf)
    if(reference)assert.ok(buf.equals(fs.readFileSync(path.join(reference,file))),file+" changed")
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
    }else save(name,await el.screenshot())
   }
   assert.equal(await page.locator(".lifeMedal").count(),9)
   await page.locator(".v61Gallery button").nth(1).click()
   assert.equal(await page.locator(".lifeMedal").count(),4)
   await page.locator(".musicWall button").first().tap();await page.waitForFunction(()=>window.chosen)
   assert.equal(await page.evaluate(()=>window.chosen),"yoru-narita-8bit")
   await page.locator(".sceneMapCanvas").evaluate(e=>e.scrollIntoView({block:"center"}))
   for(const [i,id] of ["residential","airport","station","convenience","omotesando"].entries()){
    const pin=page.locator(".sceneMapPin-"+id)
    assert.ok(await pin.evaluate(e=>e.offsetWidth>=44&&e.offsetHeight>=44&&e.scrollHeight<=e.clientHeight+1),id)
    await pin.tap();await page.waitForFunction(n=>window.place===n,i+1)
    assert.equal(await page.evaluate(()=>window.place),i+1)
   }
   await page.clock.setFixedTime(new Date("2026-12-26T13:00:00Z"))
   await page.reload()
   await page.locator(".sceneMapImage").evaluate(img=>img.decode())
   await page.locator(".sceneMapTransform>svg").waitFor()
   save("night",await sections.first().screenshot())
   await page.locator(".sceneMapZoom button").nth(1).click()
   await page.waitForFunction(()=>document.querySelector(".sceneMapZoom output").textContent!=="1.0×")
   await page.locator(".sceneMapZoom button").last().click()
   await page.waitForFunction(()=>document.querySelector(".sceneMapZoom output").textContent==="1.0×")
   await page.locator(".sceneMapPin-station").tap()
   await page.waitForFunction(()=>window.place===3)
   assert.deepEqual(errors,[])
   console.log(lang,width,"OK")
   await page.close()
  }
 }finally{await browser.close()}
}
capture().catch(e=>{console.error(e);process.exitCode=1})
