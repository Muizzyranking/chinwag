import assert from 'node:assert';
import test from 'node:test';
import { hungButtons, hungChoice } from '../src/shared/recovery';

test('a frozen page offers recovery that fits the layout', () => {
  assert.deepEqual(hungButtons(true), ['Wait', 'Reload', 'Sleep tab']);
  assert.deepEqual(hungButtons(false), ['Wait', 'Reload']);
  assert.equal(hungChoice(0, true), 'wait');
  assert.equal(hungChoice(1, true), 'reload');
  assert.equal(hungChoice(2, true), 'sleep');
  assert.equal(hungChoice(2, false), 'wait');
});
