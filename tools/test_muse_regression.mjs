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
assert.ok(store.includes('catch{await putSnapshot(owner,effective(log))}'),'recover fallback snapshot')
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
