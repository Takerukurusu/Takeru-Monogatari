// Only run inside an unbound disposable repository copy. Check-only by default.
import { createHash } from "node:crypto"
import { lstatSync, readFileSync, realpathSync, writeFileSync } from "node:fs"
import { resolve, sep } from "node:path"
const root=realpathSync(".")
const allowed=new Set(["data.ts","store.ts","page.tsx","life.tsx","modules.tsx","weekly-review.tsx","garage-outlook.tsx","finance-outlook.tsx","vault.tsx"].map(x=>"sites-v23/app/"+x).concat(["tools/test_panel_wire.mjs","tools/test_v62_weekly_review.mjs","tools/test_v62_finance_outlook.mjs","tools/test_v62_garage_outlook.mjs"]))
const checks=[
  ["packages/v63-practical/wiring.json","15b1196ab7aebf6d11d7b87b1b3eabbf20fdb394"],
  ["sites-v23/app/practical-logic.ts","8fc52f580283b2f118856ea1ba45913d2eb8e41b"],
  ["sites-v23/app/prerequisite-picker.ts","4866ffc96752dd7967607840f99677dc40dfed49"],
]
const mode=process.argv[2]??"--check"
if(!["--check","--apply","--reverse"].includes(mode)||process.argv.length>3)throw Error("Use --check, --apply or --reverse")
const hash=b=>createHash("sha1").update(`blob ${b.length}\0`).update(b).digest("hex")
function safeFile(file){
  const path=resolve(root,file), real=realpathSync(path)
  if(real!==path||!real.startsWith(root+sep)||!lstatSync(path).isFile())throw Error("Unsafe path")
  return {path,bytes:readFileSync(path)}
}
for(const [file,expected] of checks)if(hash(safeFile(file).bytes)!==expected)throw Error("Candidate hash mismatch")
const manifest=JSON.parse(safeFile(checks[0][0]).bytes.toString("utf8"))
if(!Array.isArray(manifest)||manifest.length!==allowed.size||new Set(manifest.map(x=>x.path)).size!==allowed.size)throw Error("Invalid manifest")
const reverse=mode==="--reverse", prepared=[]
// All files must verify before any write. No fuzzy matching or partial apply.
for(const f of manifest){
  if(!allowed.has(f.path))throw Error("Unexpected path")
  const {path,bytes}=safeFile(f.path), base=reverse?f.after:f.before, expected=reverse?f.before:f.after
  if(hash(bytes)!==base)throw Error("Source drift / repeat apply: "+f.path)
  let text=bytes.toString("utf8")
  for(const [a,b] of reverse?[...f.replacements].reverse().map(([x,y])=>[y,x]):f.replacements){
    if(!a||text.split(a).length!==2)throw Error("Nonunique wiring anchor: "+f.path)
    text=text.replace(a,()=>b)
  }
  const output=Buffer.from(text)
  if(hash(output)!==expected)throw Error("Output hash mismatch: "+f.path)
  prepared.push({path,bytes,output})
}
if(mode==="--check")console.log("Exact 13-file preflight PASS; no source edits.")
else{
  const written=[]
  try{
    for(const f of prepared){written.push(f);writeFileSync(f.path,f.output);if(hash(readFileSync(f.path))!==hash(f.output))throw Error("Verification failed")}
  }catch(e){for(const f of written)writeFileSync(f.path,f.bytes);throw e}
  console.log(reverse?"Exact 13-file rollback PASS.":"Exact 13-file integration PASS.")
}
