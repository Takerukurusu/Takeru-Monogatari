// Supply an unbound project directory with local build dependencies.
// The component runs with fake hooks, deferred bytes and a silent audio double.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {runInNewContext} from 'node:vm'

const project=resolve(process.argv[2])
const local=createRequire(resolve(project,'package.json'))
const {buildSync}=local('esbuild')
const code=buildSync({
  entryPoints:[resolve(project,'app/music-player.tsx')],bundle:true,
  packages:'external',platform:'node',format:'cjs',jsx:'automatic',write:false,
}).outputFiles[0].text

async function trial(mode) {
  const hooks=[],effects=[],urls=new Set(),writes=[]
  const pending=Promise.withResolvers()
  let index=0,plays=0,active=0
  const react={
    useState(value){
      const slot=index++
      if(!(slot in hooks)) hooks[slot]=value
      return [hooks[slot],v=>{hooks[slot]=typeof v==='function'?v(hooks[slot]):v}]
    },
    useRef(value){return hooks[index++]??={current:value}},
    useEffect(fn){const slot=index++; if(!(slot in hooks))hooks[slot]=effects.push(fn)},
  }
  const jsx=(type,props)=>({type,props})
  const module={exports:{}}
  runInNewContext(code,{
    module,atob,Blob,
    require(id){
      if(id==='react')return react
      assert.equal(id,'react/jsx-runtime')
      return {jsx,jsxs:jsx}
    },
    fetch:async()=>{await pending.promise; return {ok:true,text:async()=>'AAEC'}},
    localStorage:{getItem:()=>null,setItem:(_,v)=>writes.push(JSON.parse(v).on)},
    URL:{createObjectURL(){const id=Symbol();urls.add(id);return id},revokeObjectURL:id=>urls.delete(id)},
    Audio:class {
      async play(){plays++; if(!this.running)active++; this.running=true}
      pause(){if(this.running)active--;this.running=false}
    },
  },{timeout:2000})
  const cleanups=[]
  function render(){
    index=0
    const tree=module.exports.MusicPlayer({ja:false})
    for(const effect of effects.splice(0))cleanups.push(effect())
    const buttons=[]
    function visit(node){
      if(Array.isArray(node))return node.forEach(visit)
      if(!node?.props)return
      if(node.type==='button')buttons.push(node.props)
      visit(node.props.children)
    }
    visit(tree)
    return buttons
  }
  const unmount=()=>cleanups.splice(0).forEach(fn=>fn?.())
  const start=render().find(p=>'aria-pressed' in p).onClick()
  assert.equal(plays,0)
  const controls=render()
  if(mode==='close')controls.find(p=>!('aria-pressed' in p)).onClick()
  if(mode==='unmount')unmount()
  pending.resolve()
  await start
  await new Promise(resolve=>setImmediate(resolve))
  if(mode==='control'){
    assert.equal(plays,1)
    assert.equal(active,1)
    render().find(p=>!('aria-pressed' in p)).onClick()
    assert.equal(active,0)
    assert.equal(writes.at(-1),false)
  }
  const late=mode!=='control' && (plays>0 || writes.at(-1)===true)
  unmount()
  return {mode,plays,late,activeAfterUnmount:active,unreleased:urls.size}
}

const rows=[]
for(const mode of ['control','close','unmount'])rows.push(await trial(mode))
console.log(JSON.stringify(rows))
const findings=rows.filter(row=>row.late || row.activeAfterUnmount || row.unreleased)
if(process.argv.includes('--reproduce-88')){
  assert.deepEqual(rows.map(r=>[r.late,r.activeAfterUnmount,r.unreleased]),
    [[false,0,1],[true,0,1],[true,1,2]])
} else if(findings.length)process.exitCode=1
