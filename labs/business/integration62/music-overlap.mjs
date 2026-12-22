// Node 24, unbound source copy only. Silent doubles, no media, timers or storage.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const [root,mode,...extra]=process.argv.slice(2)
assert.ok(root && !extra.length && [undefined,'--replay'].includes(mode))
const file=resolve(root,'app/music-logic.ts')
const fingerprint=createHash('sha256').update(readFileSync(file)).digest('hex')
if(mode) assert.equal(fingerprint,'dbb758616c1e525aa10a4fdea07441b509e4fd4293abecfd8d2ff83fcbdb70df')
const {MusicController}=await import(pathToFileURL(file).href)

async function run(action,outcome) {
  const first=Promise.withResolvers(), started=Promise.withResolvers()
  const prefs=[],states=[],handles=[],live=new Set()
  let sequence=0,plays=0
  function issue(){const id=String(++sequence);live.add(id);return id}
  const controller=new MusicController({
    loadCover:async()=>issue(),
    async loadAudio(){
      const handle={
        url:issue(),active:false,
        play(){
          if(++plays===1){started.resolve();return first.promise}
          this.active=true
          return Promise.resolve()
        },
        pause(){this.active=false},
      }
      handles.push(handle)
      return handle
    },
    revoke:id=>assert.ok(live.delete(id)),
    remember:v=>prefs.push(v),
    onChange:s=>states.push(s),
  })
  const old=controller.toggle()
  await started.promise
  assert.equal(controller.state,'loading')
  if(action==='close')controller.close()
  if(action==='remount'){controller.dispose();controller.revive()}
  if(action==='cancel')assert.equal(await controller.toggle(),'paused')
  assert.equal(await controller.toggle(),'playing')
  assert.equal(handles.length,action==='cancel'?1:2)
  assert.equal(plays,2)
  const latest=handles.at(-1)
  assert.ok(latest.active)
  assert.ok(live.has(latest.url))
  if(outcome==='resolve')first.resolve()
  else first.reject(new Error('synthetic interruption'))
  await old
  assert.equal(controller.state,'playing')
  assert.equal(states.at(-1),'playing')
  assert.equal(prefs.at(-1),true)
  assert.ok(live.has(latest.url))
  const mismatch=!latest.active
  controller.close()
  assert.equal(prefs.at(-1),false)
  assert.equal(live.size,0)
  assert.ok(handles.every(h=>!h.active))
  return mismatch
}

const failures=[]
for(const action of ['close','cancel','remount']){
  for(const outcome of ['reject','resolve']){
    if(await run(action,outcome))failures.push(action+'-'+outcome)
  }
}
console.log(JSON.stringify({cases:6,pausedWhilePlaying:failures}))
// Replay guards the historical observation. Only default mode checks acceptance.
if(mode)assert.deepEqual(failures,['close-resolve','cancel-resolve','remount-resolve'])
else if(failures.length)process.exitCode=1
