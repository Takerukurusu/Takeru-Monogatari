// Isolated visual smoke test, real room component, public artwork only.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict")
const {execFileSync}=require("node:child_process")
const {gzipSync}=require("node:zlib")
const tool=require("node:module").createRequire(path.resolve(__dirname,"browser-lab/package.json"))
const {build}=tool("esbuild"),{webkit,chromium}=tool("playwright"),{PNG}=tool("pngjs")
const app=path.resolve(__dirname,"../sites-v23/app"),pub=path.resolve(app,"../public")
const out=path.resolve(process.argv[2]||"/tmp/mou-room-atmosphere")
const baseline=process.argv[3]
fs.mkdirSync(out,{recursive:true})
const fixture=`
import {createRoot} from "react-dom/client"
import {RoomArtLayer} from "./room-art-layer"
import {reviewedRoomArtwork as art} from "./room-art-config"
const root=createRoot(document.getElementById("root"))
window.hits=[]
window.room=(hour,weather,motion=true,ja=false,actors=true)=>root.render(<RoomArtLayer art={art} hour={hour} weather={weather} today="2026-12-26" tabbyHome={actors} angelVisible={actors} visitor={actors} ja={ja} toggleMemorial={()=>window.hits.push("memorial")} petCat={cat=>window.hits.push(cat)} onCalendar={()=>window.hits.push("calendar")} onMusic={()=>window.hits.push("music")} onRest={()=>window.hits.push("rest")} pet={null} playing={false} step={0} motion={motion}/>)
window.room(12,0,false)
`
async function script(base){
 const plugins=base?[{name:"baseline-room",setup(b){
  b.onLoad({filter:/room-art-layer\.tsx$/},()=>({contents:execFileSync("git",["show",base+":sites-v23/app/room-art-layer.tsx"],{cwd:path.resolve(app,"../.."),encoding:"utf8"}),loader:"tsx",resolveDir:app}))
 }}]:[]
 return (await build({stdin:{contents:fixture,resolveDir:app,loader:"jsx"},bundle:true,write:false,jsx:"automatic",loader:{".css":"empty"},plugins})).outputFiles[0].text
}
function compareWindow(a,b){
 const x=PNG.sync.read(a),y=PNG.sync.read(b)
 assert.equal(x.width,y.width);assert.equal(x.height,y.height)
 let differences=0,outside=0
 for(let i=0;i<x.data.length;i+=4){
  if(x.data.subarray(i,i+4).equals(y.data.subarray(i,i+4)))continue
  differences++
  const pos=i/4,col=pos%x.width,row=Math.floor(pos/x.width)
  if(col>x.width*.12||row<x.height*.14||row>x.height*.38)outside++
 }
 return {differences,outside}
}
async function main(){
 const engine=process.env.BROWSER==="chromium"?chromium:webkit
 const candidate=await script(),original=baseline?await script(baseline):null
 const sizes=s=>s?{raw:Buffer.byteLength(s),gzip:gzipSync(s).length}:null
 const bundles={baseline:sizes(original),candidate:sizes(candidate)}
 if(process.env.ROOM_BUNDLE_ONLY==="1"){console.log(JSON.stringify(bundles));return}
 const browser=await engine.launch(engine===chromium&&process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{})
 const report={engine:engine.name(),version:browser.version(),bundles,viewports:[]}
 async function capture(bundle,width,mode){
  const page=await browser.newPage({viewport:{width,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,reducedMotion:"no-preference"})
  const errors=[]
  page.on("pageerror",e=>errors.push(e.message))
  await page.route("**/*",r=>{
   const u=new URL(r.request().url())
   if(u.origin==="https://room.invalid"){
    if(u.pathname==="/")return r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+fs.readFileSync(path.join(app,"globals.css"),"utf8")+fs.readFileSync(path.join(app,"map-wall.css"),"utf8")+'</style><div class="vShell" id="root"></div><script src="/app.js"></script>'})
    if(u.pathname==="/app.js")return r.fulfill({contentType:"application/javascript",body:bundle})
    const f=path.resolve(pub,"."+u.pathname)
    if(f.startsWith(pub+path.sep)&&fs.existsSync(f)&&/\.(webp|png|svg)$/.test(f))return r.fulfill({path:f})
   }
   errors.push("unexpected request "+u.pathname);return r.abort()
  })
  await page.goto("https://room.invalid/")
  const room=page.locator('[aria-label="我的房间"]')
  await room.waitFor()
  async function set(hour,weather,motion=false,actors=false){
   await page.evaluate(v=>window.room(...v),[hour,weather,motion,false,actors])
   const img=room.locator("img").first()
   await img.evaluate(async img=>{await img.decode();await document.fonts.ready})
   if(mode==="candidate")await page.locator('[data-room-weather="'+(weather===2?"rain":weather===6?"cloud":"neutral")+'"]').waitFor()
  }
  const save=async(name,hour,weather,actors=false)=>{
   await set(hour,weather,false,actors)
   const png=await room.screenshot({animations:"disabled"})
   fs.writeFileSync(path.join(out,mode+"-"+width+"-"+name+".png"),png)
   return png
  }
  try{
   const noon=await save("clear",12,7),rain=await save("rain",12,2)
   const d=compareWindow(noon,rain)
   if(mode==="candidate"){
    assert.ok(d.differences>0&&d.outside===0,JSON.stringify(d))
    await save("night",21,2,true);await save("dusk",17,7,true);await save("rain-with-cats",12,2,true)
    await set(12,2,true,true)
    const streak=page.locator(".roomRainStreaks")
    assert.notEqual(await streak.evaluate(e=>getComputedStyle(e).animationName),"none")
    await page.emulateMedia({reducedMotion:"reduce"})
    assert.equal(await streak.evaluate(e=>getComputedStyle(e).animationName),"none")
    await page.emulateMedia({reducedMotion:"no-preference"})
    await page.evaluate(()=>{Object.defineProperty(document,"hidden",{configurable:true,value:true});document.dispatchEvent(new Event("visibilitychange"))})
    assert.equal(await streak.evaluate(e=>getComputedStyle(e).animationPlayState),"paused")
    await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event("visibilitychange"))})
    await page.getByRole("button",{name:"点击骨灰盒，查看纪念角"}).tap()
    await page.getByRole("button",{name:"点击挂历查看日程"}).tap()
    assert.deepEqual(await page.evaluate(()=>window.hits),["memorial","calendar"])
    await set(12,7,false)
    assert.equal(await page.locator(".roomRainStreaks").count(),0)
   }else assert.equal(d.differences,0,"baseline already reacts to room weather")
   assert.deepEqual(errors,[])
   return {...d,width,mode}
  }finally{await page.close()}
 }
 try{
  for(const width of [320,390,430]){
   if(original)report.viewports.push(await capture(original,width,"baseline"))
   report.viewports.push(await capture(candidate,width,"candidate"))
  }
  fs.writeFileSync(path.join(out,"report.json"),JSON.stringify(report,null,2))
  console.log(JSON.stringify(report))
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
