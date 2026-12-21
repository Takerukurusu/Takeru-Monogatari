import test from 'node:test';import assert from 'node:assert';
import {seriesByMonth,normalize,shortcutAction} from './chart_shortcuts.mjs';
test('series',()=>assert.deepEqual(seriesByMonth([{date:'2026-12-01',amount:5},{date:'2026-12-02',amount:7}],'amount'),[{month:'2026-12',value:12}]));
test('normalize',()=>assert.equal(normalize([{month:'a',value:10}])[0].ratio,1));
test('shortcut',()=>assert.equal(shortcutAction('q'),'quick-ledger'));
