import React, { useEffect, useRef, useState } from 'react';
import Mascot from './Mascot.jsx';
import { BOTS } from '../prefs.js';
import { useDrag } from './useDrag.js';

const SWATCH = { blue: 'Blue', red: 'Red', yellow: 'Yellow', green: 'Green' };
const PLAYS = [
  { label: 'Wave', mood: 'happy', action: 'wave' },
  { label: 'Jump', mood: 'excited', action: 'jump' },
  { label: 'Dance', mood: 'celebrating', action: 'celebrate' },
  { label: 'Think', mood: 'thinking', action: null },
  { label: 'Sleep', mood: 'sleepy', action: 'sleep' },
];

// One big EmoBot to play with: recolour it, make it move, drag it, and keep it as your companion.
export default function MeetStage({ bot, onBot }) {
  const [color, setColor] = useState(bot);
  const [play, setPlay] = useState({ mood: 'happy', action: null, seq: 0 });
  const [saved, setSaved] = useState(false);
  const go = (mood, action) => setPlay(p => ({ mood, action, seq: p.seq + 1 }));
  const pick = c => { setColor(c); go('happy', 'bounce'); };
  // Swipe left/right on the stage to change EmoBot; a plain tap plays with it.
  const drag = useDrag({
    onDrop: () => go('excited', 'jump'),
    onSwipe: step => pick(BOTS[(BOTS.indexOf(color) + step + BOTS.length) % BOTS.length]),
  });
  // Double-click from click timing: the first click's bounce re-renders the robot, so the browser never pairs the clicks.
  const lastClick = useRef(0);
  const onBotClick = () => {
    const now = performance.now();
    const double = now - lastClick.current < 400;
    lastClick.current = double ? 0 : now;
    if (double) go('celebrating', 'celebrate'); else go('happy', 'bounce');
  };

  useEffect(() => { setColor(bot); }, [bot]);
  useEffect(() => {
    if (!saved) return undefined;
    const t = setTimeout(() => setSaved(false), 2000);
    return () => clearTimeout(t);
  }, [saved]);

  const onSwatchKey = e => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = BOTS[(BOTS.indexOf(color) + step + BOTS.length) % BOTS.length];
    pick(next);
    e.currentTarget.querySelector(`[data-color="${next}"]`)?.focus();
  };
  const mine = color === bot;
  const keep = () => { if (mine && !saved) return; onBot(color); setSaved(true); go('happy', 'jump'); };

  return (
    <section className="section meet" id="meet" aria-labelledby="meet-title">
      <h2 id="meet-title" data-reveal>Meet the EmoBots</h2>
      <p className="meet-sub" data-reveal>Swipe to change EmoBot, tap to play. Your pick follows you into the simulator.</p>
      <div className={`meet-card tone-${color}`} data-reveal>
        <div className="meet-stage">
          <span className={`meet-bot ${drag.dragging ? 'is-dragging' : ''}`} style={{ ...drag.style, touchAction: 'pan-y' }} {...drag.handlers}>
            <Mascot
              color={color}
              size={210}
              mood={drag.dragging ? 'excited' : play.mood}
              action={play.action}
              seq={play.seq}
              onClick={onBotClick}
            />
          </span>
        </div>
        <div className="meet-controls">
          <p className="meet-label" id="meet-colour">Colour</p>
          <div className="swatches" role="radiogroup" aria-labelledby="meet-colour" onKeyDown={onSwatchKey}>
            {BOTS.map(c => (
              <button
                key={c}
                type="button"
                role="radio"
                data-color={c}
                aria-checked={c === color}
                tabIndex={c === color ? 0 : -1}
                className={`swatch sw-${c} ${c === color ? 'on' : ''}`}
                onClick={() => pick(c)}
              >
                <span aria-hidden="true" />{SWATCH[c]}
              </button>
            ))}
          </div>
          <p className="meet-label">Make it</p>
          <div className="plays">
            {PLAYS.map(p => (
              <button key={p.label} type="button" className="btn btn-outline btn-pill" onClick={() => go(p.mood, p.action)}>{p.label}</button>
            ))}
          </div>
          <button type="button" className="btn btn-primary btn-pill btn-lg meet-keep" onClick={keep} aria-disabled={mine && !saved}>
            {saved ? 'Saved as your EmoBot' : mine ? 'This is your EmoBot' : `Make ${SWATCH[color]} Bot my EmoBot`}
          </button>
          <p className="sr-only" role="status">{saved ? `${SWATCH[color]} Bot is now your EmoBot.` : ''}</p>
          <p className="meet-hint" aria-hidden="true"><span className="hint-mouse">Swipe or drag sideways to change EmoBot · click to play, double-click to dance</span><span className="hint-touch">Swipe to change EmoBot · tap to play, double-tap to dance</span></p>
        </div>
      </div>
    </section>
  );
}
