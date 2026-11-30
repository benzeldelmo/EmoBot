import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { decide, validToken, LAUNCH_AT_MS } from './gate.mjs';

const secret = 'k';
const token = exp => `${exp}.${createHmac('sha256', secret).update(`team:${exp}`).digest('hex')}`;
const before = LAUNCH_AT_MS - 1000;
const env = { LAUNCH_GATE: '1', TEAM_SESSION_SECRET: secret };

test('same launch moment as the backend', () => assert.equal(LAUNCH_AT_MS, 1796167800000));

test('tokens signed like the backend are accepted; forged or expired are not', async () => {
  assert.equal(await validToken(token(before + 5000), secret, before), true);
  assert.equal(await validToken(token(before - 1), secret, before), false);
  assert.equal(await validToken(`${before + 5000}.deadbeef`, secret, before), false);
  assert.equal(await validToken('', secret, before), false);
  assert.equal(await validToken(token(before + 5000), '', before), false);
});

test('locked visitors get the lock page for pages, 403 for the app API', async () => {
  assert.equal(await decide({ path: '/', cookie: '', now: before, env }), 'lock');
  assert.equal(await decide({ path: '/index.html', cookie: '', now: before, env }), 'lock');
  assert.equal(await decide({ path: '/assets/index-abc.js', cookie: '', now: before, env }), 'lock');
  assert.equal(await decide({ path: '/api/simulate', cookie: '', now: before, env }), 'deny');
});

test('the lock page and its own files stay reachable', async () => {
  for (const path of ['/lock.html', '/assets/lock-abc.js', '/assets/lock-abc.css', '/brand/lock/team-guarding.webp', '/favicon.svg', '/api/launch-status', '/api/unlock']) {
    assert.equal(await decide({ path, cookie: '', now: before, env }), 'pass', path);
  }
});

test('team cookie, launch time, or gate off let everything through', async () => {
  assert.equal(await decide({ path: '/', cookie: `emobot_team=${token(before + 5000)}`, now: before, env }), 'pass');
  assert.equal(await decide({ path: '/', cookie: '', now: LAUNCH_AT_MS, env }), 'pass');
  assert.equal(await decide({ path: '/', cookie: '', now: before, env: { ...env, LAUNCH_GATE: '' } }), 'pass');
});

test('after launch the lock page sends people home', async () => {
  assert.equal(await decide({ path: '/lock.html', cookie: '', now: LAUNCH_AT_MS, env }), 'home');
});
