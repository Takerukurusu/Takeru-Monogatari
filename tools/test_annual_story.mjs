import test from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {registerHooks} from "node:module"
registerHooks({resolve(spec,ctx,next){if(/^\.\.?\//.test(spec)&&!(/\.[a-z]+$/i.test(spec)))try{return next(spec+".ts",ctx)}catch{}return next(spec,ctx)}})
const {blank,fixtureBaseline}=await import("../sites-v23/app/data.ts")
const {annualMilestones,makeStory,currentStory,storyDraft,chosenShareLines,paginateLines,STORY_LIMIT}=await import("../sites-v23/app/annual-story-logic.ts")
const {CARD_WIDTH,CARD_HEIGHT,annualStoryPages,paintStoryPage}=await import("../sites-v23/app/annual-story-card.ts")
const date="2035-12-25",t=(id,date,extra={})=>({...blank,id,date,title:id,status:2,...extra})
const completed=[t("later","2035-10-04"),t("earlier","2035-01-03"),t("future","2035-12-29"),t("no-date",""),t("other-year","2034-05-05"),t("bad-day","2035-02-30"),t("archived","2035-02-03",{arch:true}),t("daily","2035-02-04",{kind:1}),t("cancelled","2035-02-05",{kind:7}),t("unfinished","2035-02-06",{status:1}),t("later","2035-10-04")]
const all=[t("memo","2035-05-06",{section:15,note:"PRIVATE-SECRET"}),t("story","2035-12-22",{section:15,code:"annual-story"}),t("photo","2035-04-01",{section:16})]
const rows=annualMilestones(completed,all,2035,date,x=>x.title,fixtureBaseline)
test("chronological true completions and memoirs, no future/repeated/undated or story recursion",()=>assert.deepEqual(rows.map(x=>x.title),["earlier","memo","later"]))
test("one year record, existing schema, no rewards or media",()=>{
 const a=makeStory(2035,date,"Fictional text","架空");assert.equal(a.id,"annual-story-2035");assert.equal(a.section,15);assert.equal(a.xp,0);assert.equal(a.next,"");assert.equal(a.date,date);assert.equal(currentStory([a],2035),a)
 const b=makeStory(2034,date,"Fictional past","");assert.equal(b.date,"2034-12-31")
})
test("save validates length, date, sensitive text, collision, no-op",()=>{
 for(const s of ["", "x".repeat(STORY_LIMIT+1),"密码：1234"])assert.equal(makeStory(2035,date,s,""),null)
 assert.equal(makeStory(2036,date,"future",""),null)
 assert.equal(makeStory(2035,"2035-02-30","invalid date",""),null)
 const a=makeStory(2035,date,"test","");assert.equal(makeStory(2035,date,"test","",a),null)
 assert.equal(makeStory(2035,date,"change","",{...a,section:0}),null)
 assert.equal(makeStory(2035,date,"change","",{...a,next:"other"}),null)
 assert.equal(makeStory(2035,date,"change","",a).id,a.id)
})
test("draft uses only dated titles and stays within storage limit",()=>{
 const draft=storyDraft(rows,2035,false);assert.match(draft,/earlier/);assert(!draft.includes("PRIVATE-SECRET"));assert(draft.length<=STORY_LIMIT)
 const long=storyDraft(Array.from({length:100},(_,i)=>({day:date,title:"x".repeat(80),key:String(i)})),2035,false);assert(long.length<=STORY_LIMIT)
})
test("social allowlist defaults to zero text; only explicitly selected titles or story",()=>{
 assert.deepEqual(chosenShareLines(rows,new Set(),false,"PRIVATE STORY"),[])
 const selected=chosenShareLines(rows,new Set([rows[1].key]),false,"PRIVATE STORY");assert.equal(selected.length,1);assert(selected[0].includes("memo"));assert(!selected.join().includes("PRIVATE"))
 assert.deepEqual(chosenShareLines(rows,new Set(),true,"one\ntwo"),["one","two"])
})
test("multi-page wrapping preserves Unicode and all text",()=>{
 const input=["abcdefghijk","猫😺猫","", "1234567890"]
 const p=paginateLines(input,s=>Array.from(s).length,4,2);assert.deepEqual(p,[["abcd","efgh"],["ijk","猫😺猫"],["","1234"],["5678","90"]])
 assert.deepEqual(paginateLines(["a"],()=>1,0,3),[])
})
test("card dimensions, actual measured page limits, no clipping",()=>{
 assert.equal(CARD_WIDTH,1080);assert.equal(CARD_HEIGHT,1350)
 const calls=[],c={measureText:s=>({width:[...s].length*36}),createLinearGradient:()=>({addColorStop(){}}),fillRect(){},strokeRect(){},fillText(s,x,y){calls.push({s,x,y})}}
 const src=["猫".repeat(1400)],pages=annualStoryPages(c,src);assert(pages.length>1);assert(pages.every(p=>p.length<=19));assert.equal(pages.flat().join(""),src[0])
 paintStoryPage(c,pages[0],2035,0,pages.length,false);assert(calls.every(v=>v.y<1350))
})
test("UI wires confirmation, privacy and explicit save false; no network export",()=>{
 const src=readFileSync(new URL("../sites-v23/app/annual-story.tsx",import.meta.url),"utf8")
 const page=readFileSync(new URL("../sites-v23/app/page.tsx",import.meta.url),"utf8")
 assert.match(src,/new Set\(\)/);assert.match(src,/useState\(false\)/);assert.match(src,/preview\?\.signature===signature/);assert.match(src,/if\(await save\(\[pending\]\)\)/);assert.match(page,/save=\{changes=>save\(changes,false\)\}/)
 assert(!/\bfetch\(|localStorage|upload\(/.test(src));assert.match(src,/download=\{fileName\(i\)\}/);assert.match(src,/navigator\.canShare/)
})
test("V37 device correction: explicit full-row button, checked feedback and live count",()=>{
 const ui=readFileSync(new URL("../sites-v23/app/annual-story.tsx",import.meta.url),"utf8")
 const css=readFileSync(new URL("../sites-v23/app/globals.css",import.meta.url),"utf8")+readFileSync(new URL("../sites-v23/app/map-wall.css",import.meta.url),"utf8")
 assert(!ui.includes('type="checkbox"'),"native appearance:none conflict must not recur")
 assert.match(ui,/type="button" className="annualStoryChoice" aria-pressed=\{selected\.has\(r\.key\)\}/)
 assert.match(ui,/aria-pressed=\{includeStory\}/)
 assert.match(ui,/selected\.has\(r\.key\)\?"✓":""/)
 assert.match(ui,/includeStory\?"✓":""/)
 assert.match(ui,/role="status" aria-live="polite".*selectedCount/)
 assert.match(ui,/onClick=\{clearChoices\}/)
 assert.match(css,/\.annualStory \.annualStoryChoice\{[^}]*width:100%;min-height:48px/)
 assert.match(css,/\.annualStoryChoice\[aria-pressed="true"\] \.annualStoryMark\{background:#e6bd62/)
})
