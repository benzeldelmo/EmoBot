import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextFocus } from './focus.js';

test('Tab wraps from the last element to the first', () => assert.equal(nextFocus(3, 2, false), 0));
test('Shift+Tab wraps from the first element to the last', () => assert.equal(nextFocus(3, 0, true), 2));
test('focus outside the dialog enters at the start, or the end going back', () => {
  assert.equal(nextFocus(3, -1, false), 0);
  assert.equal(nextFocus(3, -1, true), 2);
});
test('moves one step inside', () => assert.equal(nextFocus(3, 1, false), 2));
