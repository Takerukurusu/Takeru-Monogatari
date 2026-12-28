import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sceneWindowLight,SOYORA_LIT_PANES} from '../sites-v23/app/scene-window-light.ts'
import {gradeForHour,ART_WIDTH,ART_HEIGHT,sceneCover} from '../sites-v23/app/scene-climate.ts'
const id='soyora-narita-newtown',src='/narita-scenes/soyora-narita-newtown-v1.webp'
test('only actual original shop art at dusk or night has bounded selective light',()=>{
 for(const p of [1,2])assert.equal(sceneWindowLight(id,src,gradeForHour(p,'outdoor')),null)
 for(const p of [3,4,5]){const l=sceneWindowLight(id,src,gradeForHour(p,'outdoor'));assert.ok(l);assert.ok(l.opacity>0&&l.opacity<=.55);assert.equal(l.matrix.split(' ').length,20);assert.deepEqual(l.matrix.split(' ').slice(15).map(Number),[0,0,0,1,0])}
 assert.equal(sceneWindowLight(id,src,null),null)
 assert.deepEqual(sceneWindowLight(id,src+'?retry=2',gradeForHour(5,'outdoor')),sceneWindowLight(id,src,gradeForHour(5,'outdoor')))
})
test('no mismatched original, other destinations or interior are relit',()=>{
 for(const p of [1,2,3,4,5]){const g=gradeForHour(p,'outdoor');for(const i of ['airport','station','higashi-narita-platform','narita-city-hall','naritasan-park'])assert.equal(sceneWindowLight(i,src,g),null);assert.equal(sceneWindowLight(id,'/other.webp',g),null)}
 for(const p of [1,2,3,4,5])assert.equal(sceneWindowLight(id,src,gradeForHour(p,'indoor')),null)
})
test('all 24 glass areas are non-overlapping and contained in scene art, away from signage and walkable foreground',()=>{
 assert.equal(SOYORA_LIT_PANES.length,24)
 for(let i=0;i<SOYORA_LIT_PANES.length;i++){const [x,y,w,h]=SOYORA_LIT_PANES[i];assert.ok(x>=0&&y>=0&&x+w<=ART_WIDTH&&y+h<=ART_HEIGHT);assert.ok(y>=939&&y+h<=1087);assert.ok(y+h<=982||y>=1071);for(const [a,b,c,d] of SOYORA_LIT_PANES.slice(i+1))assert.ok(x+w<=a||a+c<=x||y+h<=b||b+d<=y)}
 for(const width of [320,390,430])for(const vertical of [.53,1]){const p=sceneCover(width,572,vertical);assert.ok(p.width>=width&&p.height>=572)}
})
test('overlay shares native world plane, keeps interaction transparent, reuses source no new bitmap or clock',()=>{
 const v=readFileSync(new URL('../sites-v23/app/scene-season-art.tsx',import.meta.url),'utf8')
 assert.match(v,/const windows=renderBase\?sceneWindowLight\(id,source,time\):null/)
 assert.match(v,/clipPathUnits="userSpaceOnUse"/)
 assert.match(v,/data-existing-window-light=\{id\}[^\n]+pointerEvents="none"[^\n]+image href=\{source\}/)
 assert.match(v,/mask&&<g mask/)
})
