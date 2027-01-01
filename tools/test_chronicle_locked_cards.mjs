import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const src=readFileSync('sites-v23/app/Chronicle.tsx','utf8')
// #257 gallery: names of locked chronicle cards stay hidden in grid and detail;
// unlocked or manually associated cards keep their real name. Static guard only;
// rendered behaviour is verified by the browser gate / physical device.
test('locked chronicle card names are masked in grid and detail',()=>{
 assert.match(src,/const cardName=\(i:number\)=>unlocked\[i\]\|\|associated\[i\]\?cards\[i\]:l\("尚未解锁","未解放"\)/)
 assert.match(src,/<small>\{cardName\(i\)\}<\/small>/)
 assert.match(src,/<h3>\{cardName\(big\)\}<\/h3>/)
 assert.doesNotMatch(src,/<small>\{x\}<\/small>/)
 assert.doesNotMatch(src,/<h3>\{cards\[big\]\}<\/h3>/)
})
test('card art (alt/aria name) only renders for unlocked or associated cards',()=>{
 assert.match(src,/unlocked\[i\]\|\|associated\[i\]\?art\(i\):<span className="lockedArt">/)
 assert.match(src,/unlocked\[big\]\|\|associated\[big\]\?<>\{art\(big\)\}/)
})
