import test from 'node:test';import assert from 'node:assert';
import {focusSessions,dailyPlan} from './n02.mjs';
test('focus',()=>assert.equal(focusSessions(60)[0].min,25));
test('plan',()=>assert.equal(dailyPlan([{priority:1},{priority:9}])[0].priority,9));
