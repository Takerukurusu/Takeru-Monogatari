import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"

const app=name=>readFileSync(new URL("../sites-v23/app/"+name+".tsx",import.meta.url),"utf8")
const source=app("life-icon"),page=app("page")
const palette=JSON.parse(source.match(/palette = (\{.*\})/)[1])
const names=JSON.parse(source.match(/lifeIcons = (\[.*\])/)[1])
test("existing destinations use the intended artwork and keep the Emblem fallback",()=>{
  const links=Object.fromEntries([...source.matchAll(/(\d+):"(\w+)"/g)].map(([,id,name])=>[id,name]))
  assert.deepEqual(links,{4:"milestone",8:"watch",9:"vinyl",10:"people",11:"map",12:"calendar",13:"save"})
  assert.deepEqual([...Object.values(links),"profile"].sort(),[...names].sort())
  assert.ok(page.includes('onClick={()=>go(i)}>{icon?<LifeIcon name={icon}/>:<Emblem i={i}/>}'))
  assert.ok(page.includes('<LifeIcon name="profile"/>{l("人生履历","これまでの歩み")}'))
  assert.ok(page.includes('[14,8,9,10,11,12,13].map(button)'))
})
test("decorative sprites use existing sizing and no external resources",()=>{
  assert.match(source,/aria-hidden="true" focusable="false" className="stamp"/)
  assert.match(source,/viewBox="0 0 16 16" shapeRendering="crispEdges"/)
  assert.doesNotMatch(source,/https?:|<image|onClick|<script|<style|<foreignObject|\bfetch\(/)
})
for(const name of names)test(name+" uses non-overlapping pixel runs inside the 16px grid",()=>{
  const body=source.split("  "+name+": {")[1].split("  },")[0]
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
