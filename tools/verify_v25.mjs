// Read-only check. Run only on a clean, isolated copy of the original V25 Git project.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {lstatSync,readFileSync,realpathSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const expected={
 'app/page.tsx':['874359d4eaf4afefe9cbb3d4fed9021f3885688d','16f407799f1a2c47f9d78b96a1a24e3e62e43c2c'],
 'app/collection.tsx':['ee0914bb1f3f28426ad49b36c6457f0a43a09b16','603e77bdba7600f078524401f1f9f8ca9f88b6ad'],
 'app/globals.css':['4c1351055aa3ff98a2f1ebc42627320d09140ce0','c877880feec951f0e374c95b9973484bdf9a5744'],
 'app/history-before.ts':[null,'d45b6105cdd1cd5d60c296ede17fbad5f0456c6d'],
 'app/history-page.ts':[null,'e7323e92044ad0901c751db92df6285df64bf8c6'],
 'public/mou-sw.js':['6416930cd0a34c595879d909fbee500d72317f73','d1390d2efb5404d7ebe88b837936c266151bb5ca']
}
export function verifyFiles(dir,phase){
 assert.ok(['before','after'].includes(phase))
 const root=realpathSync(dir)
 function bytes(file){
  const target=join(root,file)
  assert.equal(realpathSync(target),target,'unexpected symlink')
  return readFileSync(target)
 }
 for(const [file,pair] of Object.entries(expected)){
  const wanted=pair[Number(phase==='after')]
  if(!wanted){assert.ok(!lstatSync(join(root,file),{throwIfNoEntry:false}),file+' already exists');continue}
  const b=bytes(file)
  const id=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
  assert.equal(id,wanted,file+' differs; review instead of overwriting')
 }
 const lock=JSON.parse(bytes('package-lock.json').toString())
 assert.equal(lock.packages['node_modules/lucide-react'].version,'1.31.0')
}
export function checkDiff(names,phase){
 const allowed=phase==='before'?[]:Object.keys(expected).sort()
 if(names.length!==allowed.length||names.sort().some((v,i)=>v!==allowed[i]))throw Error('unexpected changed paths')
}
if(import.meta.main){
 const [phase,dir]=process.argv.slice(2)
 assert.ok(dir&&['before','after'].includes(phase),'usage: node tools/verify_v25.mjs before|after COPY')
 const git=(...args)=>execFileSync('git',['--no-optional-locks','-C',dir,...args],{encoding:'utf8'})
 assert.equal(git('rev-parse','--show-prefix').trim(),'')
 assert.equal(git('rev-parse','HEAD').trim(),'95f7b6289dc4efbd98d8f292da841108fb6630eb','expected original V25 HEAD')
 const paths=git('status','--porcelain=v1','-z','--untracked-files=all').split('\0').filter(Boolean)
 checkDiff(paths.map(entry=>entry.slice(3)),phase)
 verifyFiles(dir,phase)
 console.log('V25 '+phase+' scope and lucide-react lock PASS')
}
