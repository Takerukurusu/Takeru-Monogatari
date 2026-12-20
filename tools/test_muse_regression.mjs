// Muse regression checks. Synthetic data only; static guards plus pure-function runs.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(p,'utf8')
const store=read('sites-v23/app/store.ts')
const api=read('sites-v23/app/api/route.ts')
const media=read('sites-v23/app/media/route.ts')
const data=read('sites-v23/app/data.ts')
const css=read('labs/modules/ui/rpg.css')

// Backup verification is semantic, not only structural.
assert.ok(store.includes('awards.includes(e.award)'),'verifyDay checks award values')
// Recovery is not locked out by a corrupt daily backup.
assert.ok(store.includes('const beforeSnapshotKey=await putSnapshot(owner,effective(log))')&&store.includes('snapshotKey:await putSnapshot(owner,snap),beforeSnapshotKey'),'recover fallback snapshot')
// Import award eligibility matches write() and sp is verified.
assert.ok(store.includes('t.kind===7||t.arch||recurring(t)'),'import award eligibility')
assert.ok(store.includes('result.sp!==data.sp'),'import sp check')
// API malformed JSON is handled inside try with no-store errors.
assert.ok(api.indexOf('await r.json()')>api.indexOf('try{'),'api json parse inside try')
assert.ok(api.includes('"Cache-Control":"no-store"'),'api error no-store')
// Media upload pre-checks declared length and minimum size.
assert.ok(media.includes('content-length'),'media content-length precheck')
assert.ok(media.includes('b.length<3'),'media minimum size')
// Restore seed index is cached across calls.
assert.ok(data.includes('cache.seedSource!==seed'),'restore seed cache')
// M01.1 mobile adaptation.
for(const needle of ['min-height:48px','max-width:360px','prefers-reduced-motion','safe-area-inset-bottom'])
 assert.ok(css.includes(needle),'css '+needle)

console.log('PASS muse regression guards (backup semantics, recovery fallback, import, api, media, performance cache, mobile css)')

// Round 2 guards.
const mcp=read('sites-v23/app/mcp/route.ts')
assert.ok(mcp.indexOf('tools/list')>mcp.indexOf('ownerOnly'),'mcp tools/list requires owner')
const photo=read('sites-v23/app/vehicle-photo/route.ts')
assert.ok(!photo.includes('?inline'),'vehicle photo not inlined in bundle')
assert.ok(photo.includes('env.BUCKET'),'vehicle photo from object storage')
const readState=read('sites-v23/app/read-state.ts')
assert.ok(readState.includes('awards.includes(e.award)'),'mergeRead award validation')
const portable=read('sites-v23/app/portable.ts')
assert.ok((portable.match(/fetch\("\/media"/g)||[]).length>=2,'portable upload retry')
const rpg=read('labs/modules/ui/rpg.mjs')
for(const needle of ['skeleton','offline','virtualList'])assert.ok(rpg.includes(needle),'labs '+needle)
console.log('PASS muse regression round 2 (mcp auth, photo storage, mergeRead, portable retry, labs prototypes)')

// Behavioral checks for mergeRead (synthetic rows only).
const {mergeRead,validDays,coverage}=await import('../sites-v23/app/read-state.ts')
const row=(id,award=0)=>({task:{id},stamp:'2000-01-01T12:00:00Z',award})
assert.equal(mergeRead([row('a')],1,{after:1,delta:[row('b',30)]}).length,2)
assert.throws(()=>mergeRead([row('a')],1,{after:1,delta:[row('b',999)]}),/award/)
assert.throws(()=>mergeRead([row('a')],1,{after:2,delta:[]}),/offset/)
assert.throws(()=>mergeRead([row('a')],0,[row('Bad ID')]),/event/)
assert.equal(validDays([{day:'2000-01-01',rev:3}]),true)
assert.equal(validDays([{day:'x',rev:3}]),false)
assert.equal(coverage(3,{day:'2000-01-01',rev:3}),'equal')
console.log('PASS muse regression behavioral (mergeRead, validDays, coverage)')
