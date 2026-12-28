import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {withCompanionProfilePresentation} from '../sites-v23/app/companion-profile-overlay.ts'
import {COMPANIONS} from '../sites-v23/app/companion-logic.ts'
const root=new URL('../sites-v23/',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8')
test('owner-only profile presentation overlay has no mutation or public fallback',()=>{
 const profiles=COMPANIONS.map(id=>({id,name:['示例','サンプル'],identity:['示例身份','例'],intro:['说明','説明'],traits:['性格','特徴'],milestones:[['计划','予定']]}))
 const task=[{id:'fixture'}],other={initialDisplayDate:'2035-01-01'},payload={date:'2035-01-01',xp:50,tasks:task,profilePresentation:other}
 const patched=withCompanionProfilePresentation(payload,profiles)
 assert.equal(patched.tasks,task);assert.equal(patched.xp,50);assert.equal(patched.date,payload.date);assert.equal(patched.profilePresentation.initialDisplayDate,other.initialDisplayDate)
 assert.equal(patched.profilePresentation.companionProfiles.length,3);assert.equal(payload.profilePresentation.companionProfiles,undefined)
 assert.equal(withCompanionProfilePresentation(payload,[]),payload);const publicPayload={date:'2035-01-01',xp:1,tasks:[]};assert.equal(withCompanionProfilePresentation(publicPayload,profiles),publicPayload)
})
test('three approved portraits, memorial art, and electronic-only speaker routing',()=>{
 const gallery=read('app/companion-gallery.tsx'),advisor=read('app/motuan-advisor.tsx'),evening=read('app/evening-summary-panel.tsx')
 for(const id of COMPANIONS)assert.ok(statSync(new URL('public/companion-portraits/'+id+'-relation-portrait-v1.webp',root)).size>50000)
 assert.match(gallery,/data-memorial-detail/);assert.match(gallery,/home\/memorial-corner.webp/);assert.match(advisor,/companion==="motuan"\?companionName/);assert.match(evening,/find\(p=>p.id==="motuan"\)/)
 for(const src of [gallery,read('app/companion-profile-overlay.ts')])assert.doesNotMatch(src,/fetch\(|localStorage|sessionStorage|2026-12-29|\/api\b/)
})
test('hub offers seven approved landmark groups and an existing module menu',()=>{
 const hub=read('app/narita-hub.tsx'),page=read('app/page.tsx')
 for(const id of ['soyora','temple','park','airport','rail','kozunomori','city-hall'])assert.match(hub,new RegExp('id:"'+id+'"'))
 assert.match(hub,/sceneChoice\(id\)/);assert.match(hub,/data-hub-cat/);assert.match(hub,/menu.slice\(1\)/);assert.match(page,/!sceneOverride&&!entry.publicFixture\)return <NaritaHub/);assert.doesNotMatch(hub,/fetch\(|localStorage|sessionStorage|\/api\b/)
 for(const a of ['panorama-v2','dawn-v1','dusk-v1','night-v1'])assert.ok(statSync(new URL('public/assets/narita-hub-'+a+'.webp',root)).size>100000)
})
