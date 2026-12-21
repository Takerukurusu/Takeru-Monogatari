// Offline V8 compile-only proxy. Never evaluate app code or retain source on disk.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm")
const {spawnSync}=require("node:child_process")
const assert=require("node:assert/strict")
if(process.argv[2]==="child"){
 const source=JSON.parse(fs.readFileSync(0,"utf8"))
 const compile=(p,code)=>new vm.SourceTextModule(code,{identifier:p})
 const warm=compile("fixture","export const n=1")
 assert.equal(warm.status,"unlinked")
 const mods=[]
 global.gc()
 const before=process.memoryUsage().heapUsed
 for(const [p,code] of Object.entries(source))mods.push(compile(p,code))
 global.gc()
 const delta=process.memoryUsage().heapUsed-before
 assert.ok(mods.every(m=>m.status==="unlinked"))
 process.stdout.write(String(delta))
 process.exit(0)
}
const {babelTransform}=require(path.join(path.dirname(require.resolve("playwright")),"lib/transform/babelBundle.js"))
const [baseline,candidate,inventory]=process.argv.slice(2)
const inv=JSON.parse(fs.readFileSync(inventory,"utf8"))
function prepare(root,inventory){
 const sources={}
 function load(id){
   if(Object.hasOwn(sources,id))return
   const file=path.join(root,id)
   const code=fs.readFileSync(file,"utf8")
   const js=id.endsWith(".mjs")?code:babelTransform(code,file,true,[],[]).code.split("//# sourceMappingURL")[0]
   sources[id]=js
   const mod=new vm.SourceTextModule(js,{identifier:id})
   for(const spec of mod.dependencySpecifiers) {
     if(!spec.startsWith(".")||spec.endsWith(".css"))continue
     const base=path.posix.join(path.posix.dirname(id),spec)
     const dep=["",".ts",".tsx",".mjs"].map(ext=>base+ext).find(p=>fs.existsSync(path.join(root,p)))
     assert.ok(dep,spec)
     load(dep)
   }
 }
 load("app/page.tsx")
 load("app/layout.tsx")
 assert.deepEqual(Object.keys(sources).sort(),inventory.initial.filter(p=>!p.endsWith(".css")).sort())
 return JSON.stringify(sources)
}
const inputs=[prepare(baseline,inv.baseline),prepare(candidate,inv.candidate)]
const samples=[[],[]]
for(let i=0;i<9;i++){
 for(const k of i%2?[1,0]:[0,1]){
  const r=spawnSync(process.execPath,["--no-warnings","--expose-gc","--experimental-vm-modules",__filename,"child"],
   {input:inputs[k],encoding:"utf8"})
  assert.equal(r.status,0,r.stderr)
  samples[k].push(Number(r.stdout))
 }
}
for(const s of samples){
 s.sort((a,b)=>a-b)
 console.log("V8 unlinked module heap bytes (9 fresh processes), min/median/max:",s[0],s[4],s[8])
}
