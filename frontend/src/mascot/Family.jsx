import React, { useEffect, useState } from 'react';
import Mascot from './Mascot.jsx';
import { BOTS } from '../prefs.js';
import { prefersReducedMotion } from './useGaze.js';
import { useDrag } from './useDrag.js';

// The four EmoBots standing together. Now and then two neighbours look at each other,
// or one waves while its neighbour looks curious. The Blue bot can be picked up and dropped.
export default function Family({ size = 96 }) {
  const [moment, setMoment] = useState(null); // { a, b, kind: 'look' | 'wave', seq }
  const [drop, setDrop] = useState(0);
  const drag = useDrag({ onDrop: () => setDrop(d => d + 1) });

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    let t1 = 0;
    let t2 = 0;
    const next = () => {
      t1 = setTimeout(() => {
        const a = Math.floor(Math.random() * (BOTS.length - 1));
        setMoment(m => ({ a, b: a + 1, kind: Math.random() < 0.5 ? 'look' : 'wave', seq: (m?.seq ?? 0) + 1 }));
        t2 = setTimeout(() => { setMoment(m => (m ? { ...m, kind: null } : m)); next(); }, 1300);
      }, 8000 + Math.random() * 6000);
    };
    next();
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  return (
    <div className="family" aria-hidden="true">
      {BOTS.map((bot, i) => {
        const inMoment = moment?.kind && (i === moment.a || i === moment.b);
        const lookAt = inMoment && moment.kind === 'look' ? (i === moment.a ? 'right' : 'left') : null;
        const waving = inMoment && moment.kind === 'wave' && i === moment.a;
        const curious = inMoment && moment.kind === 'wave' && i === moment.b;
        const blue = bot === 'blue';
        return (
          <span key={bot} className={`family-bot ${blue ? 'is-draggable' : ''} ${blue && drag.dragging ? 'is-dragging' : ''}`} style={blue ? drag.style : undefined} {...(blue ? drag.handlers : {})}>
            <Mascot
              color={bot}
              size={size}
              lookAt={lookAt}
              mood={blue && drag.dragging ? 'excited' : waving ? 'happy' : curious ? 'curious' : 'neutral'}
              action={blue && drop ? 'jump' : waving ? 'wave' : null}
              seq={blue ? drop : moment?.seq ?? 0}
            />
          </span>
        );
      })}
    </div>
  );
}
