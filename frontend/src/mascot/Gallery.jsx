import React, { useState } from 'react';
import Mascot from './Mascot.jsx';
import { COLORS, VARIANTS, EXPRESSIONS, ACTIONS, POSES } from './model.js';
import { MascotProvider, useMascot } from './MascotProvider.jsx';

const EVENTS = ['algorithm-picked', 'process-added', 'process-removed', 'process-limit', 'invalid-input', 'input-valid', 'run-start', 'run-done', 'run-error', 'idle-gap-seen', 'compare-shown', 'chat-sent', 'chat-typing', 'chat-done', 'chat-failed', 'chat-unclear', 'poke', 'double-poke', 'hover'];

function LiveBot() {
  const { mood, action, seq, emit } = useMascot();
  return (
    <section className="gallery-live">
      <Mascot color="blue" mood={mood} action={action} seq={seq} size={160} onClick={() => emit({ type: 'poke' })} onDoubleClick={() => emit({ type: 'double-poke' })} />
      <div>
        <h2>Live controller</h2>
        <p>Mood: <b>{mood}</b> · Action: <b>{action ?? 'none'}</b> · falls asleep after 60 s idle.</p>
        <div className="gallery-buttons">{EVENTS.map(e => <button key={e} onClick={() => emit({ type: e })}>{e}</button>)}</div>
      </div>
    </section>
  );
}

// Dev-only test page (#mascots): every colour, variant, expression and action.
export default function Gallery() {
  const q = new URLSearchParams(window.location.search); // ?mood=happy&action=wave for screenshots
  const [mood, setMood] = useState(q.get('mood') || 'neutral');
  const [action, setAction] = useState(q.get('action'));
  const [seq, setSeq] = useState(0);
  const play = a => { setAction(a); setSeq(s => s + 1); };

  return (
    <main className="gallery">
      <h1>EmoBot mascot gallery</h1>
      <p>Dev only. Mood: <b>{mood}</b> · Action: <b>{action ?? 'none'}</b>. Turn on reduced motion to check nothing moves on its own.</p>
      <section>
        <h2>Expressions</h2>
        <div className="gallery-buttons">
          {Object.keys(EXPRESSIONS).map(m => <button key={m} className={m === mood ? 'on' : ''} onClick={() => setMood(m)}>{m}</button>)}
        </div>
        <h2>Actions</h2>
        <div className="gallery-buttons">
          {Object.keys(ACTIONS).map(a => <button key={a} onClick={() => play(a)}>{a}</button>)}
          <button onClick={() => setAction(null)}>clear</button>
        </div>
      </section>
      <MascotProvider><LiveBot /></MascotProvider>
      <h2>Poses</h2>
      <div className="gallery-grid">
        {POSES.map((pz, i) => (
          <figure key={pz}>
            <Mascot color={Object.keys(COLORS)[i % 4]} pose={pz} mood={['happy', 'neutral', 'excited'][i % 3]} track={false} size={110} />
            <figcaption>{pz}</figcaption>
          </figure>
        ))}
      </div>
      <h2>Every expression</h2>
      <div className="gallery-grid">
        {Object.keys(EXPRESSIONS).map((m, i) => (
          <figure key={m}>
            <Mascot color={Object.keys(COLORS)[i % 4]} variant="full" mood={m} track={false} size={110} />
            <figcaption>{m}</figcaption>
          </figure>
        ))}
      </div>
      <h2>Colours × variants</h2>
      <div className="gallery-grid">
        {Object.keys(COLORS).map(color => VARIANTS.map(variant => (
          <figure key={`${color}-${variant}`}>
            <Mascot color={color} variant={variant} mood={mood} action={action} seq={seq} size={variant === 'icon' ? 48 : variant === 'compact' ? 64 : 140} onClick={() => play('bounce')} />
            <figcaption>{color} · {variant}</figcaption>
          </figure>
        )))}
      </div>
    </main>
  );
}
