// Synthetic MCP route handshake checks, not platform header trust proof.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes as strip} from 'node:module'
import vm from 'node:vm'
const source=readFileSync('sites-v23/app/mcp/route.ts','utf8')
let reads=0
const post=vm.runInNewContext(strip(source.slice(source.indexOf('const tools=')).replaceAll('export ',''))+'\nPOST',{
 Response, ownerOnly:id=>id==='mock-owner'?id:null,
 read:async()=>{reads++;return []},write:async()=>{throw Error('unexpected write')},
 restore:()=>({all:[],paid:[],exp:0,lv:1,sp:0}),checkpoint:async()=>null,tokyo:()=> '2000-01-01',
 dailyPlan:()=>[],audit:()=>({}),bike:()=>({}),spent:()=>[],effective:x=>x,funds:()=>({cashflow:()=>[]}),maintenance:()=>[],school:()=>0,garageTypes:[],cats:[],groups:[],states:[],actions:[],tabs:[]
})
const request=(id,method,params={})=>post(new Request('https://mock.invalid/mcp',{method:'POST',headers:id?{'oai-authenticated-user-id':id,'Content-Type':'application/json'}:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})}))
for(const identity of [null,'mock-other','mock-owner']){
 assert.equal((await request(identity,'initialize',{protocolVersion:'mock'})).status,200)
 assert.equal((await request(identity,'server/discover')).status,200)
 assert.equal((await request(identity,'notifications/initialized')).status,202)
 const list=await request(identity,'tools/list')
 assert.equal(list.status,identity==='mock-owner'?200:401)
 if(identity==='mock-owner')assert.deepEqual((await list.json()).result.tools.map(t=>t.name),['read_mou_save','sync_mou_save'])
 const call=await request(identity,'tools/call',{name:'read_mou_save',arguments:{}})
 assert.equal(call.status,identity==='mock-owner'?200:401)
 if(identity==='mock-owner')assert.equal(JSON.parse((await call.json()).result.content[0].text).rev,0)
}
assert.equal(reads,1)
console.log('PASS MCP synthetic discovery/list/call across identities; gateway trust not tested')
