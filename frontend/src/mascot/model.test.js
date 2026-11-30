import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLORS, VARIANTS, EXPRESSIONS, ACTIONS, EYE_SHAPES, POSES, gazeTarget, headTilt, nextBlinkDelay } from './model.js';

test('four colours, trim is the exact Google colour', () => {
  assert.deepEqual(Object.keys(COLORS).sort(), ['blue', 'green', 'red', 'yellow']);
  assert.equal(COLORS.blue.trim, '#4285F4');
  assert.equal(COLORS.red.trim, '#EA4335');
  assert.equal(COLORS.yellow.trim, '#FBBC05');
  assert.equal(COLORS.green.trim, '#34A853');
  for (const c of Object.values(COLORS)) for (const k of ['body', 'rim', 'trim', 'foot']) assert.match(c[k], /^#[0-9A-F]{6}$/i);
});

test('variants', () => assert.deepEqual(VARIANTS, ['full', 'head', 'compact', 'icon']));

test('all 17 expressions exist with a known eye shape', () => {
  const names = ['neutral', 'happy', 'thinking', 'focused', 'confused', 'worried', 'excited', 'celebrating', 'sleepy', 'surprised', 'sad', 'frustrated', 'curious', 'talking', 'loading', 'playful', 'determined'];
  assert.deepEqual(Object.keys(EXPRESSIONS).sort(), [...names].sort());
  for (const n of names) {
    assert.ok(EYE_SHAPES.includes(EXPRESSIONS[n].eyes), `${n} eyes`);
    assert.equal(typeof EXPRESSIONS[n].tilt, 'number', `${n} tilt`);
  }
});

test('all 15 actions exist with a positive duration', () => {
  const names = ['wave', 'walk', 'jump', 'bounce', 'point-left', 'point-right', 'point-up', 'point-down', 'peek', 'sit', 'sleep', 'wake', 'present', 'celebrate', 'fly'];
  assert.deepEqual(Object.keys(ACTIONS).sort(), [...names].sort());
  for (const n of names) assert.ok(ACTIONS[n].ms > 0, n);
});

test('gaze is centred without a pointer (touch ended)', () => {
  assert.deepEqual(gazeTarget({ x: 0, y: 0 }, null, 4), { dx: 0, dy: 0 });
});

test('gaze is clamped to max travel toward the pointer', () => {
  const g = gazeTarget({ x: 0, y: 0 }, { x: 100, y: 0 }, 4);
  assert.ok(Math.abs(g.dx - 4) < 1e-9);
  assert.equal(g.dy, 0);
  const near = gazeTarget({ x: 0, y: 0 }, { x: 1, y: 1 }, 4);
  assert.ok(Math.hypot(near.dx, near.dy) <= 4);
  assert.ok(near.dx > 0 && near.dy > 0 && Math.abs(near.dx - near.dy) < 1e-9);
});

test('head tilt stays within ±6 degrees', () => {
  for (const p of [{ x: 5000, y: 0 }, { x: -5000, y: 10 }, { x: 0, y: -5000 }]) {
    const t = headTilt({ x: 0, y: 0 }, p);
    assert.ok(Math.abs(t) <= 6, String(t));
  }
  assert.equal(headTilt({ x: 0, y: 0 }, null), 0);
});

test('blink delay is a single value in range, sometimes a double blink', () => {
  assert.deepEqual(nextBlinkDelay(() => 0), { delay: 2000, double: true });
  const late = nextBlinkDelay(() => 0.999);
  assert.ok(late.delay <= 6000 && late.delay >= 2000);
  assert.equal(late.double, false);
});

test('v2 faces: wink and smirk, used by playful and determined', () => {
  assert.ok(EYE_SHAPES.includes('wink'));
  assert.ok(EYE_SHAPES.includes('smirk'));
  assert.equal(EXPRESSIONS.playful.eyes, 'wink');
  assert.equal(EXPRESSIONS.determined.eyes, 'smirk');
});

test('arm poses', () => {
  assert.deepEqual(POSES, ['rest', 'wave', 'cheer', 'point-left', 'point-right', 'point-up', 'point-down', 'hold', 'cross', 'fly']);
});

test('every action uses a known arm pose', () => {
  for (const [name, a] of Object.entries(ACTIONS)) assert.ok(POSES.includes(a.arms), `${name}: ${a.arms}`);
  assert.equal(ACTIONS.wave.arms, 'wave');
  assert.equal(ACTIONS.bounce.arms, 'rest');
  assert.equal(ACTIONS.celebrate.arms, 'cheer');
  assert.equal(ACTIONS.present.arms, 'hold');
  assert.equal(ACTIONS.fly.arms, 'fly');
});
