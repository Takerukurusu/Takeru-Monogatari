// Isolate only the pinned label initializer and revision check.
// Simulated hook slots and synthetic metadata. No app, UI, storage or network.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {stripTypeScriptTypes} from 'node:module'
import {runInNewContext} from 'node:vm'
import test from 'node:test'
import assert from 'node:assert/strict'

const [path,mode='strict',...extra]=process.argv.slice(2)
assert.ok(['replay','strict'].includes(mode)&&!extra.length)
const source=readFileSync(path,'utf8')
assert.ok([
  '77022c0db6d3809828e66c20f4bf2196949cd59f01d55e09577006914b627862',
  '3cc107944e88a9d65b8f5ed4598574cba379d7949c427d705a97f2beee44f3e5'
].includes(createHash('sha256').update(source).digest('hex')))
const start=source.indexOf('const [days,B]=')
const end=source.indexOf('useEffect(',start)
assert.ok(start>0&&end>start)
const code=stripTypeScriptTypes('()=>{'+source.slice(start,end)+'\nreturn cached}')
const denied=Symbol('blocked')
function session(){
  const slots=[]
  let index,dirty,raw,reads=0
  const ctx={
    key:'synthetic',log:[],lastAward:()=>[],useRef:()=>({current:null}),
    localStorage:{getItem(){
      reads++
      if(raw===denied)throw Error('unavailable')
      return raw
    }},
    useState(init){
      const n=index++
      if(!(n in slots))slots[n]=typeof init==='function'?init():init
      return [slots[n],value=>{
        if(!Object.is(value,slots[n]))dirty=true
        slots[n]=value
      }]
    }
  }
  const render=runInNewContext(code,ctx,{timeout:1000,codeGeneration:{strings:false,wasm:false}})
  return (rev,value)=>{
    ctx.log=Array(rev)
    raw=value
    let label,passes=0
    do{
      index=0
      dirty=false
      assert.ok(++passes<=3)
      label=render()
    }while(dirty)
    return {label,reads}
  }
}
const first=JSON.stringify({when:'A'})
const second=JSON.stringify({when:'B'})
const replay=mode==='replay'
for(const [name,raw] of [['empty',null],['denied',denied],['malformed','{']]){
  test('initial '+name,()=>assert.deepEqual(session()(0,raw),{label:'',reads:1}))
}
test('revision reloads a changed label and a later removal',()=>{
  const render=session()
  assert.deepEqual(render(0,first),{label:'A',reads:1})
  assert.deepEqual(render(1,second),{label:'B',reads:2})
  assert.deepEqual(render(2,null),{label:'',reads:3})
})
for(const [name,raw] of [['denied',denied],['malformed','{']]){
  test('revision with '+name+' storage',()=>{
    const render=session()
    render(0,first)
    const failed=render(1,raw)
    const retry=render(1,second)
    const recovered=render(2,second)
    assert.deepEqual(recovered,{label:'B',reads:3})
    if(replay)assert.deepEqual([failed,retry],[{label:'A',reads:2},{label:'A',reads:2}])
    else assert.equal(failed.label,'')
  })
}
test('external removal at the same revision, simulated rerender',()=>{
  const render=session()
  render(1,first)
  const result=render(1,null)
  assert.equal(result.label,replay?'A':'')
})
test('non-text metadata cannot be used as a label',()=>{
  const result=session()(0,JSON.stringify({when:{}}))
  assert.equal(typeof result.label,replay?'object':'string')
})
