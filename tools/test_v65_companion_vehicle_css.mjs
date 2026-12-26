import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
const css=readFileSync(new URL("../sites-v23/app/globals.css",import.meta.url),"utf8")
test("vehicle rules cannot apply to the angel avatar nested spans or inner digital layers",()=>{
 assert.doesNotMatch(css,/\.scooter\s+span\b/)
 assert.doesNotMatch(css,/\.shopScene(?:\.port|\.ignition|:not\(\.ignition\))?\s+(span|i|em)\b/)
 for(const selector of [".scooter>span",".streetStage .scooter>span",".reverseBay .scooter>span",".streetStage.boardReady:is(.trip2,.trip3) .scooter>span",".shopScene>span",".shopScene>i",".shopScene>em",".shopScene.port>span",".shopScene.ignition>span",".shopScene:not(.ignition)>span"])assert.ok(css.includes(selector),selector)
})
test("outer bike hidden during original montage and visible with independent passenger fallback",()=>{
 assert.match(css,/\.streetStage\.boardReady:is\(\.trip2,\.trip3\) \.scooter>span\{opacity:0\}/);assert.doesNotMatch(css,/\.streetStage:is\(\.trip2,\.trip3\) \.actors\{visibility:hidden\}/);assert.doesNotMatch(css,/\.streetStage:is\(\.trip2,\.trip3\) \.scooter>span\{opacity:0\}/)
 assert.match(css,/\.streetStage\.alternateCompanion:is\(\.trip2,\.trip3\) \.scooter>span\{opacity:1\}/)
 assert.match(css,/\.shopScene \.garageCompanion\{background:none/)
 assert.match(css,/\.garageCompanion \.companionAvatar\{width:100%!important/)
})
