import test from 'node:test';
import assert from 'node:assert/strict';
import {isOwner, channelsReady} from '../modules/privacy/identity.mjs';
import {publishVerified} from '../modules/privacy/checkpoint.mjs';

test('Owner and both channels must be verified independently', () => {
  for (const v of [undefined, '', null, '  ', false]) assert.equal(isOwner(v, v), false);
  assert.equal(channelsReady('mock-a', 'mock-b', 'mock-a'), false);
  assert.equal(channelsReady('mock-a', 'mock-a', 'mock-b'), false);
  assert.equal(channelsReady('mock-a', 'mock-a', 'mock-a'), true);
});

const sample = [{id:'mock-1', n:1}];
for (const mode of ['ok', 'missing', 'changed', 'write error', 'read error', 'empty key']) {
  test('Checkpoint readback / ' + mode, async () => {
    let index = 'previous', value;
    const adapter = {
      async write(data) {
        if (mode === 'write error') throw new Error(mode);
        value = data;
        return mode === 'empty key' ? '' : 'mock-next';
      },
      async read(key) {
        assert.equal(key, 'mock-next');
        if (mode === 'read error') throw new Error(mode);
        if (mode === 'missing') return null;
        if (mode === 'changed') value[0].n++;
        return value;
      },
      matches: (a,b) => JSON.stringify(a) === JSON.stringify(b),
      publish(key) { index = key; return key; }
    };
    if (mode === 'ok') assert.equal(await publishVerified(sample, adapter), 'mock-next');
    else await assert.rejects(publishVerified(sample, adapter));
    assert.equal(index, mode === 'ok' ? 'mock-next' : 'previous');
    assert.equal(sample[0].n, 1);
  });
}
