// Optional, using existing Playwright and @napi-rs/canvas. No app startup or network.
const assert=require("node:assert/strict")
const fs=require("node:fs"),path=require("node:path")
const {createCanvas}=require("@napi-rs/canvas")
const {babelTransform}=require(path.join(path.dirname(require.resolve("playwright")),"lib/transform/babelBundle.js"))
const app=path.resolve(process.argv[2],"sites-v23/app")
const cache={}
let hooks=[],index=0,timers=[]
const jsx=(type,props)=>({...props,tag:type})
const nodes=x=>Array.isArray(x)?x.flatMap(nodes):x&&typeof x==="object"?[x,...nodes(x.children)]:[x]
const find=(x,tag)=>nodes(x).filter(n=>n?.tag===tag)
const text=x=>nodes(x).filter(v=>typeof v==="string"||typeof v==="number").join("")
const fakeReact={
 useState:v=>{const i=index++;return [hooks[i]??v,x=>hooks[i]=x]},
 useRef:v=>hooks[index++]??={current:v},
 useEffect:f=>{f()}
}
const names=Array.from({length:47},(_,i)=>"Area"+i)
const render=(fn,p)=>{index=0;return fn(p)}
const load=id=>{
 if(id==="react/jsx-runtime")return {jsx,jsxs:jsx}
 if(id==="react")return fakeReact
 if(id==="lucide-react"||id==="./Street")return {}
 if(id==="./language")return {cnPrefs:names,prefs:names,jp:t=>t.title,stats:names,statsJ:names}
 if(id==="./data")return {seed:[],blank:{id:""},effective:x=>x,recurring:()=>false,tokyo:t=>new Date(t+32400000).toISOString().slice(0,10)}
 if(["./visual-card","./visual-core","./next-core"].includes(id))return require(path.join(app,id+".ts"))
 assert.match(id,/^\.\/(visual-[a-z]+|widgets|collection|medals)$/)
 if(cache[id])return cache[id]
 const file=path.join(app,id+".tsx")
 const js=babelTransform(fs.readFileSync(file,"utf8"),file,false,[],[]).code
 const mod={}
 new Function("exports","require","setTimeout","clearTimeout",js)(mod,load,fn=>timers.push(fn),()=>{})
 return cache[id]=mod
}
for(const file of fs.readdirSync(app).filter(f=>f.endsWith(".tsx"))){
 const full=path.join(app,file)
 babelTransform(fs.readFileSync(full,"utf8"),full,false,[],[])
}
for(const ja of [false,true]){
 const today="2032-04-10", l=(a,b)=>ja?b:a, p={l,ja,today}
 const {Explore,Scene}=load("./widgets")
 hooks=[]
 let saved=null
 const draw=()=>render(Explore,{l,record:{next:"1,2"},save:v=>saved=v})
 const map=()=>render(load("./visual-map").JapanTiles,nodes(draw()).find(n=>n?.tag===load("./visual-map").JapanTiles))
 const cells=find(map(),"button")
 assert.equal(cells.length,47)
 cells[0].onClick()
 assert.equal(saved,null)
 assert.equal(find(map(),"button")[0]["aria-pressed"],true)
 find(draw(),"button").at(-1).onClick()
 assert.deepEqual(saved,[1,2,0])
 const sky=nodes(render(Scene,{hour:1,month:12,weather:0,motion:true,theme:0})).find(n=>n?.tag===load("./visual-sky").SkyLight)
 assert.equal(sky.fx,4)
 assert.equal(find(render(sky.tag,sky),"span").filter(n=>n.className==="vSnow").length,26)
 assert.equal(find(render(sky.tag,{...sky,motion:false}),"span").length,0)
 const t={id:"fixture",section:15,date:today,title:"Demo",next:"placeholder",code:"",note:""}
 hooks=[]
 const album=()=>render(load("./collection").Memoir,{...p,all:[t,{...t,id:"b",next:"",title:"Second"}],log:[],open:()=>{}})
 find(album(),"select")[1].onChange({target:{value:"photo"}})
 assert.ok(text(album()).includes("Demo")&&!text(album()).includes("Second"))
 assert.equal(find(album(),"img").length,1)
 find(album(),"select")[0].onChange({target:{value:"2032-03"}})
 assert.equal(find(album(),"img").length,0)
 let chosen
 const palette=render(load("./visual-theme").Palette,{...p,v:0,onPick:i=>chosen=i})
 assert.equal(find(palette,"button").length,4)
 find(palette,"button")[2].onClick()
 assert.equal(chosen,2)
 const dial=render(load("./visual-drive").Instrument,{l,car:{km:1500,oil:100,due:1600,date:today}})
 assert.equal(dial["data-state"],"soon")
 assert.match(text(dial),/100 km/)
 const trace=render(load("./visual-growth").GrowthTrace,{...p,previous:"",current:"",journal:[]})
 assert.equal(find(trace,"rect").length,8)
 const week=render(load("./visual-week").WeekQuest,{...p,dates:["2032-04-06","2032-04-07",today],tasks:[]})
 assert.match(text(week),/3\/3/)
 const burst=render(load("./visual-fx").RewardPixels,{grade:2000,level:false})
 assert.equal(find(burst,"i").length,24)
 hooks=[];timers=[]
 const notice=load("./visual-unlock").UnlockNotice
 assert.equal(render(notice,{l,count:2,revision:1,local:false}),null)
 timers=[]
 render(notice,{l,count:3,revision:2,local:true})
 timers[0]()
 assert.match(text(render(notice,{l,count:3,revision:2,local:true})),/3\/9/)
 hooks=[]
 global.document={createElement:type=>{assert.equal(type,"canvas");return createCanvas(1080,1350)}}
 const card=()=>render(load("./visual-postcard").Postcard,{...p,year:2032,events:[],done:[t]})
 find(card(),"button")[0].onClick()
 const link=find(card(),"a")[0]
 assert.equal(link.download,"Takeru-2032.png")
 const buf=Buffer.from(link.href.split(",")[1],"base64")
 assert.equal(buf.readUInt32BE(16),1080)
 assert.equal(buf.readUInt32BE(20),1350)
}
if(process.argv[3]){
 const {paint,summary}=load("./visual-card")
 const c=createCanvas(1080,1350)
 paint(c.getContext("2d"),summary(2032,Array.from({length:128},(_,i)=>new Date(Date.UTC(2032,0,1+i%76)).toISOString().slice(0,10)),[330,140,260,540,370,410,520,280,620,840,510,780]),false)
 fs.writeFileSync(process.argv[3],c.toBuffer("image/png"),{flag:"wx"})
}
console.log("PASS TSX transforms, CN/JA hook simulations for 10 additions, 1080x1350 PNG")
