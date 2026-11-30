import { test } from 'node:test';
import assert from 'node:assert/strict';
import { launchTimeline, canLaunch } from './launch.js';

test('full launch: swap behind the smoke at 1.1 s, clear by 1.7 s', () => {
  assert.deepEqual(launchTimeline(false), { swapAt: 1100, endAt: 1700 });
});
test('reduced motion: a quick fade', () => {
  assert.deepEqual(launchTimeline(true), { swapAt: 100, endAt: 200 });
});
test('only one launch at a time', () => {
  assert.equal(canLaunch('idle'), true);
  assert.equal(canLaunch('running'), false);
});
