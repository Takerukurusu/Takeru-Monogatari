import {test} from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {execFileSync} from "node:child_process"
import {fileURLToPath} from "node:url"
import {anchors} from "../sites-v23/scripts/map/compile.mjs"
import {sceneMapArt} from "../sites-v23/app/scene-map-art.ts"
import {suggest} from "../sites-v23/app/title-suggestions.ts"

test("Tiled source and reviewed runtime background are synchronized",()=>{
 const path=name=>new URL("../sites-v23/scripts/map/"+name,import.meta.url)
 execFileSync(process.execPath,[fileURLToPath(path("compile.mjs"))])
 const map=JSON.parse(readFileSync(path("narita.tmj"),"utf8"))
 assert.deepEqual(anchors(map),sceneMapArt.anchors)
 for(const mutate of [l=>l.objects.pop(),l=>l.objects[0].x=-1,l=>l.objects[0].name="extra",
   l=>l.objects[0].name=l.objects[1].name,l=>l.offsetx=10,l=>l.objects[0].visible=false]){
  const bad=structuredClone(map)
  mutate(bad.layers[0])
  assert.throws(()=>anchors(bad))
 }
})
test("title suggestions omit archived, financial, linked and internal data",()=>{
 const row={id:"public",title:"Narita Airport",jTitle:"ナリタ空港",section:0,note:"private"}
 const records=[row,...[8,10,14].map(section=>({...row,section,id:String(section)})),
  {...row,id:"linked-x"},{...row,id:"archived",arch:true}]
 for(const q of ["Narita Airpot","なりた","ﾅﾘﾀ"])assert.deepEqual(suggest(records,q).map(h=>h.task.id),["public"])
 assert.deepEqual(suggest(records,"private"),[])
 assert.equal(suggest(Array(12).fill(row),"narita").length,5)
})
