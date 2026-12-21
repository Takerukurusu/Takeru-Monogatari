import test from 'node:test';import assert from 'node:assert';
import {goalProgress,heatmap,weeklySummary} from './n01.mjs';
test('goal',()=>assert.equal(goalProgress({current:50,target:100}),0.5));
test('heat',()=>assert.equal(heatmap(['2026-12-21','2026-12-21'],2026)['2026-12-21'],2));
test('weekly',()=>assert.ok(Object.values(weeklySummary([{date:'2026-12-21',award:80}]))[0]===80));
