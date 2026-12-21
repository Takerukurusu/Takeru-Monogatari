// Optional isolated CLIENT build only. Read output in memory, emit aggregate numbers only.
import {gzipSync} from "node:zlib"
import assert from "node:assert/strict"
import {pathToFileURL} from "node:url"
export function measure(bundle){
  const chunks=new Map(Object.values(bundle).filter(x=>x.type==='chunk').map(x=>[x.fileName,x]))
  const eager=new Set(),seen=new Map()
  function visit(name){
    if(eager.has(name)||!chunks.has(name))return
    eager.add(name)
    chunks.get(name).imports.forEach(visit)
  }
  for(const chunk of chunks.values())if(chunk.isEntry)visit(chunk.fileName)
  assert.ok(eager.size,'No client entry')
  const group=()=>({chunks:0,bytes:0,gzip:0})
  const entry=group(),other=group()
  for(const [name,c] of chunks){
    const g=eager.has(name)?entry:other
    g.chunks++
    g.bytes+=Buffer.byteLength(c.code)
    g.gzip+=gzipSync(c.code).length
    for(const [id,m] of Object.entries(c.modules)){
      if(m.renderedLength>0)seen.set(id,(seen.get(id)||0)+1)
    }
  }
  return {entry,other,repeatedRenderedIds:Array.from(seen.values()).filter(n=>n>1).length}
}
export default function probe(){
  return {name:'offline-client-measure',apply:'build',enforce:'post',
    generateBundle(_,bundle){
      if(this.environment?.name==='client')console.log('Client JS',measure(bundle))
    }}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const chunk=(fileName,isEntry,imports,code)=>({type:'chunk',fileName,isEntry,imports,code,modules:{test:{renderedLength:1}}})
  const r=measure({a:chunk('a',true,['b','c'],'a'),b:chunk('b',false,['a'],'日'),
    c:chunk('c',false,['b'],'c'),d:chunk('d',false,[],'d'),asset:{type:'asset'}})
  assert.deepEqual([r.entry.chunks,r.entry.bytes,r.other.chunks,r.repeatedRenderedIds],[3,5,1,1])
  assert.equal(r.other.gzip,gzipSync('d').length)
  console.log('PASS synthetic client graph')
}
