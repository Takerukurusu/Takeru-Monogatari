import test from 'node:test';import assert from 'node:assert';
import {memo} from './n08.mjs';
test('memo',()=>{let n=0;const f=memo(()=>++n);f('a');assert.equal(f('a'),1);});
