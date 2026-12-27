import {readFileSync} from "node:fs"
import test from "node:test"
import assert from "node:assert/strict"

const app=name=>readFileSync(new URL("../sites-v23/app/"+name+".tsx",import.meta.url),"utf8")
const source=app("object-icons"),garage=app("garage")
const palette=JSON.parse(source.match(/palette = (\{.*\})/)[1])
const names=["Helmet","Key","Oil","Paw","Guitar","Headphones","Plane","House","Train","Instant"]
test("standalone exports, decorative semantics and no asset requests",()=>{
  assert.deepEqual([...source.matchAll(/export function (\w+)Icon\(/g)].map(m=>m[1]),names)
  assert.match(source,/aria-hidden="true" focusable="false" viewBox="0 0 16 16" shapeRendering="crispEdges"/)
  assert.doesNotMatch(source,/https?:|<image|onClick|<script|<style|<foreignObject|\bfetch\(/)
})
test("garage keeps both photo actions and the oil interval label",()=>{
  assert.match(garage,/import \{InstantIcon,OilIcon\} from "\.\/object-icons"/)
  assert.ok(garage.includes('<InstantIcon/>{l("实车","実車")}'))
  assert.ok(garage.includes('onClick={()=>F(!photo)}><InstantIcon/>'))
  assert.ok(garage.includes('<OilIcon/>{l("机油及机滤","オイル・フィルター")}'))
})
for(const name of names)test(name+" uses non-overlapping pixel runs inside the 16px grid",()=>{
  const body=source.split("export function "+name+"Icon(){")[1].split("  }}/>")[0]
  const pixels=new Set()
  for(const [,color,path] of body.matchAll(/(\w): "([^"]+)"/g)){
    assert.match(palette[color],/^#[a-f\d]{6}$/i)
    const runs=[...path.matchAll(/M(\d+) (\d+)h(\d+)v(\d+)h-(\d+)z/g)]
    assert.equal(runs.map(r=>r[0]).join(""),path)
    for(const r of runs){
      const [x,y,w,h,back]=r.slice(1).map(Number)
      assert.ok(w>0 && h>0 && x+w<=16 && y+h<=16 && w===back)
      for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++){
        const id=i+16*j
        assert.ok(!pixels.has(id))
        pixels.add(id)
      }
    }
  }
  assert.ok(pixels.size>0)
})

test("room actions keep the original labels and only show the paw at home",()=>{
  const room=app("home-room")
  assert.ok(room.includes('<HouseIcon/>{ja?"自室":"回到房间"}'))
  assert.ok(room.includes('disabled={!visitorHome} onClick={()=>petCat("visitor")}'))
  assert.match(room,/visitorHome&&<span[^>]+><PawIcon\/><\/span>/)
  assert.ok(room.includes('<HeadphonesIcon/>{l("音乐角","音楽コーナー")}'))
})
test("only airport and station replace the location marker, using the label's slot",()=>{
  const page=app("page")
  assert.ok(page.includes("const locationSlot=timeSlot(sceneTheme,hour)"))
  const scene=app("scene-presentation")
  assert.ok(scene.includes("legacy===2?PlaneIcon:legacy===3?TrainIcon:MapPin"))
  assert.match(page,/<LocationLine id=\{newId\} legacy=\{locationSlot\}/)
  assert.match(scene,/titleForChoice\(id\?\?null,legacy\)/)
  assert.ok(page.includes('<MapPin/>{l("成田地图","成田マップ")}'))
})
