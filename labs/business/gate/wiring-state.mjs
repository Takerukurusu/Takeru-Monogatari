// Read-only state classifier for exact wiring manifests. It never edits source files.
import {createHash} from "node:crypto"
import {lstatSync,readFileSync,realpathSync} from "node:fs"
import {resolve,sep} from "node:path"
const gitHash=b=>createHash("sha1").update(`blob ${b.length}\0`).update(b).digest("hex")
function regular(root,file){
 const path=resolve(root,file),real=realpathSync(path)
 if(real!==path||!real.startsWith(root+sep)||!lstatSync(path).isFile())throw Error("Unsafe input path")
 return readFileSync(path)
}
export function inspect(rootInput,manifestFile="packages/v63-practical/wiring.json"){
 const root=realpathSync(rootInput),raw=regular(root,manifestFile)
 const manifest=JSON.parse(raw.toString("utf8"))
 if(!Array.isArray(manifest)||!manifest.length||new Set(manifest.map(x=>x.path)).size!==manifest.length)throw Error("Invalid manifest")
 const files=manifest.map(item=>{
  if(typeof item.path!=="string"||typeof item.before!=="string"||typeof item.after!=="string"||!Array.isArray(item.replacements))throw Error("Invalid entry")
  const hash=gitHash(regular(root,item.path))
  return {path:item.path,state:hash===item.before?"preflight":hash===item.after?"applied":"drift"}
 })
 const counts=Object.fromEntries(["preflight","applied","drift"].map(state=>[state,files.filter(x=>x.state===state).length]))
 const uniform=counts.drift===0&&(counts.preflight===files.length||counts.applied===files.length)
 return {manifest:gitHash(raw),total:files.length,counts,uniform,files}
}
if(import.meta.url===new URL("file:"+process.argv[1]).href){
 try{
  const result=inspect(process.argv[2]??".",process.argv[3])
  console.log(JSON.stringify(result))
  if(!result.uniform)process.exitCode=1
 }catch{console.error("Cannot classify pinned wiring inputs.");process.exitCode=2}
}

