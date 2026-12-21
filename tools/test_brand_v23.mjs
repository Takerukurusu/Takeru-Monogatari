// Run with Node 24 from the review branch root. No app, network or storage bindings.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const read = path => readFileSync('sites-v23/'+path,'utf8')
const title = 'Takeru Monogatari'
const world = read('app/World.tsx')
assert.ok(world.includes('className="signature">'+title+'<b'))
assert.ok(world.includes('aria-label="猛物語 · '+title+' · 跳过 / スキップ"'))
assert.equal(world.match(/takeru-title\.webp/g).length,2)
const layout = read('app/layout.tsx')
assert.equal(layout.split('猛物語 6.0 · '+title).length,3)
assert.ok(read('app/mcp/route.ts').includes('serverInfo:{name:"'+title+'"'))
const vault = read('app/vault.tsx')
const expr = vault.match(/el\.download=([^;]+)/)[1]
for (const full of [false,true]) {
  assert.equal(vm.runInNewContext(expr,{rev:42,full},{timeout:500}),
    'Takeru_Monogatari_SLOT001_REV42'+(full?'.tgbackup':'.json'))
}
const manifest = JSON.parse(read('public/manifest.webmanifest'))
assert.equal(manifest.name,'猛物語 6.0 · '+title)
assert.equal(manifest.short_name,'猛物語 6.0')
const callbacks = {}
const removed = []
const context = {
  self:{addEventListener:(k,f)=>callbacks[k]=f,clients:{claim:async()=>{}}},
  caches:{keys:async()=>['mou-art-takeru-gatari-1','mou-art-takeru-monogatari-1','mou-art-takeru-monogatari-v25-ui1','mock-other'],
    delete:async k=>removed.push(k)}
}
const files = vm.runInNewContext(read('public/mou-sw.js')+'\nfiles',context,{timeout:500})
let pending
callbacks.activate({waitUntil:p=>pending=p})
await pending
assert.deepEqual(removed,['mou-art-takeru-gatari-1','mou-art-takeru-monogatari-1'])
for(const size of [180,192,512,1024]){
  const path='/takeru-monogatari-'+size+'.png'
  const png=readFileSync('sites-v23/public'+path)
  // Existing installs may still request the pre-rename URL directly.
  const legacy='/takeru-gatari-'+size+'.png'
  const original=readFileSync('sites-v23/public'+legacy)
  assert.ok(original.equals(png),legacy+' must match '+path)
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
  assert.ok(!layout.includes(legacy) && !manifest.icons.some(i=>i.src===legacy))
  assert.equal(png.readUInt32BE(16),size)
  assert.equal(png.readUInt32BE(20),size)
  if(size<1024) assert.ok(files.includes(path))
  if(size<=192) assert.ok(layout.includes(path))
  if([192,512].includes(size)) assert.ok(manifest.icons.some(i=>i.src===path&&i.sizes===size+'x'+size))
}
console.log('PASS opening, metadata, MCP label, export names, mock cache activation and all four legacy/current PNG pairs')
