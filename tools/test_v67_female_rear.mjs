import {test} from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {createHash} from "node:crypto"
import {strideFrame,WALK_CYCLE_MS} from "../sites-v23/app/walk-portals.ts"
const c=JSON.parse(readFileSync("sites-v23/app/walker-art-catalog.json","utf8"))
const rear=c.heroes["9"].rear
test("owner-approved V3 rear atlas is used by both idle and move with shared immutable anchor",()=>{
 assert.deepEqual(rear.idle,rear.move)
 assert.equal(rear.idle.src,"/walker-art/outfit9-rear-unified-v3.webp")
 assert.deepEqual(rear.idle.cell,[320,512])
 assert.equal(rear.idle.cols,5)
 assert.deepEqual(rear.idle.anchor,[0.5,0.97265625])
 assert.equal(rear.idle.height,470)
 assert.deepEqual(rear.idle.idle,[0])
 assert.deepEqual(rear.idle.walk,[1,2,3,4])
 const b=readFileSync("sites-v23/public"+rear.idle.src)
 assert.equal(createHash("sha256").update(b).digest("hex"),"fc9bc228f12274be148e7e7e2fde24d9af64a839badea3e854b662b6f70aa69d")
})
test("V3 rear stride cycles through distinct passing frames, not old wider idle",()=>{
 assert.equal(WALK_CYCLE_MS,520)
 assert.deepEqual([0,129,130,259,260,389,390,519,520,-1].map(t=>strideFrame(rear.move.walk,rear.move.idle,t)),[1,1,2,2,3,3,4,4,1,4])
})
test("other approved front and rich side cycle remain intact",()=>{
 assert.equal(c.heroes["9"].front.move.src,"/walker-art/hero-outfit9-front-passing-v3-integrated.webp")
 assert.deepEqual(c.heroes["9"].front.move.walk,[1,2,3,4])
 assert.equal(c.heroes["9"].side.move.src,"/walker-art/original-walk-facefix.webp")
 assert.deepEqual(c.heroes["9"].side.move.walk,[0,1,2,3,4,5])
 assert.equal(c.heroes["2"].side.move.cols,5)
})
