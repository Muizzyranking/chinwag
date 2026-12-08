import assert from 'node:assert';
import test from 'node:test';
import { startupQueue } from '../src/shared/startup';

test('the first tab loads now and the rest wait', () => {
  const apps = [
    { id: 'a', enabled: true, sleep: false },
    { id: 'b', enabled: true, sleep: false },
    { id: 'c', enabled: true, sleep: true },
    { id: 'd', enabled: false, sleep: false },
  ];
  assert.deepEqual(startupQueue(apps, 'a'), { now: ['a'], later: ['b'] });
  assert.deepEqual(startupQueue(apps, 'b'), { now: ['b'], later: ['a'] });
  // The tab being shown loads even when it is set to sleep.
  assert.deepEqual(startupQueue(apps, 'c'), { now: ['c'], later: ['a', 'b'] });
  assert.deepEqual(startupQueue(apps, undefined), { now: ['a'], later: ['b'] });
  assert.deepEqual(startupQueue([{ id: 'x', enabled: false, sleep: false }], undefined), { now: [], later: [] });
});
