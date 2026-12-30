// Browser fault injection for room background only. Local fictional fixture.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict")
const tool=require("node:module").createRequire(path.resolve(__dirname,"browser-lab/package.json"))
const {build}=tool("esbuild"),{webkit}=tool("playwright")
const app=path.resolve(__dirname,"../sites-v23/app"),pub=path.resolve(app,"../public")
const fixture=`
import {createRoot} from "react-dom/client"
import {RoomArtLayer} from "./room-art-layer"
import {reviewedRoomArtwork as art} from "./room-art-config"
const root=createRoot(document.getElementById("root"))
window.clicks=[]
window.room=(hour,actors=false)=>root.render(<RoomArtLayer art={art} hour={hour} today="2026-12-26" tabbyHome={actors} angelVisible={actors} visitor={false} ja={false} toggleMemorial={()=>window.clicks.push("memorial")} petCat={()=>{}} onCalendar={()=>window.clicks.push("calendar")} pet={null} playing={false} step={0} motion={false}/>)
window.room(12)
`
async function main(){
 const bundle=(await build({stdin:{contents:fixture,resolveDir:app,loader:"jsx"},bundle:true,write:false,jsx:"automatic",loader:{".css":"empty"}})).outputFiles[0].text
 const browser=await webkit.launch()
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 let blocked=new Set(["/home/home-room-day.webp"]),attempts=[]
 page.on("pageerror",e=>{throw e})
 await page.route("**/*",r=>{
  const u=new URL(r.request().url())
  if(u.origin==="https://room.invalid"){
   if(u.pathname==="/")return r.fulfill({contentType:"text/html",body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+fs.readFileSync(path.join(app,"globals.css"),"utf8")+fs.readFileSync(path.join(app,"map-wall.css"),"utf8")+'</style><div class="vShell" id="root"></div><script src="/app.js"></script>'})
   if(u.pathname==="/app.js")return r.fulfill({contentType:"application/javascript",body:bundle})
   if(u.pathname.startsWith("/home/home-room-"))attempts.push(u)
   if(blocked.has(u.pathname))return r.abort()
   const f=path.resolve(pub,"."+u.pathname)
   if(f.startsWith(pub+path.sep)&&fs.existsSync(f)&&/\.(webp|png|svg)$/.test(f))return r.fulfill({path:f})
  }
  return r.abort()
 })
 await page.goto("https://room.invalid/")
 const backdrop=page.locator('img[alt="和室场景"]')
 if(process.env.EXPECT_BASELINE==="1"){
  await page.getByText("房间美术素材暂未加载；请稍后再试。").waitFor()
  blocked.clear()
  await page.evaluate(()=>window.dispatchEvent(new Event("online")))
  await page.waitForTimeout(800)
  assert.equal(await backdrop.count(),0)
  console.log("baseline: first day failure remained blank after online; requests",attempts.length)
  return
 }
 const waitArt=async name=>page.waitForFunction(n=>{
  const im=document.querySelector('img[alt="和室场景"]')
  return im?.complete&&im.naturalWidth>0&&new URL(im.src).pathname===n
 },name)
 await page.getByRole("button",{name:"重试房间素材"}).waitFor({timeout:15000})
 blocked.clear()
 await page.evaluate(()=>window.dispatchEvent(new Event("online")))
 await waitArt("/home/home-room-day.webp")
 // Switch hour while the destination is failing: keep the last successfully
 // decoded picture and existing calendar/urn controls.
 blocked.add("/home/home-room-night.webp")
 await page.evaluate(()=>window.room(22))
 await page.waitForFunction(()=>document.querySelector('img[alt="和室场景"]')?.src.includes("home-room-day.webp"))
 await page.getByRole("button",{name:"点击挂历查看日程"}).tap()
 await page.getByRole("button",{name:"点击骨灰盒，查看纪念角"}).tap()
 assert.deepEqual(await page.evaluate(()=>window.clicks),["calendar","memorial"])
 await page.getByRole("button",{name:"重试房间素材"}).waitFor({timeout:15000})
 blocked.clear()
 await page.getByRole("button",{name:"重试房间素材"}).tap()
 await waitArt("/home/home-room-night.webp")
 // Already decoded day is available while changing back.
 await page.evaluate(()=>window.room(12))
 await waitArt("/home/home-room-day.webp")
 // A missing individual companion must not destroy the whole room.
 blocked.add("/companion/rourou-brownblack-aligned.webp")
 await page.evaluate(()=>window.room(12,true))
 await page.getByText("部分伙伴素材暂未加载，房间设施仍可用。").waitFor()
 await waitArt("/home/home-room-day.webp")
 await page.getByRole("button",{name:"点击挂历查看日程"}).tap()
 blocked.clear()
 await page.evaluate(()=>window.room(12,false))
 await page.evaluate(()=>window.room(12,true))
 await page.getByText("部分伙伴素材暂未加载，房间设施仍可用。").waitFor({state:"hidden"})
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('[data-cat] img')).every(im=>im.complete&&im.naturalWidth>0))
 for(const kind of ["day","night"]){
  const list=attempts.filter(u=>u.pathname.includes("-"+kind+".webp")).map(u=>u.searchParams.get("retry")??"0")
  assert.ok(list.includes("4"),kind+" recovery attempt missing")
 }
 console.log("WebKit",browser.version(),"initial outage→online recovery; last-good day→failed night→manual recovery; controls and return to day passed; individual cat failure isolated")
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
