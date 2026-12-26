import assert from "node:assert";import fs from "node:fs";
// Fictional data only. Logic is rule/template, zero cost, no external API.
const logic=fs.readFileSync(new URL("../sites-v23/app/ai-assist-logic.ts",import.meta.url),"utf8");
const ui=fs.readFileSync(new URL("../sites-v23/app/ai-assist.tsx",import.meta.url),"utf8");
const page=fs.readFileSync(new URL("../sites-v23/app/page.tsx",import.meta.url),"utf8");
let n=0;const ok=(c,m)=>{assert(c,m);n++};
// execute pure logic by stripping types (simple, fictional inputs)
const js=logic.replace(/<T extends \{id:string\}>/g,"").replace(/:T\[\]/g,"").replace(/export type[^\n]*/g,"").replace(/:string\[\]/g,"").replace(/:string/g,"").replace(/:number/g,"").replace(/:boolean/g,"").replace(/:DraftTask\[\]/g,"").replace(/:DraftTask/g,"").replace(/xp=30/g,"xp=30").replace(/ja=false/g,"ja=false").replace(/w:unknown/g,"w").replace(/as Record<[^>]+>\|null/g,"").replace(/Set<string>/g,"Set").replace(/export /g,"");
const {splitGoal,chapterDraft,speechSupported,canSettle,validDraft,draftsValid,pendingDrafts}=new Function(js+";return{splitGoal,chapterDraft,speechSupported,canSettle,validDraft,draftsValid,pendingDrafts}")();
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
// review blockers (PR #155): draft validation, save-confirm, speech privacy
ok(validDraft({title:"虚构",due:"2026-12-24",xp:30},"2026-12-24"),"valid draft today");
ok(!validDraft({title:"虚构",due:"2026-12-23",xp:30},"2026-12-24"),"past due rejected");
ok(!validDraft({title:"虚构",due:"2026-02-30",xp:30},"2026-12-24"),"impossible date rejected");
ok(!validDraft({title:"  ",due:"2026-12-24",xp:30},"2026-12-24"),"empty title rejected");
ok(!validDraft({title:"虚构",due:"2026-12-24",xp:999},"2026-12-24"),"xp whitelist in validation");
ok(draftsValid([{title:"甲",due:"2026-12-25",xp:10}],"2026-12-24")&&!draftsValid([],"2026-12-24"),"draftsValid non-empty");
ok(ui.includes("Promise<boolean>")&&ui.includes("await save(")&&ui.includes("草案已保留"),"draft kept unless save confirmed");
ok(ui.includes("submitting"),"double-submit lock");
ok(ui.includes("并非保证本地处理")&&ui.includes("不要口述敏感信息")&&ui.includes("停止聆听")&&ui.includes("cancel(false)")&&fs.readFileSync(new URL("../sites-v23/app/speech-control.ts",import.meta.url),"utf8").includes("rec.abort()"),"speech privacy + stop + unmount cleanup");
ok(page.includes("annualCompletions(log,today.slice(0,4),baseline).filter(t=>t.date===today)"),"diary uses today-only completions");
ok(!page.includes("all.filter(t=>!t.section&&t.status===2).slice(-8)"),"no historical-as-today diary source");
ok(page.includes("Promise<boolean>")&&page.includes("return true")&&page.includes("return false"),"save reports confirmed commit");
// review blockers round 2: stable-id idempotency + edited duplicates
ok(!draftsValid([{title:"甲",due:"2026-12-25",xp:10},{title:" 甲 ",due:"2026-12-25",xp:10}],"2026-12-24"),"edited duplicate title+due rejected");
ok(draftsValid([{title:"甲",due:"2026-12-25",xp:10},{title:"甲",due:"2026-12-26",xp:10}],"2026-12-24"),"same title different due allowed");
const batch=[{id:"fictional-1",title:"甲"},{id:"fictional-2",title:"乙"}];
ok(pendingDrafts(batch,[]).length===2,"first confirm writes whole batch");
ok(pendingDrafts(batch,["fictional-1"]).map(d=>d.id).join()==="fictional-2","lost-response retry writes only missing id");
ok(pendingDrafts(batch,["fictional-1","fictional-2"]).length===0,"fully committed batch never rewritten");
ok(ui.includes("id:d.id")&&ui.includes("existingIds")&&!ui.includes("id:crypto.randomUUID(),section:0"),"quest confirm reuses stable draft ids");
ok(ui.includes("draftId")&&ui.includes("已保存，未重复写入"),"diary stable id + already-saved notice");
ok(page.includes("existingIds={log.map(e=>e.task.id)}"),"page passes refreshed journal ids");
console.log(`ai-assist ${n}/${n} PASS (fictional, self-check)`);
