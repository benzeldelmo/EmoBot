import React, { useEffect, useState } from 'react';
import Mascot from './Mascot.jsx';
import { BOTS } from '../prefs.js';
import { prefersReducedMotion } from './useGaze.js';

// The other three EmoBots pop in to celebrate, then leave. `play` is a counter: bump it to trigger.
export default function Cameo({ bot, play }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!play || prefersReducedMotion()) return undefined;
    setShow(true);
    const t = setTimeout(() => setShow(false), 1800);
    return () => clearTimeout(t);
  }, [play]);
  if (!show) return null;
  return (
    <div className="cameo" aria-hidden="true">
      {BOTS.filter(b => b !== bot).map((b, i) => (
        <span key={b} style={{ '--i': i }}>
          <Mascot color={b} variant="compact" size={40} mood="celebrating" action="celebrate" seq={play} track={false} />
        </span>
      ))}
    </div>
  );
}
