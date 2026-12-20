import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('M01.1 uses the five approved HUD tokens',()=>{
  const read = p => readFileSync(new URL('../modules/ui/'+p,import.meta.url),'utf8');
  const block=read('tokens.css').match(/\.tm6-scope\.tm6-rpg\s*\{([^}]+)\}/)[1];
  const expected={bg:'#07152E',surface:'#102342',gold:'#E6BD62','gold-light':'#F5D78A','line-gold':'#806337'};
  for(const [key,value] of Object.entries(expected)){
    const values=[...block.matchAll(new RegExp('--tm6-'+key+':\\s*([^;]+);','g'))];
    assert.deepEqual(values.map(m=>m[1]),[value]);
  }
  assert.doesNotMatch(block+read('rpg.css'),/#(?:09182f|122542|a88950|f5d784|fff0b8)/i);
});
