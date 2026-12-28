import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sceneWindowLight,HIGASHI_LIT_PANES,sceneLocalNightSky,HIGASHI_SKY_PATH,SOYORA_LIT_PANES} from '../sites-v23/app/scene-window-light.ts'
import {gradeForHour,sceneCover} from '../sites-v23/app/scene-climate.ts'
const id='higashi-narita-entrance',src='/narita-scenes/higashi-narita-entrance-v1.webp'
test('only approved entrance art; lamps at dusk/night; sky at night; indoor/day unaffected',()=>{
 for(const phase of [1,2,3,4,5]){
  const g=gradeForHour(phase,'outdoor'),light=sceneWindowLight(id,src,g),sky=sceneLocalNightSky(id,src,g)
  assert.equal(!!light,phase>=3);assert.equal(!!sky,phase===5)
  for(const wrong of ['higashi-narita-platform','higashi-narita-concourse','narita-city-hall','soyora-narita-newtown']){
   assert.equal(sceneWindowLight(wrong,src,g),null);assert.equal(sceneLocalNightSky(wrong,src,g),null)
  }
  assert.equal(sceneWindowLight(id,'/other.webp',g),null);assert.equal(sceneLocalNightSky(id,'/other.webp',g),null)
  assert.equal(sceneWindowLight(id,src,gradeForHour(phase,'indoor')),null)
  assert.equal(sceneLocalNightSky(id,src,gradeForHour(phase,'indoor')),null)
 }
 const night=gradeForHour(5,'outdoor')
 assert.deepEqual(sceneWindowLight(id,src+'?retry=1',night),sceneWindowLight(id,src,night))
 assert.deepEqual(sceneLocalNightSky(id,src+'?retry=1',night),sceneLocalNightSky(id,src,night))
 assert.equal(sceneWindowLight(id,src,null),null);assert.equal(sceneLocalNightSky(id,src,null),null)
 assert.equal(sceneWindowLight('soyora-narita-newtown','/narita-scenes/soyora-narita-newtown-v1.webp',night).panes,SOYORA_LIT_PANES)
})
test('all twelve lamps stay inside their actual scene; no sign or ground coverage',()=>{
 assert.equal(HIGASHI_LIT_PANES.length,12)
 HIGASHI_LIT_PANES.forEach(([x,y,w,h],i)=>{
  assert.ok(x>=0&&x+w<=941&&y>=541&&y+h<=1044);assert.ok(y+h<830||y>915)
  for(const [a,b,c,d] of HIGASHI_LIT_PANES.slice(i+1))assert.ok(x+w<=a||a+c<=x||y+h<=b||b+d<=y)
 })
 assert.equal(HIGASHI_SKY_PATH,'M0 0H941V400H0Z M871 613L941 557V681H871Z M770 680L811 648V680Z')
 const sky=sceneLocalNightSky(id,src,gradeForHour(5,'outdoor'));assert.ok(sky.opacity>0&&sky.opacity<=1)
 const mat=sky.matrix.split(' ').map(Number);assert.equal(mat.length,20);assert.deepEqual(mat.slice(15),[0,0,0,1,0]);assert.ok(mat[0]<.43&&mat[6]<.51&&mat[12]<.7)
})
test('overlay in same native world, primitive transparency and no extra art URL',()=>{
 const v=readFileSync(new URL('../sites-v23/app/scene-season-art.tsx',import.meta.url),'utf8')
 assert.match(v,/const sky=renderBase\?sceneLocalNightSky\(id,source,time\):null/)
 assert.match(v,/data-local-night-sky=\{id\}[^\n]+pointerEvents="none"[^\n]+image href=\{source\}/)
 for(const w of [320,390,430])for(const y of [.53,1]){const c=sceneCover(w,572,y);assert.ok(c.width>=w&&c.height>=572)}
})
