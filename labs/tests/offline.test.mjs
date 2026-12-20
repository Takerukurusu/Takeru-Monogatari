import test from 'node:test';
import assert from 'node:assert/strict';
import {createQueue} from '../modules/offline/queue.mjs';
test('offline queue flushes FIFO',async()=>{
 const seen=[];const q=createQueue({send:async op=>seen.push(op)});
 q.enqueue('a');q.enqueue('b');
 assert.equal(await q.flush(),2);assert.deepEqual(seen,['a','b']);assert.equal(q.size(),0);
});
test('offline queue keeps head on failure and caps retries',async()=>{
 const q=createQueue({send:async()=>{throw Error('down')},maxRetry:1});
 q.enqueue('x');
 assert.equal(await q.flush(),0);assert.equal(q.size(),1);
 await assert.rejects(()=>q.flush(),/queue-blocked/);
});
