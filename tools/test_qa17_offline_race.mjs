import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
// QA17: offline copy removal / stale write races (synthetic model + source guards)
const vault=readFileSync(new URL("../sites-v23/app/vault.tsx",import.meta.url),"utf8")
const reader=readFileSync(new URL("../sites-v23/public/reader.js",import.meta.url),"utf8")
test("vault invalidates pending writes on removal and rejects stale rev",()=>{
 assert.match(vault,/gen\.current\+\+;localStorage\.removeItem\(key\)/)
 assert.match(vault,/addEventListener\("storage"/)
 assert.match(vault,/chain\.current\.then/)
 assert.match(vault,/未写回旧快照/)
})
test("reader clears on removal event and cancels pending unlock",()=>{
 assert.match(reader,/addEventListener\("storage"/)
 assert.match(reader,/localStorage\.getItem\(key\)!==snapshot/)
 assert.match(reader,/function cleared\(\)/)
})
test("model: removal during save does not recreate, older rev does not overwrite",()=>{
 let gen=0,stored={rev:2}
 const save=(g,rev,before)=>{if(g!==gen||(before&&!stored)||(stored&&stored.rev>rev))return false;stored={rev};return true}
 const before=stored,g=gen; gen++; stored=null
 assert.equal(save(g,3,before),false); assert.equal(stored,null)
 stored={rev:4}; assert.equal(save(gen,3,stored),false); assert.equal(stored.rev,4)
 assert.equal(save(gen,5,stored),true); assert.equal(stored.rev,5)
})
