// Isolated component contract tests using invented values; no real app or network.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {babelTransform}=require(path.join(path.dirname(require.resolve('playwright')),'lib/transform/babelBundle.js'))
const app=path.resolve(process.argv[2]);const jsx=(tag,props)=>({tag,...props});const walk=x=>Array.isArray(x)?x.flatMap(walk):x&&typeof x==='object'?[x,...walk(x.children)]:[]
function load(file,modules){const code=babelTransform(fs.readFileSync(path.join(app,file),'utf8'),path.join(app,file),false,[],[]).code,out={};new Function('exports','require',code)(out,n=>n==='react/jsx-runtime'?{jsx,jsxs:jsx}:modules[n]??new Proxy({},{get:(_,key)=>key}));return out}
const noop=()=>{};const l=(a,b)=>a
// Yearly cumulative sums exactly match sequential prefixes, including negative adjustment and zero.
const rows=[{month:1,done:1,exp:8,cost:5},{month:2,done:0,exp:0,cost:0},{month:3,done:2,exp:-3,cost:3}]
const {Trends}=load('year.tsx',{'./next-core':{months:()=>rows},'./data':{tokyo:noop}})
const trend=walk(Trends({done:[],events:[],entries:[],year:2032,l})).filter(n=>n.tag==='tr').slice(1)
assert.deepEqual(trend.map(t=>t.children[3].children),[8,8,5]);assert.deepEqual(rows.map(r=>r.exp),[8,0,-3])
// Query reset and keyboard clamping even if the underlying records shrink.
let hooks=[],cursor=0
const fake={useState(v){const i=cursor++;if(!(i in hooks))hooks[i]=v;return [hooks[i],x=>hooks[i]=typeof x==='function'?x(hooks[i]):x]},useRef:()=>({current:null}),useMemo:f=>f(),useEffect:noop}
const {GlobalSearch}=load('search-calendar.tsx',{react:fake,'./search-logic':{searchRecords:(records,q)=>records.filter(t=>t.title.includes(q)).map(task=>({task}))}})
let records=[{id:'a',title:'alpha'},{id:'b',title:'beta'}],picked=[]
const draw=()=>{cursor=0;return GlobalSearch({records,ja:false,l,title:t=>t.title,sectionLabel:()=>'',open:t=>picked.push(t.id),close:noop})}
const input=()=>walk(draw()).find(n=>n.tag==='input')
const key=k=>input().onKeyDown({key:k,preventDefault:noop})
key('ArrowDown');assert.equal(input()['aria-activedescendant'],'search-hit-1');records=records.slice(0,1);assert.equal(input()['aria-activedescendant'],'search-hit-0');key('Enter');assert.deepEqual(picked,['a']);input().onChange({target:{value:'none'}});key('ArrowDown');assert.equal(input()['aria-activedescendant'],undefined);input().onChange({target:{value:'alpha'}});assert.equal(input()['aria-activedescendant'],'search-hit-0')
// Privacy gate: SSR never renders private children. Active demo remains isolated; subscription cleans up.
let server=true,mode='fixture-pin-hash',subscriptions=[];const listeners=new Map()
global.window={addEventListener:(k,f)=>listeners.set(k,f),removeEventListener:(k,f)=>{assert.equal(listeners.get(k),f);listeners.delete(k)}}
global.localStorage={getItem:()=>mode};global.document={documentElement:{lang:'ja'}}
const {Gate}=load('showcase.tsx',{react:{useState:fake.useState,useSyncExternalStore:(sub,get,ssr)=>{subscriptions.push(sub);return server?ssr():get()}}})
const child={tag:'private-fixture'};assert.equal(Gate({children:child}).tag,'div');server=false;const demo=Gate({children:child});assert.notEqual(demo,child);assert.equal(demo.pass,mode);assert.equal(demo.jp,true);mode=null;assert.equal(Gate({children:child}),child);const unsubscribe=subscriptions[0](noop);assert.equal(listeners.size,3);unsubscribe();assert.equal(listeners.size,0)
// Animation uses cancellable callbacks rather than immediate effect-time writes.
const street=fs.readFileSync(path.join(app,'Street.tsx'),'utf8');assert.match(street,/const frame=requestAnimationFrame\(\(\)=>\{reset\(\)/);assert.match(street,/cancelAnimationFrame\(frame\);clearTimeout\(t\);clearTimeout\(u\)/);assert.match(street,/if\(!motion\)\{clock.current.key="";const timer=window.setTimeout/)
console.log('PASS focused: annual prefixes, search reset/clamp, SSR privacy gate and subscription cleanup, animation cancellation contract')
