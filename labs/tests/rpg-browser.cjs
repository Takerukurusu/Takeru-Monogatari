// Optional local QA. No server, requests, game data or persisted browser state.
const { chromium } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const read = name => fs.readFileSync('modules/ui/'+name,'utf8');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    const page=await browser.newPage({offline:true});
    await page.route('**/*', route=>route.abort());
    for (const path of ['tokens.css','components.css','rpg.css']) await page.addStyleTag({content:read(path)});
    await page.addScriptTag({content:read('rpg.mjs').replace('export function','function')+'\n'+read('index.mjs').replace(/^import .*$/m,'').replace('export function','function')});
    await page.evaluate(()=>{
      const ui=createUI(document), root=document.createElement('div');
      root.className='tm6-scope tm6-rpg';
      document.body.append(root);
      const items=['home','swords','bike','person','book'].map((icon,i)=>({icon,id:icon,label:['首页','挑战','出行','成员','记录'][i]}));
      const grid=document.createElement('div');
      grid.className='tm6-grid';
      grid.append(...items.map(x=>ui.tile({...x,onClick:()=>root.dataset.tile=x.id})));
      const meter=ui.experience({value:0,max:100});
      for (const x of [-1,101,NaN]) {
        let rejected=false;
        try {meter.update(x)} catch(e) {rejected=e instanceof RangeError}
        if (!rejected) throw Error('progress bounds');
      }
      meter.update(100);
      root.append(ui.header({title:'模拟训练',onBack:()=>{},onAdd:()=>{}}),
        ui.profile({name:'测试队员',level:2,value:30,max:100}),meter.element,
        ui.button({label:'模拟操作'}),grid,ui.tabs({label:'分类',items}).element,
        ui.group({title:'模拟任务',count:'2/4',content:'测试内容'}),
        ui.dock({label:'页面',items}).element);
    });
    for (const width of [320,353,390,430,768]) {
      await page.setViewportSize({width,height:800});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert.equal(await page.locator('.tm6-dock button').evaluateAll(nodes=>new Set(nodes.map(n=>n.offsetTop)).size),1);
      console.log(width,'layout OK');
    }
    await page.locator('.tm6-tile').first().click();
    assert.equal(await page.locator('.tm6-rpg').getAttribute('data-tile'),'home');
    await page.locator('summary').press('Enter');
    assert.equal(await page.locator('details').getAttribute('open'),'');
    await page.locator('.tm6-dock button').last().click();
    assert.equal(await page.locator('.tm6-dock [aria-pressed=true]').innerText(),'记录');
    await page.locator('.tm6-tabs button').nth(1).press('Space');
    assert.equal(await page.locator('.tm6-tabs [aria-pressed=true]').innerText(),'挑战');
    assert.deepEqual(await page.locator('.tm6-fill').evaluateAll(ns=>ns.map(n=>n.style.width)),['30%','100%']);
    console.log('Interaction and progress checks OK');
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
