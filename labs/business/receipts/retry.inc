
// Independent client contexts share a single in-memory receiver.
// Transport never delegates to the network. No payload or user labels are logged.
function client(t,rev=0){
  const stats={sent:0,done:0,refresh:0,conflict:0,unexpected:0,bytes:0}
  const ctx={
    z,rev,pending:null,working:false,l:a=>a,n:String,
    P:v=>ctx.pending=v,N:()=>{},W:v=>ctx.working=v,
    done:()=>stats.done++,refresh:()=>stats.refresh++,
    async fetch(path,init){
      if(path!=='/api'||init?.method!=='POST'){
        stats.unexpected++
        throw Error('unexpected request')
      }
      const req=JSON.parse(init.body)
      if(req.op!=='import'){stats.unexpected++;throw Error('unexpected operation')}
      stats.sent++
      if(ctx.fault==='before')throw Error('disconnected')
      let log
      try{log=await t.api.recover(t.owner,req.rev,req.op,req.source)}
      catch(e){
        if(e?.message!=='conflict'){stats.unexpected++;throw e}
        stats.conflict++
        return {status:409,ok:false}
      }
      if(ctx.fault==='lost')throw Error('lost receipt')
      const data=JSON.stringify(log)
      stats.bytes=Buffer.byteLength(data)
      return {ok:true,status:200,json:async()=>JSON.parse(ctx.fault==='partial'?data.slice(0,-1):data)}
    }
  }
  const api=start(receiver,ctx)
  return {stats, async submit(input,fault=''){
    ctx.fault=fault
    await api.inspect(input)
    assert.equal(ctx.pending?.op,'import')
    assert.equal(ctx.pending.rev,rev)
    await api.confirm()
    assert.equal(ctx.pending,null)
    assert.equal(ctx.working,false)
    assert.equal(stats.unexpected,0)
  }}
}
async function verify(t,n,revs){
  const log=await t.read()
  assert.equal(log.length,revs)
  assert.equal(t.gain(log),30*n)
  assert.equal(t.api.effective(log).length,n)
  assert.equal(t.count(),1)
}
for(const format of ['json','bundle']){
  for(const fault of ['before','lost','partial']){
    test(format+' / '+fault+' / manual retry at unchanged revision',async()=>{
      const rows=[row(0),{...row(1),stamp:new Date(base+1).toISOString()}]
      const input=await file(rows,format),t=target(),a=client(t)
      await a.submit(input,fault)
      const committed=fault!=='before'
      assert.equal(a.stats.sent,1)
      assert.equal(a.stats.done,0)
      if(committed)await verify(t,2,1)
      else assert.deepEqual([(await t.read()).length,t.count()],[0,0])
      await a.submit(input)
      assert.deepEqual([a.stats.sent,a.stats.done,a.stats.conflict,a.stats.refresh],
        committed?[2,0,1,1]:[2,1,0,0])
      await verify(t,2,1)
    })
  }
  for (const same of [true,false]) test(format+' / concurrent requests / same contents='+same,async()=>{
    const t=target(),a=client(t),b=client(t)
    const barrier=Promise.withResolvers()
    let arrived=0
    t.ctx.checkpoint=async(_owner,log)=>{
      if(log.length)return
      if(++arrived===2)barrier.resolve()
      await barrier.promise
    }
    await Promise.all([a.submit(await file([row(0)],format)),b.submit(await file([row(same?0:1)],format))])
    assert.equal(arrived,2)
    assert.equal(a.stats.done+b.stats.done,1)
    assert.equal(a.stats.refresh+b.stats.refresh,1)
    assert.equal(a.stats.conflict+b.stats.conflict,1)
    const log=await t.read()
    assert.equal(log.length,1)
    assert.equal(t.gain(log),30)
    assert.equal(t.api.effective(log)[0].task.id,row(same||a.stats.done?0:1).task.id)
    // Record staged objects separately from committed events.
    assert.equal(t.count(),same?1:2)
  })
}
for(const years of [10,20]){
  test(years+' years / explicit re-import after reread',async()=>{
    const days=(Date.UTC(2030+years,0,1)-Date.UTC(2030,0,1))/day
    const input=await file(Array.from({length:days},(_,i)=>row(i)),'bundle')
    const t=target(),sizes=[]
    for(let rev=0;rev<3;rev++){
      const a=client(t,(await t.read()).length)
      await a.submit(input)
      assert.deepEqual([a.stats.sent,a.stats.done,a.stats.refresh],[1,1,0])
      await verify(t,days,rev+1)
      const active=t.api.effective(await t.read())
      assert.ok(active.every((e,i)=>e.task.id==='example-'+i && e.award===30 &&
        e.stamp===new Date(base+i*day).toISOString()))
      sizes.push(a.stats.bytes)
    }
    assert.ok(sizes[0]>0 && sizes[1]>sizes[0] && sizes[2]>sizes[1])
    console.log(JSON.stringify({years,days,inputBytes:input.size,replyBytes:sizes}))
  })
}
