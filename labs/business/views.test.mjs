import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const req=createRequire(new URL('../../sites-v23/package.json',import.meta.url))
const {buildSync}=req('esbuild')
const {createElement}=req('react')
const {renderToStaticMarkup}=req('react-dom/server')
const today='2032-02-29'
const marker='SYNTHETIC_LABEL_X'
const amount=983711
const samples=[
 ...(process.env.QA_PANELS==='10'?[
 ['history-outlook','HistoryOutlook',{events:[{day:today,category:2,award:false}],totalRaw:1}],
 ['memoir-outlook','MemoirOutlook',{events:[{day:today,written:true,photo:true}]}],
 ]:[]),
 ...(['8','10'].includes(process.env.QA_PANELS)?[
 ['explore-outlook','ExploreOutlook',{visited:[0,1,2],recorded:true}],
 ['achievement-outlook','AchievementOutlook',{total:3,byKind:[3,0,0,0],byRank:[1,0,0,0,0,0],series:[],badgesUnlocked:1,badgesTotal:2,settlements:[today],datedCount:1,earliestYear:2032,latestYear:2032}],
 ]:[]),
 ['weekly-review','WeeklyReview',{completions:[{day:today}],exp:[],expenses:[{date:today,amount}]}],
 ['level-outlook','LevelOutlook',{lv:1,exp:12,progress:12,awards:[],potential:0,potentialCount:0}],
 ['finance-outlook','FinanceOutlook',{flows:[{date:today,kind:7,amount}]}],
 ['garage-outlook','GarageOutlook',{km:300,oilKm:150,oilDueKm:1650,entries:[{date:today,kind:3,km:300,cost:amount,litres:0,full:false}],maintAlerts:0,maintNearestLeftKm:null,maintNearestDueDays:null}],
 ['annual-outlook','AnnualOutlook',{completions:[{day:today,cat:0}]}],
 ['save-outlook','SaveOutlook',{rev:1,events:1,records:1,days:[today],backupDay:null,audit:{checkedDay:null,current:false,reset:false,pending:1}}]
]
for(const [file,name,data] of samples){
 const path=fileURLToPath(new URL('../../sites-v23/app/'+file+'.tsx',import.meta.url))
 const {outputFiles}=buildSync({entryPoints:[path],format:'cjs',platform:'node',bundle:true,packages:'external',jsx:'automatic',write:false})
 const target={exports:{}}
 Function('module','exports','require',outputFiles[0].text)(target,target.exports,id=>{
  assert.ok(['react','react/jsx-runtime'].includes(id));return req(id)
 })
 const View=target.exports[name]
 for(const ja of [false,true])test(name+' '+(ja?'ja':'zh'),()=>{
  const show=d=>renderToStaticMarkup(createElement(View,{today,ja,data:d,year:2032,labels:[marker]}))
  assert.equal(show(undefined),'')
  const html=show({...data,title:marker,note:marker,id:marker})
  assert.ok(html.length>0)
  assert.ok(!html.includes(marker))
  assert.ok(!html.replace(/[,， ]/g,'').includes(String(amount)))
  if(name!=='LevelOutlook')assert.match(html,/aria-expanded="false"/)
  if(name==='ExploreOutlook'){
   const sample=show({...data,recorded:false})
   assert.ok(sample)
   if(process.env.QA_PANELS==='10'){
    assert.match(sample,ja?/初期表示（未保存）/:/预置起始点亮（未保存）/)
    assert.doesNotMatch(html,/未保存/)
    assert.notEqual(sample,html)
   }else if(sample===html)console.warn('Review: preset and saved counts look identical when collapsed',ja?'ja':'zh')
   assert.match(html,/3 \/ 47/)
   assert.equal(show({...data,visited:[0,0]}),'')
  }
  if(name==='HistoryOutlook')assert.match(html,ja?/履歴見通し/:/历史展望/)
  if(name==='MemoirOutlook')assert.match(html,ja?/思い出見通し/:/回忆展望/)
  if(name==='SaveOutlook')assert.match(html,ja?/未記録/:/未记录/)
 })
}
