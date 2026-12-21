import test from 'node:test';import assert from 'node:assert';
import {a11yIssues,scrub} from './a11y_scrub.mjs';
test('a11y',()=>assert.equal(a11yIssues([{tag:'button'},{tag:'img'}]).length,2));
test('a11y ok',()=>assert.equal(a11yIssues([{tag:'button',label:'保存',width:48}]).length,0));
test('scrub',()=>{assert.ok(!scrub('mail a@b.com token=abc').includes('a@b.com'));assert.ok(!scrub('token=abc').includes('abc'));});
