import test from 'node:test';import assert from 'node:assert';
import {validateImport,migrationPath} from './import_migrate.mjs';
test('valid',()=>assert.deepEqual(validateImport({version:'v27',events:[{id:'a'}]}),[]));
test('invalid',()=>assert.ok(validateImport({}).length>=2));
test('migrate',()=>{assert.deepEqual(migrationPath('v26','v28',{v26:'v27',v27:'v28'}),['v26','v27','v28']);assert.equal(migrationPath('v26','v99',{}),null);});
