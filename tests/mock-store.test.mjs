import test from 'node:test';
import assert from 'node:assert/strict';
import { createMockStore } from '../adapters/mock/memory-store.mjs';
import { mockRecords } from '../mocks/records.mjs';

test('synthetic CRUD and reset', () => {
  const s = createMockStore(mockRecords);
  assert.equal(s.list().length, 2);
  s.put({ id: 'mock-new', label: '虚构' });
  assert.equal(s.get('mock-new').label, '虚构');
  s.put({ id: 'mock-new', label: '虚构更新' });
  assert.equal(s.get('mock-new').label, '虚构更新');
  assert.equal(s.remove('mock-new'), true);
  assert.equal(s.remove('mock-new'), false);
  s.remove(mockRecords[0].id);
  s.reset();
  assert.deepEqual(s.list(), mockRecords);
});
test('instances and returned records cannot contaminate fixtures', () => {
  const seed = [{ id: 'mock-a', label: 'synthetic' }];
  const a = createMockStore(seed), b = createMockStore(seed);
  seed[0].label = 'changed';
  a.get('mock-a').label = 'changed';
  a.list()[0].label = 'changed';
  assert.equal(a.get('mock-a').label, 'synthetic');
  const record = { id: 'mock-new', label: 'sample' };
  a.put(record);
  record.label = 'changed';
  assert.equal(a.get('mock-new').label, 'sample');
  assert.equal(b.get('mock-new'), undefined);
  a.reset();
  assert.deepEqual(a.list(), b.list());
});
test('non-mock keys are rejected without real save access', () => {
  const s = createMockStore();
  for (const id of ['SAVE SLOT 001', '001', 'real-example', '', null]) {
    assert.throws(() => s.get(id), TypeError);
    assert.throws(() => s.remove(id), TypeError);
    assert.throws(() => s.put({ id, label: 'synthetic' }), TypeError);
  }
  assert.deepEqual(s.list(), []);
});
test('invalid shape, labels and duplicate fixtures are rejected', () => {
  assert.throws(() => createMockStore(null), TypeError);
  assert.throws(() => createMockStore([mockRecords[0], mockRecords[0]]), TypeError);
  const s = createMockStore();
  for (const item of [null, {}, { id: 'mock-a', label: '' },
    { id: 'mock-a', label: 'synthetic', extra: true }]) {
    assert.throws(() => s.put(item), TypeError);
  }
});
