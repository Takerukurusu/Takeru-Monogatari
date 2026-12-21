const el=id=>document.getElementById(id)
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let state,rev=0,tab=0,t=copy.zh,warning='',damage=false,preview,focusAxis=-1,filter='',count=25,timer
try{
 const slots=banks(localStorage)
 damage=slots.some(b=>b.status==='bad')
 state=slots[0].state;rev=slots[0].rev||0
}catch{warning='memory'}
function persist(){
 try{rev=save(localStorage,rev,state);warning='';damage=banks(localStorage).some(b=>b.status==='bad')}
 catch(e){warning=e.message==='conflict'?'conflict':'memory'}
}
function toast(msg){
 clearTimeout(timer);el('message').textContent=msg
 timer=setTimeout(()=>el('message').textContent='',3000)
}
function btn(op,label,n=0,cls=''){
 return '<button class="'+cls+'" data-op="'+op+'" data-n="'+n+'">'+label+'</button>'
}
const row=(...items)=>'<div class="row">'+items.join('')+'</div>'
const card=(title,...items)=>'<section><h2>'+title+'</h2>'+items.join('')+'</section>'
const bar=(n,max)=>'<div class="track"><i style="width:'+100*n/max+'%"></i></div>'
const sub=x=>'<p class="sub">'+x+'</p>'
const signed=x=>x>0?'+'+x:String(x)
const option=(val,text,on)=>'<option value="'+val+'" '+(on?'selected':'')+'>'+text+'</option>'
let destination=0
function stampBook(){
 const words=stops[el('lang').value],seen=passport(state)
 const buttons=words.places.map((label,i)=>seen[i]?btn('visit','★ '+label,i,destination===i?'on':''):'<button disabled>◇ '+label+'<br>'+words.clues[i]+'</button>')
 return card(words.title+' · '+seen.filter(Boolean).length+'/4','<div class="stamps">'+buttons.join('')+'</div>',sub(words.story[destination]))
}
function quests(){
 const s=state
 return card(t.chapter+' '+(1+cycle(s.day))+' · '+t.day+' '+(1+s.day%7)+'/7',
  sub(stops[el('lang').value].title+' · '+t.tabs[1]+' ★ '+passport(s).filter(Boolean).length+'/4'),sub(t.rate+' '+s.done.length+'/9'),bar(s.done.length,9),
  sub(s.done.includes(8)?'★ '+t.badge+' · '+t.ready:t.intro),
  row(btn('advance',t.tomorrow,1),btn('advance',t.week,7-s.day%7)))+
 card(t.tabs[0],t.quests.map((q,i)=>{
  const needs=prerequisites[i].filter(k=>!s.done.includes(k))
  const control=s.done.includes(i)?'<span class="action">✓ '+t.done+'</span>':s.active.includes(i)?btn('finish',t.finish,i,'primary'):needs.length?sub(t.needs+' '+needs.map(k=>'#'+(k+1)).join(' + ')):btn('take',t.take,i)
  return '<div class="quest">'+row('<div class="grow"><small>'+(i===0||i===8?t.main:t.branch)+' · '+t.axis[i]+' · +'+rewards[i]+' XP / '+rewards[i]+' '+t.money+'</small><br>#'+(i+1)+' '+q+'</div>',control)+'</div>'
 }).join(''))
}
function timeline(){
 const months=new Set(),items=[]
 for(let i=state.events.length-1;i>=0;i--){
  const [op,n,d]=state.events[i],date=dateOf(d)
  months.add(date.slice(0,7))
  if(!date.startsWith(filter))continue
  const label=op==='memo'?t.memo:t.acts[['take','finish','advance','income','expense','ride','service'].indexOf(op)]
  if(items.length<=count)items.push(sub(date+' · '+label)+(op==='take'||op==='finish'?t.quests[n]:op==='memo'?esc(n):op==='service'?'−80':n+(op==='ride'?' km':'')))
 }
 const opts=[...months].flatMap(m=>[m.slice(0,4),m])
 return stampBook()+card(t.note,row('<input id="memo" maxlength="120" aria-label="'+t.note+'">',btn('memo',t.add)))+
 card(t.recent,'<select id="filter" aria-label="'+t.year+'">'+option('',t.all,!filter)+[...new Set(opts)].map(m=>option(m,m,m===filter)).join('')+'</select>',items.slice(0,count).join('<hr style="border:1px solid #294966">')||sub(t.empty),items.length>count?btn('more',t.more):'')
}
function ledger(){
 const num=(id,label)=>'<input type="number" inputmode="numeric" min="1" id="'+id+'" aria-label="'+label+'" value="50">'
 return card(t.money+' · '+state.coins,row(num('amount',t.amount),btn('income',t.income),btn('expense',t.expense)))+
 card(t.garage+' · '+state.km+' km',sub(t.rule),'<p>'+t.distance+' · '+(1500-state.km+state.service)+' km</p>',row(num('km','km'),'km',btn('ride',t.ride),btn('service',t.service)))
}
function growth(){
 const s=state,r=report(s),b=r.before
 const choices=s.stats.map((v,i)=>i).filter(i=>!s.done.includes(i)).sort((a,b)=>s.stats[a]-s.stats[b])
 let next=focusAxis<0?choices[0]:focusAxis
 while(next!==undefined&&!s.done.includes(next)&&!allowed(s,next)&&!s.active.includes(next))next=prerequisites[next].find(i=>!s.done.includes(i))
 const suggestion=next===undefined?t.ready:s.done.includes(next)?t.done:btn(s.active.includes(next)?'finish':'take',t.quests[next]+' · '+(s.active.includes(next)?t.finish:t.take),next,'primary')
 return card(t.goal,row(t.focus,'<select id="focus">'+option(-1,t.auto,focusAxis<0)+t.axis.map((a,i)=>option(i,a,i===focusAxis)).join('')+'</select>'),'<p>'+suggestion+'</p>')+
 card(t.annual+' · '+dateOf(s.day),sub(t.trend),t.axis.map((a,i)=>'<div class="dim"><span>'+a+'</span>'+bar(r.axes[i],Math.max(1,...r.axes))+'<b>'+r.axes[i]+'</b><span class="action">'+(b?signed(r.axes[i]-b.axes[i]):'—')+'</span></div>').join(''),
 ...['xp','income','cost','km'].map((key,i)=>row([ 'XP',t.income,t.expense,'km'][i],r[key]+' ('+(b?signed(r[key]-b[key]):'—')+')')))
}
function saves(){
 const describe=p=>esc(p.state.name)+' · '+dateOf(p.state.day)+' · '+t.rev+' '+p.rev+' · '+p.state.events.length+' '+t.record+' · '+p.state.exp+' XP · '+p.state.coins+' '+t.money+' · '+p.state.km+' km'
 let slots=''
 try{slots=banks(localStorage).map((b,i)=>'<div class="quest">'+t[b.status]+(b.state?sub(describe(b))+btn('preview',t.preview,i):'')+'</div>').join('')}catch{slots=sub(t.memory)}
 return card(t.save,sub(t.hint),row(state?btn('export',t.export):'',btn('import',t.import),state&&warning?btn('retry',t.retry):''),
 preview?card(t.preview,sub(describe(preview)),state?sub(t.compare+' · '+signed(preview.state.exp-state.exp)+' XP · '+signed(preview.state.coins-state.coins)+' '+t.money+' · '+signed(preview.state.km-state.km)+' km'):'',row(btn('restore',t.restore,0,'primary'),btn('cancel',t.cancel))):'',slots)+
 (state?card(t.reset,'<label for="name">'+t.name+'</label>',row('<input id="name" maxlength="24" value="'+t.hero+'">',btn('new',t.reset))):'')
}
function render(){
 t=copy[el('lang').value]
 document.documentElement.lang=el('lang').value
 el('tag').textContent=t.tag;el('brand').textContent=t.brand
 const {season,time,weather}=sceneState(state)
 el('sky').textContent=[t.season[season],t.time[destination===3?3:time],t.weather[weather],stops[el('lang').value].places[destination]].join(' · ')
 el('status').className=warning||damage?'warn':''
 el('status').textContent=[warning?t[warning]:state?t.ok:'',damage?t.bad:''].filter(Boolean).join(' · ')
 document.querySelector('nav').innerHTML=state?t.tabs.map((x,i)=>btn('tab',x,i,i===tab?'on':'')).join(''):''
 if(state){
  const l=level(state.exp),base=50*l*(l-1)
  el('hud').innerHTML=row('<strong>'+esc(state.name)+' · Lv.'+l+'</strong>',dateOf(state.day),'◆ '+state.coins+' '+t.money)+bar(state.exp-base,100*l)+sub(state.exp+' / '+(base+100*l)+' XP')
  el('body').innerHTML=[quests,timeline,ledger,growth,saves][tab]()
 }else{
  el('hud').innerHTML=sub(t.intro)+'<label for="name">'+t.name+'</label>'+row('<input id="name" maxlength="24" value="'+t.hero+'">',btn('new',t.start,0,'primary'))
  el('body').innerHTML=saves()
 }
 refreshScene()
}
document.addEventListener('change',async e=>{
 const {id,value,files}=e.target
 if(id==='focus')focusAxis=Number(value)
 if(id==='filter'){filter=value;count=25}
 if(id==='file'){
  const file=files[0];e.target.value='';preview=null
  try{if(!file||file.size>40000000)throw Error();preview=inspect(await file.text())}
  catch{toast(t.invalid)}
  tab=4
 }
 if(['lang','focus','filter','file'].includes(id))render()
})
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-op]')
 if(!button)return
 const {op,n}=button.dataset
 try{
  if(op==='tab'){tab=Number(n);preview=null}
  else if(op==='visit'){if(passport(state)[Number(n)])destination=Number(n)}
  else if(op==='more')count+=25
  else if(op==='import')return el('file').click()
  else if(op==='export'){
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([pack(state,rev||1)],{type:'application/json'}))
   a.download='north-'+dateOf(state.day)+'-r'+(rev||1)+'.json';a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),30000);return
  }
  else if(op==='preview')preview=banks(localStorage)[Number(n)]
  else if(op==='cancel')preview=null
  else if(op==='retry')persist()
  else if(op==='restore'||op==='new'){
   if(state&&!confirm(op==='new'?t.resetAsk:t.confirm))return
   state=op==='new'?fresh(el('name').value):preview.state
   destination=0;preview=null;filter='';focusAxis=-1;count=25;tab=0;persist()
  }else{
   if(op==='advance'&&state.done.length<9&&cycle(state.day+Number(n))!==cycle(state.day)&&!confirm(t.warn))return
   const arg=op==='memo'?el('memo').value:op==='ride'?Number(el('km').value):['income','expense'].includes(op)?Number(el('amount').value):Number(n)
   const old=level(state.exp)
   apply(state,op,arg);persist();move=op;actionAt=performance.now()
   if(op==='memo')filter=''
   if(op==='finish')toast((arg===8?'★ '+t.badge+' · ':'')+(level(state.exp)>old?t.level+' · ':'')+'+'+rewards[arg]+' XP')
  }
  render()
 }catch(e){toast(e.message==='name'?t.name:['range','limit'].includes(e.message)?t.limit:t.fail)}
})
render()
