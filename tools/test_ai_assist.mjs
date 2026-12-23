import assert from "node:assert";import fs from "node:fs";
// Fictional data only. Logic is rule/template, zero cost, no external API.
const logic=fs.readFileSync(new URL("../sites-v23/app/ai-assist-logic.ts",import.meta.url),"utf8");
const ui=fs.readFileSync(new URL("../sites-v23/app/ai-assist.tsx",import.meta.url),"utf8");
const page=fs.readFileSync(new URL("../sites-v23/app/page.tsx",import.meta.url),"utf8");
let n=0;const ok=(c,m)=>{assert(c,m);n++};
// execute pure logic by stripping types (simple, fictional inputs)
const js=logic.replace(/export type[^\n]*/g,"").replace(/:string\[\]/g,"").replace(/:string/g,"").replace(/:number/g,"").replace(/:boolean/g,"").replace(/:DraftTask\[\]/g,"").replace(/xp=30/g,"xp=30").replace(/ja=false/g,"ja=false").replace(/w:unknown/g,"w").replace(/as Record<[^>]+>\|null/g,"").replace(/Set<string>/g,"Set").replace(/export /g,"");
const {splitGoal,chapterDraft,speechSupported,canSettle}=new Function(js+";return{splitGoal,chapterDraft,speechSupported,canSettle}")();
const d=splitGoal("整理车库，然后复习日语，准备材料","2026-12-24");
ok(d.length===3,"splits into 3 drafts");ok(d[0].due==="2026-12-24"&&d[2].due==="2026-12-26","daily dates");
ok(d.every(x=>x.xp===30),"default xp");ok(splitGoal("","2026-12-24").length===0,"empty no draft");
ok(splitGoal("目标","2026-12-24",999)[0].xp===30,"xp whitelist");
const c=chapterDraft(["虚构任务甲","虚构任务乙"],"2026-12-24");
ok(c.includes("虚构任务甲")&&c.includes("2026-12-24"),"chapter draft from completions");
ok(chapterDraft([],"2026-12-24").includes("还没有"),"empty chapter hint");
ok(speechSupported({webkitSpeechRecognition:function(){}}),"speech detect");
ok(!speechSupported({}),"speech fallback");
// confirm-before-save wiring, no auto settle/publish, no external API
ok(ui.includes("确认加入任务大厅")&&ui.includes("确认存入回忆录"),"owner confirm buttons");
ok(!/fetch\(|https?:\/\//.test(ui+logic),"no external API");
ok(page.includes("<AiQuest")&&page.includes("<AiDiary"),"wired into quests + memoir views");
// consolidated from #156: dedupe, filler trim, EXP cap, settlement guard
ok(splitGoal("跑步，跑步， 跑步 ","2026-12-24").length===1,"dedupe drafts");
ok(splitGoal("我要去买菜，然后写报告","2026-12-24")[0].title==="去买菜","filler trim");
ok(splitGoal("目标","2026-12-24",200)[0].xp===30,"draft EXP caps below A");
ok(canSettle(true,false)&&!canSettle(false,false)&&!canSettle(true,true),"settle only owner-confirmed, never twice");
ok(chapterDraft(["虚构甲","虚构甲"],"2026-12-24").split("虚构甲").length===2,"chapter dedupe");
console.log(`ai-assist ${n}/${n} PASS (fictional, self-check)`);
