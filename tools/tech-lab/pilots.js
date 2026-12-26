import Fuse from "fuse.js"
import Dexie from "dexie"
import {Howl} from "howler"
import {Application,Graphics} from "pixi.js"

function check(ok,why){if(!ok)throw Error(why)}

function search(){
  const records=[
    {id:1,visible:true,title:"成田駅 ナリタ Ａ２",memo:"secret"},
    {id:2,visible:false,title:"成田駅"},
    {id:3,visible:true,title:"住宅",archived:true},
    {id:4,title:"成田駅"}
  ]
  const norm=s=>s.normalize("NFKC").toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96))
  const index=new Fuse(records.filter(r=>r.visible===true&&!r.archived)
    .map(r=>({id:r.id,title:norm(r.title)})),{keys:["title"],ignoreLocation:true,threshold:.25})
  for(const term of ["成田駅","なりた","ﾅﾘﾀ","a2"]){
    const hits=index.search(norm(term))
    check(hits.length===1&&hits[0].item.id===1&&!("memo" in hits[0].item),"search scope")
  }
  for(const term of ["secret","住宅"])check(!index.search(term).length,"excluded field")
}

async function drafts(){
  const db=new Dexie("fixture-"+crypto.randomUUID())
  db.version(1).stores({drafts:"[owner+task]"})
  const now=100000,ttl=60000
  const valid=r=>typeof r.text==="string" && r.text.length<=500 &&
    Number.isSafeInteger(r.at) && r.at<=now && r.at>now-ttl
  const put=({owner,task,text})=>db.drafts.put({owner,task,text,at:now})
  try{
    await put({owner:"A",task:"1",text:"旧",memo:"secret"})
    await put({owner:"A",task:"1",text:"新",memo:"secret"})
    await put({owner:"B",task:"1",text:"別"})
    await put({owner:"A",task:"2",text:"二"})
    await db.drafts.bulkPut([now-ttl,now+1,null,now].map((at,i)=>({
      owner:"A",task:"bad"+i,text:i===3?"x".repeat(501):"stale",at
    })))
    db.close()
    await db.open()
    await db.drafts.filter(r=>!valid(r)).delete()
    const row=await db.drafts.get(["A","1"])
    check(row.text==="新"&&!("memo" in row)&&await db.drafts.count()===3,"draft projection and expiry")
    check((await db.drafts.get(["B","1"])).text==="別","draft isolation")
  }finally{db.close();await Dexie.delete(db.name)}
  check(!await Dexie.exists(db.name),"cleanup")
}

// One second of zero-valued PCM. No recording, media URL or production player.
function silentWav(){
  const b=new Uint8Array(16044),v=new DataView(b.buffer)
  for(const [i,s] of [[0,"RIFF"],[8,"WAVEfmt "],[36,"data"]])b.set(new TextEncoder().encode(s),i)
  for(const [i,n] of [[4,16036],[16,16],[24,8000],[28,16000],[40,16000]])v.setUint32(i,n,true)
  for(const [i,n] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(i,n,true)
  return "data:audio/wav;base64,"+btoa(String.fromCharCode(...b))
}
async function playback(){
  const sound=new Howl({src:[silentWav()],format:["wav"],preload:false,volume:0})
  const event=name=>new Promise((resolve,reject)=>{
    sound.once(name,resolve)
    for(const type of ["loaderror","playerror"])sound.once(type,(_,e)=>reject(Error(String(e))))
  })
  try{
    const started=event("play")
    sound.load()
    const id=sound.play()
    check(await started===id&&sound.playing(id),"play")
    sound.pause(id)
    check(!sound.playing(id),"pause")
    const resumed=event("play")
    sound.play(id)
    check(await resumed===id&&sound.playing(id),"resume")
    sound.stop(id)
    check(!sound.playing(id),"stop")
  }finally{sound.unload()}
}

async function pixels(){
  const gl=document.createElement("canvas").getContext("webgl2")
  if(!gl)return "WebGL2 unavailable; skipped"
  gl.getExtension("WEBGL_lose_context")?.loseContext()
  const app=new Application()
  await app.init({width:64,height:64,preference:"webgl",autoStart:false,antialias:false,background:0x07152e})
  try{
    const pin=new Graphics().rect(-3,-8,6,6).rect(-1,-2,2,2).fill(0xe6bd62)
    app.stage.addChild(pin)
    for(const x of [16,48]){
      pin.position.set(x,32)
      app.render()
      const c=app.renderer.gl,rgba=new Uint8Array(4)
      c.readPixels(x,64-31,1,1,c.RGBA,c.UNSIGNED_BYTE,rgba)
      check(rgba[0]>200&&rgba[1]>150&&rgba[2]<130,"pin pixel")
    }
    return "two WebGL positions rendered"
  }finally{app.destroy(true,{children:true})}
}

document.querySelector("button").onclick=async()=>{
  try{
    await playback()
    search()
    await drafts()
    const pixi=await pixels()
    window.outcome={ok:true,pixi}
  }catch(e){window.outcome={ok:false,error:String(e)+" "+e.stack?.slice(0,200)}}
}
