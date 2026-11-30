import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDrag, DRAG_SLOP, swipeStep, SWIPE_MIN } from './useDrag.js';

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

// Swipe on the Meet stage: left = next EmoBot, right = previous; short or mostly-vertical moves don't count.
test('swipe direction picks next or previous', () => {
  assert.equal(SWIPE_MIN, 48);
  assert.equal(swipeStep(-60, 5), 1);
  assert.equal(swipeStep(70, -10), -1);
});
test('short or vertical moves are not swipes', () => {
  assert.equal(swipeStep(-30, 0), 0);
  assert.equal(swipeStep(-60, 80), 0);
});
