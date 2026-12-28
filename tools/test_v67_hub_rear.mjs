import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const app='sites-v23/app/'
const hub=readFileSync(app+'narita-hub.tsx','utf8'),css=readFileSync(app+'narita-hub.css','utf8'),catalog=JSON.parse(readFileSync(app+'walker-art-catalog.json','utf8'))
const rear=catalog.heroes['9'].rear.idle
// Static cross-reference guard; real full-page browser verifies CSS rendering.
test('hub and walker use the same approved female rear idle atlas and exact first cell crop',()=>{
 const src=hub.match(/heroSrc=heroSuit===9\?"([^"]+)"/)?.[1]
 assert.equal(src,rear.src)
 assert.deepEqual(rear.idle,[0])
 const cropped=css.match(/\.hubRearHero\.hubFemaleRear\s*\{([^}]+)\}/)?.[1]??''
 assert.match(cropped,new RegExp(`background-size:${rear.cols*100}% 100%`))
 assert.match(cropped,/animation:none/)
 assert.match(css,/\.hubRearHero\{[^}]*background-position:0 0/)
})
