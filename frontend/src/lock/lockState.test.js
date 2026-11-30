import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initial, next, POSES, countdown } from './lockState.js';

test('six poses, one picture each', () => {
  assert.deepEqual(Object.keys(POSES).sort(), ['curious', 'denied', 'guarding', 'privacy', 'unlocked', 'verifying']);
});

test('idle bots stay quiet, so the bubble never repeats the description', () => {
  assert.equal(initial.say, '');
  const back = next(next(initial, { type: 'focus' }), { type: 'blur', empty: true });
  assert.equal(back.say, '');
});

test('focus makes the team curious; leaving an empty field goes back to guarding', () => {
  let s = next(initial, { type: 'focus' });
  assert.equal(s.pose, 'curious');
  assert.equal(s.say, 'Hmm... are you one of us?');
  s = next(s, { type: 'blur', empty: true });
  assert.equal(s.pose, 'guarding');
});

test('revealing the password makes them look away, hiding brings back curious', () => {
  let s = next(next(initial, { type: 'focus' }), { type: 'reveal', shown: true });
  assert.equal(s.pose, 'privacy');
  assert.equal(s.say, "We won't peek!");
  s = next(s, { type: 'reveal', shown: false });
  assert.equal(s.pose, 'curious');
});

test('verify, fail, then typing again returns to curious (privacy if still revealed)', () => {
  let s = next(next(initial, { type: 'focus' }), { type: 'submit' });
  assert.equal(s.pose, 'verifying');
  assert.equal(s.busy, true);
  assert.equal(next(s, { type: 'submit' }), s, 'no double submit while verifying');
  s = next(s, { type: 'fail' });
  assert.equal(s.pose, 'denied');
  assert.equal(s.say, "Nice try! That's not the team password.");
  assert.equal(s.busy, false);
  assert.equal(next(s, { type: 'type' }).pose, 'curious');
  assert.equal(next({ ...s, revealed: true }, { type: 'type' }).pose, 'privacy');
});

test('success and launch both unlock, and stay unlocked', () => {
  const ok = next(next(initial, { type: 'submit' }), { type: 'success' });
  assert.equal(ok.pose, 'unlocked');
  assert.equal(ok.say, "You're in! Welcome back, teammate.");
  assert.equal(next(ok, { type: 'focus' }).pose, 'unlocked');
  const live = next(initial, { type: 'launched' });
  assert.equal(live.say, "We're live! Ready to learn?");
});

test('unknown events change nothing', () => assert.equal(next(initial, { type: 'nope' }), initial));

test('countdown splits time and never goes negative', () => {
  assert.deepEqual(countdown(((1 * 24 + 2) * 60 + 3) * 60_000 + 4000), { days: 1, hours: 2, minutes: 3, seconds: 4 });
  assert.deepEqual(countdown(-5000), { days: 0, hours: 0, minutes: 0, seconds: 0 });
  assert.deepEqual(countdown(999), { days: 0, hours: 0, minutes: 0, seconds: 0 });
});
