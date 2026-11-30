import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { colorOf } from './data.js';

const css = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');

// Custom properties declared in the block that starts with `selector {` at the start of a line.
function block(selector) {
  const start = css.search(new RegExp(`^${selector.replace(/[[\]"]/g, '\\$&')} \\{`, 'm'));
  assert.ok(start >= 0, `missing block ${selector}`);
  const body = css.slice(start, css.indexOf('\n}', start));
  return Object.fromEntries([...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
}
const light = block(':root');
const dark = { ...light, ...block(':root[data-theme="dark"]') };

const lum = hex => {
  const n = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map(i => parseInt(n.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

test('Google palette tokens are exact', () => {
  assert.equal(light['--g-blue'], '#4285F4');
  assert.equal(light['--g-red'], '#EA4335');
  assert.equal(light['--g-yellow'], '#FBBC05');
  assert.equal(light['--g-green'], '#34A853');
});

for (const [name, t] of [['light', light], ['dark', dark]]) {
  test(`${name}: text contrast meets AA`, () => {
    assert.ok(contrast(t['--ink'], t['--surface']) >= 7, '--ink');
    assert.ok(contrast(t['--muted'], t['--surface']) >= 4.5, '--muted');
    for (const c of ['blue', 'red', 'yellow', 'green']) {
      const v = t[`--g-${c}-ink`];
      assert.ok(v, `--g-${c}-ink defined`);
      assert.ok(contrast(v, t['--surface']) >= 4.5, `--g-${c}-ink on surface: ${contrast(v, t['--surface']).toFixed(2)}`);
    }
  });
}

test('white text on the primary button meets AA', () => {
  assert.ok(contrast('#FFFFFF', light['--accent']) >= 4.5, contrast('#FFFFFF', light['--accent']).toFixed(2));
});

test('Gantt block labels meet AA', () => {
  for (let i = 1; i <= 6; i++) {
    const { bg, ink } = colorOf(`P${i}`);
    assert.ok(contrast(ink, bg) >= 4.5, `P${i}: ${ink} on ${bg} = ${contrast(ink, bg).toFixed(2)}`);
  }
});
