import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {verifyFiles,checkDiff} from './verify_v25.mjs'
const files=['app/page.tsx','app/collection.tsx','app/globals.css','app/history-before.ts','app/history-page.ts','public/mou-sw.js']
test('release blobs and exact icon lock',()=>verifyFiles(fileURLToPath(new URL('../sites-v23/',import.meta.url)),'after'))
test('reject unexpected changes and omissions',()=>{
 checkDiff([],'before');checkDiff([...files],'after')
 assert.throws(()=>checkDiff(files.slice(1),'after'))
 for(const p of ['app/mcp/route.ts','app/owner-identity-check/route.ts','app/store.ts','app/data.ts','app/api/route.ts','package-lock.json','db/schema.ts']){
  assert.throws(()=>checkDiff([...files,p],'after'))
  assert.throws(()=>checkDiff([p],'before'))
 }
})
