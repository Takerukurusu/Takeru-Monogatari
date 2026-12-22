import test from 'node:test';import assert from 'node:assert';
import {NotifyQueue,nextBackup,i18nGaps} from './notify_i18n.mjs';
test('queue dedup',()=>{const q=new NotifyQueue();assert.ok(q.push('a','x'));assert.ok(!q.push('a','x'));assert.equal(q.drain().length,1);});
test('backup',()=>assert.equal(nextBackup('2026-12-21T00:00:00Z'),'2026-12-22T00:00:00.000Z'));
test('i18n',()=>assert.deepEqual(i18nGaps({zh:{a:'1'},ja:{}}).ja,['a']));
