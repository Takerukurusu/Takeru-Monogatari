import test from 'node:test';import assert from 'node:assert';
import {conflicts,perfBudget} from './sync_perf.mjs';
test('conflict',()=>assert.equal(conflicts({a:{rev:1,data:1}},{a:{rev:2,data:2}}).length,1));
test('no conflict same',()=>assert.equal(conflicts({a:{rev:1,data:1}},{a:{rev:1,data:1}}).length,0));
test('perf',()=>{assert.ok(perfBudget({jsKB:530,cssKB:44,imgKB:2000}).ok);assert.ok(!perfBudget({jsKB:900,cssKB:44,imgKB:1}).ok);});
