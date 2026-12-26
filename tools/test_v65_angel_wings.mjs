import assert from "node:assert/strict"
import test from "node:test"
import {readFileSync,existsSync} from "node:fs"
import {catFrame,CAT_ATLAS} from "../sites-v23/app/cat-atlas.ts"
const read=n=>readFileSync(new URL("../sites-v23/app/"+n,import.meta.url),"utf8")
test("cat atlases have bounded cells; all real poses and reduced motion deterministic",()=>{
 for(const id of ["rourou","ruanruan"]){
  assert.ok(existsSync(new URL("../sites-v23/public"+CAT_ATLAS[id].split("?")[0],import.meta.url)))
  for(const action of ["idle","walk","ride","interact","rest","review"]){
   for(let tick=-12;tick<20;tick++){
    const f=catFrame(id,action,tick,true)
    assert.equal(f.rows,id==="rourou"?3:2);assert.ok(f.frame>=0&&f.frame<4*f.rows)
    assert.equal(f.col,f.frame%4);assert.equal(f.row,Math.floor(f.frame/4))
    assert.deepEqual(catFrame(id,action,tick,false),catFrame(id,action,0,false))
   }
  }
 }
 assert.deepEqual([0,1,2,3].map(t=>catFrame("ruanruan","idle",t,true).frame),[0,1,2,1])
 assert.deepEqual([0,1,2,3].map(t=>catFrame("ruanruan","walk",t,true).frame),[4,5,6,5])
 assert.deepEqual([0,1,2,3].map(t=>catFrame("rourou","walk",t,true).frame),[4,9,5,9]);assert.equal(catFrame("rourou","ride",0,true).frame,10)
 assert.equal(catFrame("rourou","rest",100,true).frame,7)
})
test("complete single-cell sprite, no torn wing layer; stops ticks when hidden",()=>{
 const a=read("angel-visual.tsx"),c=read("cat-visual.tsx"),css=read("globals.css")
 assert.match(a,/<CatVisual id="ruanruan"/)
 assert.match(c,/role="img" aria-label=\{alt\}/)
 assert.equal((c.match(/<img /g)||[]).length,1)
 assert.match(c,/if\(!document.hidden\)Clock/)
 assert.match(c,/prefers-reduced-motion/)
 assert.doesNotMatch(css,/angelWingMotion|angelLeftWing|angelRightWing/)
 assert.match(css,/\.catCell\{[^}]*overflow:hidden/)
 assert.match(css,/\.catCell img\{[^}]*width:400%;height:200%/);assert.match(c,/height:frame.rows\*100\+"%"/)
 assert.match(css,/data-companion="ruanruan"\] \.companionAvatar\{[^}]*width:min\(100%,15cqw\)/)
 assert.match(css,/data-companion="rourou"\] \.companionAvatar\{[^}]*width:min\(100%,14cqw\)/)
 assert.match(css,/\.actors button\{[^}]*min-width:44px;min-height:44px/)
})
