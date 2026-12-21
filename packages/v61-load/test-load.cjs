const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {babelTransform}=require(path.join(path.dirname(require.resolve("playwright")),"lib/transform/babelBundle.js"))
class Component {
 constructor(props){this.props=props}
 setState(change){this.state={...this.state,...change}}
}
const jsx=(tag,props,key)=>({tag,...props,key})
function read(name){
 const file=path.resolve(process.argv[2],name+'.tsx')
 const js=babelTransform(fs.readFileSync(file,'utf8'),file,false,[],[]).code
 const out={}
 new Function('exports','require',js)(out,n=>n==='react'?{Component}:n==='react/jsx-runtime'?{jsx,jsxs:jsx}:new Proxy({},{get:(_,key)=>key}))
 return out
}
async function test(){
 const {onDemand}=read("on-demand")
 const l=(cn,ja)=>ja
 const view=()=>null
 let calls=0,job
 const lazy=onDemand(()=>{calls++;job=Promise.withResolvers();return job.promise})
 const first=new lazy({l}),second=new lazy({l})
 assert.equal(first.render().role,'status')
 assert.equal(calls,0)
 first.componentDidMount();second.componentDidMount()
 assert.equal(calls,1)
 first.componentWillUnmount()
 job.reject(Error("offline"))
 const flush=()=>new Promise(r=>setImmediate(r))
 await flush()
 assert.equal(first.state.failed,false)
 assert.equal(second.render().role,'alert')
 assert.equal(second.render().children[1].children,'再読み込み')
 second.props={l:cn=>cn,value:74}
 assert.equal(second.render().children[1].children,'重新加载')
 second.render().children[1].onClick()
 assert.equal(calls,2)
 assert.equal(second.render().role,'status')
 job.resolve(view);await flush()
 assert.equal(second.render().tag,view)
 assert.equal(second.render().value,74)
 assert.equal(first.state.ready,false)
 const cached=new lazy({l})
 cached.componentDidMount()
 assert.equal(cached.render().tag,view)
 assert.equal(calls,2)
 const annual=read("annual-panel").AnnualPanel({year:2026,cardKey:'fixture',ja:true,l})
 assert.deepEqual(annual.children.map(x=>x.tag),['Trends','Postcard'])
 assert.equal(annual.children[1].key,'fixture')
 const garage=read("garage-panel").GaragePanel({l,service:'fixture',car:{entries:[]},parts:[]})
 assert.equal(garage.tag,'Garage')
 assert.deepEqual(garage.service.children.map(x=>x.tag||x),['Instrument','Drive','fixture'])
 console.log("PASS deferred loading, retry, caching, unmount and panel wiring (mock JSX)")
}
test().catch(e=>{console.error(e);process.exitCode=1})
