import React from 'react';
import Mascot from './Mascot.jsx';
import { BOTS } from '../prefs.js';

// Fixed puff layout (left %, size in vmin, delay ms) so the smoke looks hand-placed, not random each time.
const PUFFS = [
  [4, 44, 0], [18, 52, 60], [34, 48, 30], [50, 58, 0], [66, 50, 50], [82, 54, 20], [96, 46, 70],
  [10, 40, 160], [28, 46, 200], [44, 42, 140], [60, 48, 220], [76, 44, 180], [90, 42, 240], [52, 64, 120],
];

// "Start simulating": the four EmoBots fly up and out while smoke rises, covers the page swap, then clears.
export default function LaunchTransition({ bot, reduced }) {
  if (reduced) return <div className="launch launch-fade" role="status"><span className="sr-only">Starting EmoBot…</span></div>;
  const order = [bot, ...BOTS.filter(b => b !== bot)];
  return (
    <div className="launch" role="status">
      <span className="sr-only">Starting EmoBot…</span>
      <div className="launch-bots" aria-hidden="true">
        {order.map((b, i) => (
          <span key={b} className="launch-bot" style={{ '--i': i, '--x': `${[50, 24, 76, 38][i]}%` }}>
            <Mascot color={b} size={i === 0 ? 150 : 110} mood={i % 2 ? 'determined' : 'excited'} pose="fly" effect="trail" track={false} />
          </span>
        ))}
      </div>
      <svg className="launch-smoke" aria-hidden="true" preserveAspectRatio="none">
        {PUFFS.map(([x, r, d], i) => (
          <circle key={i} className="puff" cx={`${x}%`} cy="100%" r={`${r}vmin`} style={{ animationDelay: `${d}ms` }} />
        ))}
      </svg>
      <div className="launch-veil" aria-hidden="true" />
    </div>
  );
}
