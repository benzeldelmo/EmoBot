import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react';
import Mascot from './Mascot.jsx';
import { BOTS } from '../prefs.js';
import { BOT_ALGO, algorithms } from '../data.js';
import { BOT_INFO } from './BotPicker.jsx';
import { useDrag } from './useDrag.js';

const PLAYS = [
  { label: 'Wave', mood: 'happy', action: 'bounce' },
  { label: 'Jump', mood: 'excited', action: 'jump' },
  { label: 'Dance', mood: 'celebrating', action: 'celebrate' },
  { label: 'Think', mood: 'thinking', action: null },
  { label: 'Sleep', mood: 'sleepy', action: 'sleep' },
];

// Meet the EmoBots: each one runs an algorithm. Swipe (or use the arrows / dots) to change bot,
// tap to play, then jump into the simulator with that bot's algorithm.
export default function MeetStage({ bot, onBot }) {
  const [color, setColor] = useState(bot);
  const [play, setPlay] = useState({ mood: 'happy', action: null, seq: 0 });
  const go = (mood, action) => setPlay(p => ({ mood, action, seq: p.seq + 1 }));
  const pick = c => { setColor(c); go('happy', 'bounce'); };
  const shift = step => pick(BOTS[(BOTS.indexOf(color) + step + BOTS.length) % BOTS.length]);
  const drag = useDrag({ onDrop: () => go('excited', 'jump'), onSwipe: shift });
  const algo = algorithms.find(a => a.id === BOT_ALGO[color]);

  useEffect(() => { setColor(bot); }, [bot]);

  // Tap = bounce, double tap = dance (timed: the first tap re-renders the bot, so the browser never pairs them).
  const lastTap = useRef(0);
  const onTap = () => {
    const now = performance.now();
    const double = now - lastTap.current < 400;
    lastTap.current = double ? 0 : now;
    if (double) go('celebrating', 'celebrate'); else go('happy', 'bounce');
  };
  const onDotKey = e => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = BOTS[(BOTS.indexOf(color) + step + BOTS.length) % BOTS.length];
    pick(next);
    e.currentTarget.querySelector(`[data-color="${next}"]`)?.focus();
  };
  const simulate = () => { onBot(color); window.location.hash = '#app'; };

  return (
    <section className="section meet" id="meet" aria-labelledby="meet-title">
      <h2 id="meet-title" data-reveal>Meet the EmoBots</h2>
      <p className="meet-sub" data-reveal>One EmoBot for each algorithm. Swipe to switch, tap to play.</p>
      <div className={`meet-card tone-${color}`} data-reveal>
        <div className="meet-stage">
          <button type="button" className="meet-arrow prev" aria-label="Previous EmoBot" onClick={() => shift(-1)}><ChevronLeft size={22} /></button>
          <span className={`meet-bot ${drag.dragging ? 'is-dragging' : ''}`} style={{ ...drag.style, touchAction: 'pan-y' }} {...drag.handlers}>
            <Mascot color={color} size={200} mood={drag.dragging ? 'excited' : play.mood} action={play.action} seq={play.seq} onClick={onTap} />
          </span>
          <button type="button" className="meet-arrow next" aria-label="Next EmoBot" onClick={() => shift(1)}><ChevronRight size={22} /></button>
          <div className="meet-dots" role="radiogroup" aria-label="Choose an EmoBot" onKeyDown={onDotKey}>
            {BOTS.map(c => (
              <button
                key={c}
                type="button"
                role="radio"
                data-color={c}
                aria-checked={c === color}
                aria-label={`${BOT_INFO[c].name}, ${algorithms.find(a => a.id === BOT_ALGO[c]).short}`}
                tabIndex={c === color ? 0 : -1}
                className={`meet-dot sw-${c} ${c === color ? 'on' : ''}`}
                onClick={() => pick(c)}
              ><span aria-hidden="true" /></button>
            ))}
          </div>
        </div>
        <div className="meet-info" aria-live="polite">
          <p className="meet-name">{BOT_INFO[color].name}</p>
          <h3>{algo.name} <span>{algo.short}</span></h3>
          <p className="meet-detail">{algo.detail}</p>
          <div className="plays" aria-label="Play with this EmoBot">
            {PLAYS.map(p => (
              <button key={p.label} type="button" className="btn btn-outline btn-pill" onClick={() => go(p.mood, p.action)}>{p.label}</button>
            ))}
          </div>
          <button type="button" className="btn btn-primary btn-pill btn-lg meet-go" onClick={simulate}>
            Simulate {algo.short} with {BOT_INFO[color].name} <Play size={18} aria-hidden="true" />
          </button>
          <p className="meet-hint" aria-hidden="true"><span className="hint-mouse">Drag sideways or use the arrows to switch · click to play, double-click to dance</span><span className="hint-touch">Swipe to switch · tap to play, double-tap to dance</span></p>
        </div>
      </div>
    </section>
  );
}
