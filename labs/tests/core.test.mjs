import test from 'node:test';
import assert from 'node:assert/strict';
import { createRegistry } from '../modules/core/index.mjs';

test('local module registration and lookup', () => {
  const r = createRegistry();
  r.register({ id: 'M00', name: 'Foundation' });
  assert.deepEqual(r.list(), [{ id: 'M00', name: 'Foundation' }]);
  assert.equal(r.get('M00').name, 'Foundation');
  assert.equal(r.get('M01'), undefined);
});
test('invalid and duplicate descriptors are rejected', () => {
  const r = createRegistry();
  assert.throws(() => r.register(null), TypeError);
  assert.throws(() => r.register({ id: 'wrong', name: 'A' }), TypeError);
  assert.throws(() => r.register({ id: 'M00', name: ' ' }), TypeError);
  r.register({ id: 'M00', name: 'A' });
  assert.throws(() => r.register({ id: 'M00', name: 'B' }), /Duplicate/);
});
test('registries and metadata are isolated', () => {
  const a = createRegistry(), b = createRegistry();
  const input = { id: 'M00', name: 'A' };
  a.register(input);
  input.name = 'B';
  assert.equal(a.get('M00').name, 'A');
  assert.throws(() => { a.get('M00').name = 'C'; }, TypeError);
  assert.deepEqual(b.list(), []);
});
