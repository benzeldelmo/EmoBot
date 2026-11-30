import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDrag, DRAG_SLOP } from './useDrag.js';

// A press that barely moves is a click (so click / double-click reach the robot); past the slop it's a drag.
test('small wobble is still a click', () => {
  assert.equal(DRAG_SLOP, 4);
  assert.equal(isDrag(0, 0), false);
  assert.equal(isDrag(3, 2), false);
});
test('moving past the slop starts a drag', () => {
  assert.equal(isDrag(4, 0), true);
  assert.equal(isDrag(-3, -3), true);
});
