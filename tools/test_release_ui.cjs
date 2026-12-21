// Node 24. Use local TypeScript if installed, otherwise Playwright's bundled TSX transformer.
// Synthetic render harness only. Does not execute any platform or app data module.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const app=path.resolve(__dirname,'../sites-v23/app')
const read=file=>fs.readFileSync(path.join(app,file),'utf8')
function compile(file){
 const source=read(file),filename=path.join(app,file)
 let ts
 try{ts=require(require.resolve('typescript',{paths:[app]}))}catch{/* optional */}
 if(ts){
  const result=ts.transpileModule(source,{fileName:filename,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}})
  assert.equal(result.diagnostics.length,0)
  return result.outputText
 }
 const pw=path.dirname(require.resolve('playwright'))
 return require(path.join(pw,'lib/transform/babelBundle.js')).babelTransform(source,filename,false,[],[]).code
}
const built=Object.fromEntries(['history-before.ts','history-page.ts','page.tsx','collection.tsx'].map(file=>[file,compile(file)]))
const element=(type,props,key)=>({type,props,key})
const jsx={jsx:element,jsxs:element,Fragment:Symbol('fragment')}
function renderModules(log,settings={}){
 let cursor=0
 const values=new Map(),effects=[]
 // Hook positions are local to the unmodified Game entry and checked by rendered results.
 const initial={0:!!settings.offline,7:log,9:8,17:!!settings.warn,18:settings.ready!==false,25:{lang:settings.ja?1:0},29:'12:34:56'}
 const hooks={
  useState(v){const i=cursor++;if(!values.has(i))values.set(i,initial[i]??v);return [values.get(i),x=>values.set(i,x)]},
  useEffect(fn){effects.push(fn)},useMemo:fn=>fn(),useRef:v=>({current:v}),useCallback:f=>f
 }
 const data={seed:[],cats:[],groups:[],actions:[],states:[],blank:{},audit:()=>({}),dailyPlan:()=>({ids:[]}),maintenance:()=>[],spent:()=>[],bike:()=>({remain:999}),restore:()=>({all:[{id:'r2-0',section:2}],paid:new Set()}),recurring:()=>false,effective:a=>a,tokyo:v=>new Date(v).toISOString().slice(0,10)}
 const imports={'react':hooks,'./data':data,'./collection':{useSky:()=>null},'./World':{outfit:()=>0},'./language':{jp:(t,k)=>t[k],n:String}}
 const listeners={},navigator={onLine:true}
 const window={addEventListener:(k,f)=>listeners[k]=f,removeEventListener:(k,f)=>{assert.equal(listeners[k],f);delete listeners[k]}}
 const run=(file,suffix='')=>{
  const exports={}
  vm.runInNewContext(built[file]+'\n'+suffix,{exports,window,navigator,require:id=>id.endsWith('jsx-runtime')?jsx:imports[id]||{}},{timeout:3000})
  return exports
 }
 imports['./history-page']=run('history-page.ts')
 imports['./history-before']=run('history-before.ts')
 const page=run('page.tsx','exports.render=Game;')
 return {render(){cursor=0;effects.length=0;return page.render()},effects,listeners,navigator,memoir:run('collection.tsx').Memoir}
}
function flat(v){
 if(Array.isArray(v))return v.flatMap(flat)
 if(v==null||typeof v==='boolean')return []
 if(typeof v!=='object')return [v]
 return [v,...flat(v.props?.children)]
}
const strings=v=>flat(v).filter(x=>typeof x!=='object').join('')
const button=(v,label)=>flat(v).find(x=>x.type==='button'&&strings(x)===label)
const fixture=n=>Array.from({length:n},(_,i)=>({task:{id:'x'+i,title:'T'+i,section:10,cost:9123456},stamp:'2026-01-01T00:00:00Z'}))
test('loading hides records, offline signal changes copy and cleans up listeners',()=>{
 const m=renderModules(fixture(5),{ready:false})
 const v=m.render()
 assert.match(strings(v),/正在读取/)
 assert.doesNotMatch(strings(v),/T4/)
 const clean=m.effects[0]()
 m.navigator.onLine=false;m.listeners.offline()
 assert.match(strings(m.render()),/当前离线/)
 m.navigator.onLine=true;m.listeners.online()
 assert.match(strings(m.render()),/正在读取/)
 clean();assert.deepEqual(m.listeners,{})
})
test('actual history buttons paginate and reset, masked amounts remain hidden',()=>{
 const log=fixture(201),before=JSON.stringify(log)
 const m=renderModules(log,{warn:true})
 let view=m.render()
 assert.match(strings(view),/12:34:56 JST/)
 assert.match(strings(view),/1–30 \/ 201/)
 assert.equal(button(view,'上一页').props.disabled,true)
 assert.equal(flat(view).filter(x=>x.type==='details').length,30)
 assert.doesNotMatch(strings(view),/9123456/)
 button(view,'下一页').props.onClick();view=m.render()
 assert.match(strings(view),/31–60 \/ 201/)
 button(view,'财务').props.onClick();view=m.render()
 assert.match(strings(view),/1–30 \/ 201/)
 assert.equal(JSON.stringify(log),before)
})
test('Japanese small history keeps progressive disclosure',()=>{
 const m=renderModules(fixture(31),{ja:true,offline:true})
 const v=m.render()
 assert.match(strings(v),/オフライン/)
 button(v,'もっと見る').props.onClick()
 assert.equal(flat(m.render()).filter(x=>x.type==='details').length,31)
})
test('memoir uses first completion and honors manual entries',()=>{
 const task={id:'a',title:'SYNTH',section:0,status:2,date:''}
 const log=['2025-03-02','2026-04-01'].map(stamp=>({task,stamp}))
 const m=renderModules([])
 const tree=m.memoir({all:[task,{id:'b',title:'NOTE',section:15,date:'2025-05-04'}],log,l:c=>c})
 assert.match(strings(tree),/2025 \/ 03/)
 assert.match(strings(tree),/2025 \/ 05/)
 assert.doesNotMatch(strings(tree),/2026 \/ 04/)
})
