// Static artifact accounting only. No app code, browser, server or network.
import {readFileSync,readdirSync,realpathSync,lstatSync} from 'node:fs'
import {resolve,relative,isAbsolute,sep} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'

const entry='virtual:vinext-app-browser-entry'
const page='app/page.tsx'
export const panels=['app/garage-panel.tsx','app/annual-panel.tsx','app/Chronicle.tsx']
const digest=b=>createHash('sha256').update(b).digest('hex')
function requireCheck(ok,message){if(!ok)throw Error(message)}
function read(root,file){
  requireCheck(typeof file==='string'&&!isAbsolute(file)&&!file.split(/[\\/]/).includes('..'),'Invalid asset path')
  const path=resolve(root,file)
  const rel=relative(root,path)
  requireCheck(rel && !isAbsolute(rel)&&!rel.startsWith('..'+sep)&&realpathSync(path)===path&&lstatSync(path).isFile(),'Nonlocal asset')
  return readFileSync(path)
}
function summarize(files){
  const result={chunks:0,bytes:0,gzip:0}
  for(const item of files){
    result.chunks++
    result.bytes+=item.bytes
    result.gzip+=item.gzip
  }
  return result
}
export function analyze(manifest,readChunk,measure){
  const graph=new Map(),files=new Set(),hashes=new Set()
  for(const [id,v] of Object.entries(manifest)){
    requireCheck(typeof v?.file==='string' && v.file.endsWith('.js'),'Unexpected manifest entry')
    requireCheck(!files.has(v.file),'Duplicate chunk path')
    files.add(v.file)
    const code=readChunk(v.file)
    requireCheck(Buffer.isBuffer(code)&&code.length>0,'Missing chunk bytes')
    const imports=v.imports??[],lazy=v.dynamicImports??[]
    requireCheck(Array.isArray(imports)&&Array.isArray(lazy),'Bad edges')
    hashes.add(digest(code))
    graph.set(id,{file:v.file,imports,lazy,entry:v.isEntry===true,
      bytes:code.length,gzip:gzipSync(code).length,code:code.toString('utf8')})
  }
  for(const v of graph.values())for(const id of [...v.imports,...v.lazy])
    requireCheck(graph.has(id),'Unresolved edge')
  const roots=[...graph].filter(([,v])=>v.entry).map(([id])=>id)
  requireCheck(roots.includes(entry)&&graph.has(page),'Missing entry or home')
  function walk(ids,followDynamic=false){
    const seen=new Set(),todo=[...ids]
    while(todo.length){
      const id=todo.pop()
      if(seen.has(id))continue
      seen.add(id)
      const v=graph.get(id)
      todo.push(...v.imports)
      if(followDynamic)todo.push(...v.lazy)
    }
    return seen
  }
  requireCheck(walk(roots,true).has(page),'Home not reachable')
  const boot=walk(roots),home=walk([...roots,page])
  const summary=ids=>summarize(Array.from(ids,id=>graph.get(id)))
  const plan={boot:summary(boot),home:summary(home),all:summarize(graph.values()),
    identicalExtraFiles:files.size-hashes.size,panels:[],unreached:graph.size-walk(roots,true).size}
  const extra=new Set()
  for(const id of panels){
    requireCheck(graph.get(page).lazy.includes(id)&&!home.has(id),'Deferred boundary changed')
    const additional=[...walk([id])].filter(k=>!home.has(k))
    for(const k of additional)extra.add(k)
    plan.panels.push(summary(additional))
  }
  plan.combinedExtra=summary(extra)
  // Reuse the pinned build probe twice. A Vite manifest has no rendered module IDs.
  for(const [name,ids] of [['boot',roots],['home',[...roots,page]]]){
    const chunks=Array.from(graph,([id,v])=>({
      type:'chunk',fileName:v.file,isEntry:ids.includes(id),code:v.code,modules:{},
      imports:v.imports.map(k=>graph.get(k).file)
    }))
    const check=measure(chunks)
    for(const k of ['bytes','chunks','gzip']){
      requireCheck(plan[name][k]===check.entry[k],'Probe closure mismatch')
      requireCheck(plan.all[k]===check.entry[k]+check.other[k],'Probe total mismatch')
    }
  }
  return plan
}
export function within(plan,limit){
  requireCheck(Number.isSafeInteger(limit)&&limit>0,'Positive byte limit required')
  return plan.home.gzip<=limit
}
export function artifacts(dir,measure){
  const root=realpathSync(dir)
  const manifest=JSON.parse(read(root,'.vite/manifest.json'))
  const browser=JSON.parse(read(root,'vinext-client-entry-manifest.json'))
  requireCheck(browser.appBrowserEntry===manifest[entry]?.file,'Browser entry mismatch')
  const result=analyze(manifest,p=>read(root,p),measure)
  const listed=new Set(Object.values(manifest).map(v=>v.file))
  const other=[],css=[]
  for(const p of readdirSync(root,{recursive:true})){
    if(listed.has(p)||!(/\.(js|css)$/.test(p)))continue
    const data=read(root,p)
    const bucket=p.endsWith('.js')?other:css
    bucket.push({bytes:data.length,gzip:gzipSync(data).length})
    if(p.startsWith('_next/static/chunks/')&&p.endsWith('.js'))throw Error('Unlisted chunk')
  }
  return {...result,otherJS:summarize(other),allCSS:summarize(css)}
}
export async function getProbe(path){
  const p=realpathSync(path)
  requireCheck(digest(readFileSync(p))==='f5f80163a3be777fd8dbf57e5b7a3cb1fed6545f53ba6c73de94c54dad46adcc','Probe version mismatch')
  return (await import(pathToFileURL(p))).measure
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const [, ,dir,path,limit]=process.argv
    const result=artifacts(dir,await getProbe(path))
    if(limit!==undefined)result.withinLimit=within(result,Number(limit))
    console.log(JSON.stringify(result,null,2))
    if(result.withinLimit===false)process.exitCode=1
  }catch{console.error('Input or graph check failed. Verify pinned probe, artifacts and deferred boundaries.');process.exitCode=2}
}
