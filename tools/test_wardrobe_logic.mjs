import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {SEASONAL_OUTFIT,WARDROBE_PRESET_IDS,isWardrobeChoice,normalizeWardrobeChoice} from "../sites-v23/app/wardrobe-logic.ts"
test("existing preset IDs remain, seasonal auto is 8",()=>{
 assert.deepEqual([...WARDROBE_PRESET_IDS],[0,1,2,3,4,5,6,7,9])
 assert.equal(SEASONAL_OUTFIT,8)
 for(let i=0;i<=9;i++){assert.equal(isWardrobeChoice(i),true);assert.equal(normalizeWardrobeChoice(i),i)}
})
test("corrupted saved choice falls back to seasonal, never blank",()=>{
 for(const v of [-1,10,1.5,NaN,Infinity,"7",null,undefined,{}])assert.equal(normalizeWardrobeChoice(v),8)
})
test("wardrobe UI uses normalized choice and exposes seasonal pressed state",()=>{
 const world=readFileSync(new URL("../sites-v23/app/World.tsx",import.meta.url),"utf8")
 assert.match(world,/normalizeWardrobeChoice\(choice\)/)
 assert.match(world,/aria-pressed=\{selected===SEASONAL_OUTFIT\}/)
 assert.doesNotMatch(world,/\.split\(" "\)\[choice\]/)
})
