// Store-layer simulation with mock D1/R2. Synthetic data only.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import vm from 'node:vm'
const src=readFileSync('sites-v23/app/store.ts','utf8')
const take=re=>{const m=src.match(re);if(!m)throw Error('pattern '+re);return m[0]}
const code=[
 take(/async function putSnapshot\([\s\S]*?\n\}/),
 take(/async function getSnapshot\([\s\S]*?\n\}/),
 take(/export async function checkpoint\([\s\S]*?\n\}/),
 take(/export async function verifyDay\([\s\S]*?\n\}/),
].join('\n').replaceAll('export ','')
function makeWorld(){
 const objects=new Map(),rows=new Map()
 const env={BUCKET:{
  async head(k){return objects.has(k)?{}:null},
  async put(k,v){objects.set(k,v)},
  async get(k){return objects.has(k)?{json:async()=>JSON.parse(objects.get(k))}:null},
 }}
 const db={
  select:()=>({from:()=>({where:()=>({get:async()=>rows.get('owner|2000-01-01')??null})})}),
  insert:()=>({values:v=>({onConflictDoNothing:async()=>{const k=v.owner+'|'+v.day;if(!rows.has(k))rows.set(k,v)}})}),
 }
 const hash=async v=>{let h=0;const s=JSON.stringify(v);for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return 'h'+h}
 const ctx={env,getDb:()=>db,backups:{rev:1,owner:2,day:3},eq:()=>0,and:()=>0,hash,tokyo:()=>'2000-01-01',effective:l=>l}
 const api=vm.runInNewContext(stripTypeScriptTypes(code)+'\n;({checkpoint,verifyDay})',ctx,{timeout:5000})
 return {api,objects,rows}
}
const log=[{task:{id:'mock-a',status:2,kind:0,section:0},stamp:'2000-01-01T12:00:00Z',award:30}]
// Healthy checkpoint then verify.
{const {api}=makeWorld();assert.equal(await api.checkpoint('owner',log),'2000-01-01')
 assert.equal((await api.verifyDay('owner','2000-01-01')).length,1)
 // Second checkpoint same day keeps first backup.
 assert.equal(await api.checkpoint('owner',[]),'2000-01-01')
 assert.equal((await api.verifyDay('owner','2000-01-01')).length,1)}
// Corrupt object behind existing record must fail verification (H1).
{const {api,objects}=makeWorld();await api.checkpoint('owner',log)
 const key=[...objects.keys()][0];objects.set(key,'[{"task":{"id":"Bad ID"},"stamp":"x"}]')
 await assert.rejects(()=>api.verifyDay('owner','2000-01-01'),/storage/)
 await assert.rejects(()=>api.checkpoint('owner',log),/storage/)}
// Missing object fails.
{const {api,objects}=makeWorld();await api.checkpoint('owner',log);objects.clear()
 await assert.rejects(()=>api.verifyDay('owner','2000-01-01'),/storage/)}
// Concurrent checkpoint: both succeed, one winner verified.
{const {api,rows}=makeWorld()
 const [a,b]=await Promise.all([api.checkpoint('owner',log),api.checkpoint('owner',log)])
 assert.equal(a,'2000-01-01');assert.equal(b,'2000-01-01');assert.equal(rows.size,1)}
console.log('PASS store mock (checkpoint, verifyDay corrupt/missing, concurrency)')
