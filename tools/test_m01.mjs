import test from 'node:test';import assert from 'node:assert';
import {search,toCSV,themeTokens} from './search_export.mjs';
test('search',()=>assert.equal(search([{t:'加油'},{t:'吃饭'}],'加').length,1));
test('csv',()=>assert.ok(toCSV([{a:1}],['a']).includes('"1"')));
test('theme',()=>assert.equal(themeTokens('night').gold,'#E6BD62'));
