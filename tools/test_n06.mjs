import test from 'node:test';import assert from 'node:assert';
import {monthGrid,quickEntry} from './n06.mjs';
test('grid',()=>assert.ok(monthGrid(2026,12).includes(31)));
test('entry',()=>assert.equal(quickEntry(500,'food').amount,500));
