import test from 'node:test';import assert from 'node:assert';
import {searchAll,dueSoon} from './n05.mjs';
test('search',()=>assert.equal(searchAll([{t:'车库'}],'车').length,1));
test('due',()=>assert.equal(dueSoon([{due:'2026-12-22'}],'2026-12-21').length,1));
