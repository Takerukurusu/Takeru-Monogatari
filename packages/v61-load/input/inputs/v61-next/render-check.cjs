// Optional isolated TSX check. Requires a Playwright checkout exposing babelBundle.
// Simulates JSX and hooks with invented inputs; no browser, React renderer or app startup.
const fs=require("node:fs"), path=require("node:path"), assert=require("node:assert/strict")
const pw=path.dirname(require.resolve("playwright"))
const {babelTransform}=require(path.join(pw,"lib/transform/babelBundle.js"))
const app=path.resolve(process.argv[2],"sites-v23/app")
const compiled={}
for(const file of fs.readdirSync(app).filter(n=>n.endsWith(".tsx"))){
  const full=path.join(app,file)
  compiled[file]=babelTransform(fs.readFileSync(full,"utf8"),full,false,[],[]).code
}
const jsx=(type,props)=>({...props,type})
const nodes=x=>x==null?[]:Array.isArray(x)?x.flatMap(nodes):typeof x==="object"?[x,...nodes(x.children)]:[x]
const text=x=>nodes(x).filter(s=>typeof s==="string"||typeof s==="number").join("")
const day="2032-03-01", t={id:"demo",title:"Example",arch:false,status:0,kind:0,section:0,date:day,due:"",action:1,xp:10}
let state=[],idx=0,effect
function load(file) {
  const result={}
  function dep(id){
    if(id==="react/jsx-runtime") return {jsx,jsxs:jsx}
    if(id==="react") return {useState:v=>{
      const i=idx++
      return [state[i]??v,x=>state[i]=x]
    },useEffect:f=>{effect=f}}
    if(id==="./data") return {maintenance:()=>[],tokyo:t=>new Date(t+32400000).toISOString().slice(0,10)}
    assert.ok(["./next-core","./island.mjs","./medal-logic"].includes(id))
    return require(path.join(app,id+(id.endsWith("mjs")?"":".ts")))
  }
  new Function("require","exports",compiled[file+".tsx"])(dep,result)
  return Object.values(result)[0]
}
for(const ja of [false,true]) {
  const props={l:(cn,jp)=>ja?jp:cn,ja,today:day,day,log:[],dates:[day,day,"2032-04-02"],
    tasks:[t],entries:[],events:[],done:[t],year:2032,all:[],parts:[],pending:0,
    plan:["demo"],title:t=>t.title,reward:t=>t.xp}
  const calls=[]
  const render=(name,extra={})=>{idx=0;return load(name)({...props,...extra})}
  const brief=render("brief",{open:item=>calls.push(item)})
  nodes(brief).find(n=>n.type==="button").onClick()
  assert.equal(calls.pop(),t)
  assert.match(text(render("route-card")),/1\/9/)
  assert.match(text(render("year")),/2032/)
  assert.match(text(render("vehicle")),/90/)
  assert.ok(text(render("health",{stale:true})).includes(ja?"要確認":"需核对"))
  state=[]
  const buttons=blocked=>nodes(render("batch",{blocked,save:items=>calls.push(items)})).filter(n=>n.type==="button")
  buttons(false)[1].onClick()
  assert.ok(buttons(false).at(-1).disabled)
  nodes(render("batch")).find(n=>n.type==="input").onChange({target:{value:"2032-03-04"}})
  buttons(true).at(-1).onClick()
  assert.equal(calls.length,0)
  buttons(false).at(-1).onClick()
  assert.deepEqual(calls.pop(),[{...t,date:"2032-03-04"}])
  buttons(false)[2].onClick()
  buttons(false).at(-1).onClick()
  assert.deepEqual(calls.pop(),[{...t,arch:true}])
  state=[]
  const data=require(path.join(app,"medal-logic.ts")).gallery([],new Set(),[],day)
  assert.match(text(render("medals",{data,study:true})),/実績図鑑 · 成就图鉴/)
}
state=[]
const listeners=new Set(), styles=new Map()
const target={addEventListener:(_,fn)=>listeners.add(fn),removeEventListener:(_,fn)=>listeners.delete(fn)}
global.window={...target,visualViewport:{...target,height:360,scale:1,offsetTop:0},innerHeight:800,scrollY:950}
global.document={...target,documentElement:{style:{setProperty:(k,v)=>styles.set(k,v),removeProperty:k=>styles.delete(k)}}}
global.HTMLElement=class {}
global.requestAnimationFrame=fn=>{fn();return 1}
global.cancelAnimationFrame=()=>{}
idx=0
const Mobile=load("mobile")
Mobile({l:x=>x,show:true})
const cleanup=effect()
assert.equal(styles.get("--v61-inset"),"440px")
idx=0
assert.equal(Mobile({l:x=>x,show:true}).type,"button")
cleanup()
assert.equal(styles.size+listeners.size,0)
console.log("PASS TSX transform, mock interactions and viewport cleanup")
