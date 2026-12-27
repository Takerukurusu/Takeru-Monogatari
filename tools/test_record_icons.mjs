import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"

const source=name=>readFileSync(new URL("../sites-v23/app/"+name+".tsx",import.meta.url),"utf8")
const icon=source("record-icon"), page=source("page"), panel=source("quick-entry-panel")
const order=JSON.parse(icon.match(/quickRecordIcons = (\[.*\])/)[1])
const palette=JSON.parse(icon.match(/palette = (\{.*\})/)[1])
test("the six shortcuts keep their labels and original create indices",()=>{
  assert.deepEqual(order,["quest","expense","fuel","mileage","memoir","photo"])
  assert.match(page,/<QuickEntryPanel[^\n]*create=\{create\}/)
  assert.ok(panel.includes('l("任务 支出 加油 里程 回忆 照片","任務 支出 給油 距離 思い出 写真")'))
  assert.ok(panel.includes('onClick={()=>create(i)}><RecordIcon name={quickRecordIcons[i]}/>{x}</button>'))
})
test("icons are decorative, local and reuse stamp sizing",()=>{
  assert.match(icon,/aria-hidden="true" focusable="false" className="stamp"/)
  assert.match(icon,/viewBox="0 0 16 16" shapeRendering="crispEdges"/)
  assert.doesNotMatch(icon,/https?:|<image|onClick|<script|<style|<foreignObject|\bfetch\(/)
})
for(const name of order)test(name+" uses non-overlapping pixel runs inside the 16px grid",()=>{
  const body=icon.split("  "+name+": {")[1].split("  },")[0]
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
