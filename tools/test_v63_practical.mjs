// Synthetic tests. No live account, server, storage or real records.
import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { registerHooks, stripTypeScriptTypes } from "node:module"
import { dependency,canLink,linkChoices,homeFocus,budgetDraft,budgetView,validBudgetRecord,isBudgetRecord,privateAmount } from "../sites-v23/app/practical-logic.ts"
import { briefing } from "../sites-v23/app/next-core.ts"
import { financeOutlook } from "../sites-v23/app/finance-logic.ts"
const blank=Object.freeze({id:"",title:"",jTitle:"",code:"",cat:0,status:0,action:1,date:"",due:"",next:"",jNext:"",note:"",jNote:"",arch:false,kind:0,xp:0,section:0,priority:false,km:0,cost:0,litres:0,full:false,period:""})
const t=(id,x={})=>({...blank,id,title:"Synthetic "+id,jTitle:"サンプル "+id,...x})
const map=arr=>new Map(arr.map(t=>[t.id,t]))
const today="2035-06-15"
const source=file=>readFileSync(new URL("../sites-v23/app/"+file,import.meta.url),"utf8")
const data=source("data.ts"),page=source("page.tsx"),store=source("store.ts"),widgets=source("page-widgets.tsx")
const extract=(s,a,b)=>{const start=s.indexOf(a),end=s.indexOf(b,start+1);assert(start>=0&&end>start);return s.slice(start,end)}
// Extract just the restore algorithm and general helper functions from the pinned
// source. The injectable baseline defaults to a synthetic empty fixture (seed=[]
// and 0 XP), so no personal seed or initial XP enters these tests.
const restoreSnippet=extract(data,"export function restore(","export function lastAward(")
const effectiveSnippet=extract(data,"export function effective(","export function school(")
const recurringSnippet=extract(data,"export function recurring(","export function restore(")
const weekStartSnippet=extract(data,'export const weekStart=','export function effective(')
const lastAwardSnippet=extract(data,"export function lastAward(","export function rewind(")
const rewindSnippet=extract(data,"export function rewind(","export const accounts=")
const spentSnippet=extract(data,"export function spent(","export function dailyPlan(")
const annualSnippet=data.slice(data.indexOf("export function annualCompletions("))
assert(annualSnippet.length>0)
const fixture='const blank='+JSON.stringify(blank)+';const seed=[];const fixtureBaseline={tasks:seed,xp:0};const tokyo=()=>'+JSON.stringify(today)+';\n'+weekStartSnippet
const backupSnippet=extract(data,"export async function hash(","export const expenses=")
const mod=await import("data:text/javascript;charset=utf-8,"+encodeURIComponent(stripTypeScriptTypes(fixture+effectiveSnippet+recurringSnippet+restoreSnippet+lastAwardSnippet+rewindSnippet+spentSnippet+annualSnippet+backupSnippet,{mode:"strip"})))
const restore=mod.restore
const event=(task,award=0)=>({task,stamp:today+"T12:00:00.000Z",award})
// Reuse the production adapter's filter but with fictional rows only.
const adapter=source("module-adapter.ts")
const validDay=extract(adapter,'const validDay =','// Each transition into')
const financeSnippet=extract(adapter,"export function financeData(","export function garageData(")
const adapted=await import("data:text/javascript;charset=utf-8,"+encodeURIComponent(stripTypeScriptTypes(validDay+financeSnippet,{mode:"strip"})))

const hook=registerHooks({resolve(s,c,next){
  if(s==="react")return {url:"data:text/javascript,export const createElement=(type,props,...children)=>({type,props:props||{},children});export const useState=s=>[s,()=>{}]",shortCircuit:true}
  if(s==="./practical-logic")return next("./practical-logic.ts",c)
  return next(s,c)
}})
const {PrerequisitePicker}=await import("../sites-v23/app/prerequisite-picker.ts")
hook.deregister()
function walk(o){return o&&typeof o==="object"?[o,...o.children.flatMap(walk)]:[]}
const localize=(c,j)=>c

test("ordinary existing tasks link without generating extra records or XP",()=>{
  const a=t("a"),b=t("b",{prerequisiteId:"a"}),c=t("c",{prerequisiteId:"b"})
  const ix=map([a,b,c])
  assert.equal(dependency(c,ix).state,"waiting")
  assert.equal(dependency(c,ix).prerequisite.id,"a")
  assert.equal(dependency({...a,status:2},ix).state,"ready")
  const done=map([{...a,status:2},{...b,status:2},c])
  assert.equal(dependency(c,done).state,"ready")
})
test("archived completed prereq remains satisfied; unfinished archive is not falsely done",()=>{
  const b=t("b",{prerequisiteId:"a"})
  assert.equal(dependency(b,map([t("a",{status:2,arch:true}),b])).state,"ready")
  assert.equal(dependency(b,map([t("a",{arch:true}),b])).state,"waiting")
})
test("missing, wrong section, recurring, canceled and cycles are reported, not hidden",()=>{
  const b=t("b",{prerequisiteId:"a"})
  for(const r of [[],[t("a",{section:10})],[t("a",{kind:1})],[t("a",{kind:7})],[t("a",{prerequisiteId:"b"})]]){
    assert.equal(dependency(b,map([...r,b])).state,"review")
  }
  const a=t("a",{prerequisiteId:"a"})
  assert.equal(dependency(a,map([a])).state,"review")
})
test("picker choices exclude self/cycle/recurrence and include normal existing completions",()=>{
  const a=t("a"),b=t("b",{prerequisiteId:"a"}),c=t("c",{status:2,arch:true}),d=t("d",{kind:2})
  const all=[a,b,c,d],ix=map(all)
  assert(!canLink(a,b,ix));assert(!canLink(a,a,ix));assert(!canLink(a,d,ix))
  assert.deepEqual(linkChoices(a,all,ix).map(x=>x.id),["c"])
})
test("mock native selector writes only a field callback and never saves on render",()=>{
  const a=t("a"),b=t("b"),values=[]
  const view=PrerequisitePicker({task:b,all:[a,b],title:t=>t.title,l:localize,change:id=>values.push(id)})
  const nodes=walk(view),select=nodes.find(x=>x.type==="select")
  assert.equal(values.length,0);assert(select)
  assert(nodes.some(x=>x.type==="option"&&x.props.value==="a"))
  select.props.onChange({target:{value:"a"}})
  select.props.onChange({target:{value:"b"}})
  select.props.onChange({target:{value:""}})
  assert.deepEqual(values,["a",""])
})
test("picker preserves broken old association until user deliberately clears it",()=>{
  const b=t("b",{prerequisiteId:"missing"}),values=[]
  const view=PrerequisitePicker({task:b,all:[b],title:t=>t.title,l:localize,change:id=>values.push(id)})
  const nodes=walk(view)
  assert.equal(nodes.find(x=>x.type==="select").props.value,"missing")
  assert(nodes.some(x=>x.type==="option"&&x.props.value==="missing"&&x.props.disabled))
  assert.equal(values.length,0)
})
test("actual briefing + home focus keeps overdue target above undated action",()=>{
  const a=t("a",{due:"2035-06-10"}),b=t("b"),c=t("c",{due:today}),d=t("d",{due:"2035-06-25"})
  const all=[d,b,c,a],rows=briefing(all,today,[]).rows
  const focus=homeFocus(rows,all,map(all))
  assert.deepEqual(focus.map(x=>x.t.id),["a","c","b"])
  assert.equal(focus[0].day,"2035-06-10")
})
test("no unneeded daily task, far future or awaiting trigger becomes undated suggestion",()=>{
  const all=[t("late",{due:"2036-01-01"}),t("wait",{kind:5,action:0}),t("arch",{arch:true}),t("done",{status:2}),t("asset",{section:10})]
  assert.equal(homeFocus(briefing(all,today,[]).rows,all,map(all)).length,0)
})
test("focus opens real reachable prerequisite while retaining target and deadline",()=>{
  const a=t("a"),b=t("b",{prerequisiteId:"a",due:today}),all=[a,b]
  const r=homeFocus(briefing(all,today,[]).rows,all,map(all))[0]
  assert.equal(r.t.id,"b");assert.equal(r.actionTask.id,"a");assert.equal(r.day,today)
  const archived={...a,arch:true},updated=[archived,b]
  assert.equal(homeFocus(briefing(updated,today,[]).rows,updated,map(updated))[0].actionTask.id,"b")
})
test("old journal without new field or budget record restores with original shape and XP",()=>{
  const r=restore([event(t("old",{status:2,xp:10}),10)],today)
  assert.equal(r.exp,10);assert.equal(r.all.length,1);assert(!Object.hasOwn(r.all[0],"prerequisiteId"))
  assert.equal(dependency(r.all[0],map(r.all)).state,"ready")
})
test("journal update, compact snapshot, reopen and deliberate link clearing",()=>{
  const a=t("a",{status:2,xp:10}),b=t("b",{prerequisiteId:"a"})
  const log=[event(a,10),event(b),event({...b,title:"Synthetic edited"})]
  const r=restore(log,today)
  assert.equal(r.all.find(t=>t.id==="b").prerequisiteId,"a");assert.equal(r.exp,10)
  const snap=[{...event(t("synthetic-snap",{section:14})),snap:JSON.parse(JSON.stringify(log))}]
  const compact=restore(snap,today)
  assert.equal(compact.all.find(t=>t.id==="b").prerequisiteId,"a")
  const cleared=restore([...snap,event({...b,prerequisiteId:""})],today)
  assert.equal(cleared.all.find(t=>t.id==="b").prerequisiteId,"");assert.equal(cleared.exp,10)
})
test("daily legacy task completion resets on a later day, without introducing dependency metadata",()=>{
  const daily=t("routine",{kind:1,status:2,period:"2035-06-14",xp:0})
  const r=restore([event(daily)],today)
  assert.equal(r.all[0].status,0);assert(!Object.hasOwn(r.all[0],"prerequisiteId"))
})
test("two devices derive same month ID; synthetic revision guard rejects stale duplicate",()=>{
  let revision=0, rows=[]
  const save=(rev,record)=>{if(rev!==revision)return false;rows=[...rows.filter(t=>t.id!==record.id),record];revision++;return true}
  const a=budgetDraft(blank,rows,"2035-06"),b=budgetDraft(blank,rows,"2035-06")
  assert.equal(a.id,b.id);assert(save(0,{...a,cost:500}));assert(!save(0,{...b,cost:900}))
  const reopened=budgetDraft(blank,JSON.parse(JSON.stringify(rows)),"2035-06")
  assert.equal(reopened.cost,500);assert.equal(rows.length,1)
})
test("budget record is existing journal shape, fixed per month, no task XP",()=>{
  const draft=budgetDraft(blank,[],"2035-06")
  assert(validBudgetRecord(draft));assert(isBudgetRecord(draft));assert.equal(draft.section,9);assert.equal(draft.xp,0)
  const saved={...draft,cost:5000}
  assert.equal(budgetDraft(blank,[saved],"2035-06"),saved)
  assert.equal(budgetDraft(blank,[saved],"2035-07").cost,0)
  assert.equal(budgetDraft(blank,[],"2035-13"),undefined)
  const collision=t(draft.id);assert.equal(budgetDraft(blank,[collision],"2035-06"),undefined);assert(!isBudgetRecord(collision))
})
test("budget only accepts valid nonnegative integer cap and does not fabricate an amount",()=>{
  const d=budgetDraft(blank,[],"2035-06")
  for(const n of [-1,0.1,Infinity,1e9])assert(!validBudgetRecord({...d,cost:n}))
  assert.equal(budgetView(0,100),undefined);assert.equal(budgetView(100,-1),undefined)
  assert.equal(budgetView(100,79).level,"ok");assert.equal(budgetView(100,80).level,"near")
  assert.equal(budgetView(100,100).level,"at-limit");assert.equal(budgetView(100,101).remaining,-1)
  assert.equal(budgetView(100,50,101).forecastOver,true);assert.equal(budgetView(100,50,null).forecastOver,false)
})
test("actual cashflow adapter excludes budget and vehicle double-counting",()=>{
  const d=budgetDraft(blank,[],"2035-06"),saved={...d,cost:1000}
  const flows=[t("expense",{section:10,kind:7,cost:250,date:today}),t("income",{section:10,kind:6,cost:400,date:today}),t("vehicle",{section:7,kind:2,cost:999,date:today}),saved]
  const ledger=restore(flows.map(x=>event(x)),today)
  const f=adapted.financeData(ledger.all,[event(saved)])
  const current=financeOutlook(f,today)
  assert.equal(current.expense,250);assert.equal(current.income,400);assert.equal(ledger.exp,0)
  assert.equal(budgetView(saved.cost,current.expense,current.projectedExpense).remaining,750)
})
test("budget restores, clears and rolls into a new month without duplicate record",()=>{
  const d=budgetDraft(blank,[],"2035-06"),saved={...d,cost:500}
  const r=restore([event(saved),event({...saved,cost:0})],today)
  assert.equal(r.all.length,1);assert.equal(r.all[0].cost,0);assert.equal(r.exp,0)
  assert.equal(budgetDraft(blank,r.all,"2035-07").id,"monthly-budget-2035-07")
})
test("privacy amount absent from rendered summary string by default",()=>{
  assert.equal(privateAmount(false,48127),"•••")
  assert.equal(privateAmount(true,48127),"¥48,127")
  assert.equal(privateAmount(true,-48127),"-¥48,127")
})
test("existing source wiring uses shared privacy, real task/record editor, no fixed template",()=>{
  assert(page.includes("homeFocus(schedule.rows,live,byId)"))
  assert(page.includes("reveal={reveal} onReveal={Z}"))
  assert(page.includes("<PrerequisitePicker")&&page.includes("change({prerequisiteId})"))
  assert(page.includes("if(document.hidden)Z(false)"))
  assert(page.includes("autoFocus={!t.id&&t.kind>=6}"))
  assert(page.includes("autoFocus={!t.id&&t.kind<=2}"))
  assert(!page.includes("quest-chain-v63-"))
  assert(data.includes("prerequisiteId?: string"))
  assert(store.includes('prerequisiteId:z.union([z.literal(""),z.string().regex(/^[a-z0-9-]{1,50}$/)]).optional()'))
  assert(store.includes("if(isBudgetRecord(t)&&!validBudgetRecord(t))"))
  assert(source("modules.tsx").includes("const privacy = !(onReveal ? reveal : localReveal)"))
  assert(source("weekly-review.tsx").includes('t("本周支出 •••（摘要隐私）"'))
  assert(source("finance-outlook.tsx").includes("budgetView(budget??0,v.expense,v.projectedExpense)"))
})
test("20-year synthetic projection remains bounded and read-only",()=>{
  const all=Array.from({length:7310},(_,i)=>t("synthetic-"+i,{status:2}))
  const action=t("real-fictional-action");all.push(action)
  const ix=map(all),snapshot=JSON.stringify(all)
  for(let i=0;i<8;i++)assert.equal(homeFocus([],all,ix)[0].t.id,action.id)
  assert.equal(JSON.stringify(all),snapshot)
})

// V31's exact-format gate accepts only V1; new backups must be rejected rather than silently downgraded.
test("new backup format explicitly gates old readers while accepting V1",async()=>{
  assert(mod.supportedBackupFormat("MOU-001/1"));assert(mod.supportedBackupFormat("MOU-001/2"));assert(!mod.supportedBackupFormat("MOU-001/3"));assert(!mod.supportedBackupFormat(undefined));
  const input=[event(t("alpha")),event(t("beta",{prerequisiteId:"alpha"}))];
  const backup=await mod.snapshot(input);assert.equal(backup.data.format,"MOU-001/2");assert.equal(backup.data.log[1].task.prerequisiteId,"alpha");assert.equal(backup.digest,await mod.hash(backup.data));
  assert.notEqual(backup.data.format,"MOU-001/1");
  assert(store.includes("!supportedBackupFormat(data.format)")&&source("vault.tsx").includes("!supportedBackupFormat(s.format)"));
  assert(source("vault.tsx").includes("旧版备份仍可导入"));
})

test("quick entry focuses the numeric field after showModal, and summary marker hides vehicle mileage",()=>{
  assert(widgets.includes("modal.current?.showModal();modal.current?.querySelector<HTMLElement>('[data-quick-focus=\"true\"],input,select,textarea')?.focus()"));
  assert(page.includes('data-quick-focus={!t.id&&t.kind>=6?"true":undefined}'));
  assert(page.includes('data-quick-focus={!t.id&&t.kind<=2?"true":undefined}'));
  assert(page.includes('data-quick-focus="true" required'));
  assert(page.includes('reveal?n(numValue(car.km))+" km · "+textValue(car.date):l("里程已隐藏"'));
  assert(page.includes('edit&&isBudgetRecord(edit)?l("月度预算"'));
})

// AS-01 seed isolation seam: an injected fictional baseline drives starting EXP,
// paid-seed protection, recurrence, snapshot, rewind and annual completions,
// while the default fixture baseline above stays empty at 0 XP.
test("injected fictional baseline: EXP, paid seed, recurrence, snapshot, rewind, annual",async()=>{
  const base={xp:1000,tasks:[t("p1",{status:2,date:"2035-06-10",xp:50}),t("p2",{kind:1})]}
  assert.equal(restore([],today).exp,0)
  assert.equal(restore([],today).all.length,0)
  const seeded=restore([],today,base)
  assert.equal(seeded.exp,1000)
  assert(seeded.all.some(x=>x.id==="p1"&&x.status===2))
  // A baseline task already paid in the seed is never paid again from the log.
  assert.equal(restore([event(t("p1",{status:2}),500)],today,base).exp,1000)
  // Recurrence follows the injected baseline, and yesterday's daily completion resets.
  assert.equal(mod.recurring(t("p2",{kind:1}),base),true)
  assert.equal(mod.recurring(t("p1",{kind:1}),base),false)
  const daily=restore([event(t("p2",{kind:1,status:2,period:"2035-06-14"}),10)],today,base)
  assert.equal(daily.all.find(x=>x.id==="p2").status,0)
  assert.equal(daily.exp,1010)
  // Snapshot and rewind honor the same injected baseline.
  const backup=await mod.snapshot([event(t("q",{status:2}),30)],base)
  assert.equal(backup.data.exp,1030)
  assert(backup.data.records.some(x=>x.id==="p1"))
  assert.equal(backup.digest,await mod.hash(backup.data))
  const rewound=mod.rewind([event(t("q",{status:2}),30)],base)
  assert.equal(rewound[0].award,0)
  assert.equal(rewound[0].task.status,0)
  assert.equal(restore(rewound,today,base).exp,1000)
  // Annual completions come from the injected baseline only.
  assert(mod.annualCompletions([],"2035",base).some(x=>x.id==="p1"))
  assert.equal(mod.annualCompletions([],"2035").length,0)
})

// AS-01 language seam: jp() falls back to the injected baseline's Japanese
// only when the visible text still matches that baseline exactly.
const language=source("language.ts")
const jpSnippet=extract(language,"export function jp(","export const dateJ=")
const langMod=await import("data:text/javascript;charset=utf-8,"+encodeURIComponent(stripTypeScriptTypes(
  "const fixtureBaseline={tasks:[],xp:0};\n"+jpSnippet,{mode:"strip"})))
test("jp: edited text never reuses the baseline translation; injected baseline supplies its own",()=>{
  const base={xp:0,tasks:[t("x1",{title:"原文标题",jTitle:"元の題名",note:"原文备注",jNote:"元のメモ",next:"原文下一步",jNext:"元の次"})]}
  // Same original text, explicit Japanese cleared: injected baseline wins.
  assert.equal(langMod.jp(t("x1",{title:"原文标题",jTitle:""}),"title",base),"元の題名")
  assert.equal(langMod.jp(t("x1",{note:"原文备注",jNote:""}),"note",base),"元のメモ")
  assert.equal(langMod.jp(t("x1",{next:"原文下一步",jNext:""}),"next",base),"元の次")
  // Edited text must not be dressed in the old translation.
  assert.equal(langMod.jp(t("x1",{title:"改过的标题",jTitle:""}),"title",base),"改过的标题")
  assert.equal(langMod.jp(t("x1",{note:"改过的备注",jNote:""}),"note",base),"改过的备注")
  // Explicit Japanese on the task itself always has priority.
  assert.equal(langMod.jp(t("x1",{title:"原文标题",jTitle:"明示の題名"}),"title",base),"明示の題名")
  // r2-0 note exception is preserved even against an injected baseline.
  const cash={xp:0,tasks:[t("r2-0",{note:"12345",jNote:"現金"})]}
  assert.equal(langMod.jp(t("r2-0",{note:"12345",jNote:""}),"note",cash),"12345")
  // Default (fixture) baseline knows nothing about fictional private ids.
  assert.equal(langMod.jp(t("x1",{title:"原文标题",jTitle:""}),"title"),"原文标题")
})

// AS-01 independent translation table: legacy translations may travel inside
// the owner-gated baseline keyed by task ID instead of on the task records.
// Fictional rows only; the public fixture carries no table.
test("jp: independent translation table needs matching original; explicit wins; missing table stays compatible",()=>{
  const base={xp:0,tasks:[t("x1",{title:"原文标题",jTitle:"基線の題名",note:"原文备注",jNote:"",next:"原文下一步",jNext:""})],
    jaTranslations:{x1:{jTitle:"独立の題名",jNote:"独立のメモ",jNext:"独立の次"}}}
  // Table wins over the baseline task's own j-field when originals match.
  assert.equal(langMod.jp(t("x1",{title:"原文标题",jTitle:""}),"title",base),"独立の題名")
  assert.equal(langMod.jp(t("x1",{note:"原文备注",jNote:""}),"note",base),"独立のメモ")
  assert.equal(langMod.jp(t("x1",{next:"原文下一步",jNext:""}),"next",base),"独立の次")
  // Edited originals never reuse the table translation.
  assert.equal(langMod.jp(t("x1",{title:"改过的标题",jTitle:""}),"title",base),"改过的标题")
  assert.equal(langMod.jp(t("x1",{note:"改过的备注",jNote:""}),"note",base),"改过的备注")
  // Explicit Japanese on the task still has priority over the table.
  assert.equal(langMod.jp(t("x1",{title:"原文标题",jTitle:"明示の題名"}),"title",base),"明示の題名")
  // r2-0 note exception still beats a table entry.
  const cash={xp:0,tasks:[t("r2-0",{note:"12345",jNote:""})],jaTranslations:{"r2-0":{jNote:"現金"}}}
  assert.equal(langMod.jp(t("r2-0",{note:"12345",jNote:""}),"note",cash),"12345")
  // No table: baseline j-field fallback is unchanged; empty table row too.
  const {jaTranslations,...noTable}=base
  assert.equal(langMod.jp(t("x1",{title:"原文标题",jTitle:""}),"title",noTable),"基線の題名")
  assert.equal(langMod.jp(t("x1",{title:"原文标题",jTitle:""}),"title",{...base,jaTranslations:{x1:{}}}),"基線の題名")
})

// Transport: parseBaseline validates the optional table (shape + known IDs)
// and retains it; malformed tables fail closed like any other bad baseline.
const contract=source("baseline-contract.ts")
const contractMod=await import("data:text/javascript;charset=utf-8,"+encodeURIComponent(stripTypeScriptTypes(
  "const blank="+JSON.stringify(blank)+";\n"+contract.slice(contract.indexOf("function taskShape(")),{mode:"strip"})))
test("parseBaseline: jaTranslations retained when valid, rejected when malformed",()=>{
  const anchors=[["r1-0",1],["r1-1",1],["r1-3",1],["r2-0",2],["r2-8",2],["r2-10",2],["r2-11",2],["r3-4",3],["r6-0",6],["r6-1",6]]
  const tasks=anchors.map(([id,section])=>t(id,{section}))
  const payload={version:1,date:"2035-01-01",xp:0,tasks}
  // Missing table stays valid and is not invented.
  const plain=contractMod.parseBaseline(payload)
  assert(plain&&!("jaTranslations" in plain))
  // Valid fictional table round-trips through transport parsing.
  const table={"r1-0":{jTitle:"架空の題名",jNext:"架空の次",jNote:"架空のメモ"}}
  assert.deepEqual(contractMod.parseBaseline({...payload,jaTranslations:table}).jaTranslations,table)
  // Unknown ID, wrong value type, unknown field, and non-object shapes fail.
  for(const bad of [{nope:{jTitle:"x"}},{"r1-0":{jTitle:1}},{"r1-0":{title:"x"}},{"r1-0":"x"},[],"x",null])
    assert.equal(contractMod.parseBaseline({...payload,jaTranslations:bad}),null,JSON.stringify(bad))
})
