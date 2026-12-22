import test from 'node:test';import assert from 'node:assert';
import {achievements,exportBackup} from './n07.mjs';
test('ach',()=>assert.equal(achievements({done:10,streak:7,exp:1000}).length,3));
test('exp',()=>assert.ok(exportBackup({}).includes('MOU-BACKUP')));
