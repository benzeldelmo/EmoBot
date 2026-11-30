import React, { useEffect, useState } from 'react';
import Mascot from './Mascot.jsx';
import { useDrag } from './useDrag.js';

// The hero's big overlapping EmoBot group, posed like the owner's samples.
// Hover a bot: it looks curious. Click: it jumps. Blue Bot (front) can be dragged and springs back.
const CAST = [
  { bot: 'yellow', size: 168, pose: 'cheer', mood: 'excited', x: 47, y: 0, z: 1 },
  { bot: 'red', size: 168, pose: 'point-right', mood: 'playful', x: 4, y: 26, z: 2 },
  { bot: 'green', size: 168, pose: 'hold', mood: 'determined', x: 66, y: 24, z: 2, card: true },
  { bot: 'blue', size: 224, pose: 'rest', mood: 'happy', x: 27, y: 38, z: 3, drag: true },
];

function ClusterBot({ cast }) {
  const [react, setReact] = useState({ mood: null, action: null, seq: 0 });
  const drag = useDrag({ onDrop: () => setReact(r => ({ mood: 'excited', action: 'jump', seq: r.seq + 1 })) });
  // Blue waves hello once when the page opens.
  useEffect(() => { if (cast.bot === 'blue') setReact({ mood: null, action: 'wave', seq: 1 }); }, [cast.bot]);
  const poke = () => setReact(r => ({ mood: 'happy', action: 'jump', seq: r.seq + 1 }));
  const hover = e => { if (e.pointerType === 'mouse') setReact(r => ({ mood: 'curious', action: null, seq: r.seq })); };
  const leave = () => setReact(r => ({ ...r, mood: null }));
  const dragProps = cast.drag ? drag.handlers : {};
  return (
    <span
      className={`cluster-bot ${cast.drag ? 'is-draggable' : ''} ${cast.drag && drag.dragging ? 'is-dragging' : ''}`}
      style={{ left: `${cast.x}%`, top: `${cast.y}%`, width: `${(cast.size / 560) * 100}%`, zIndex: cast.drag && drag.dragging ? 9 : cast.z, ...(cast.drag ? drag.style : {}) }}
      onPointerLeave={leave}
      {...dragProps}
    >
      <Mascot
        color={cast.bot}
        size={cast.size}
        pose={cast.pose}
        mood={cast.drag && drag.dragging ? 'excited' : react.mood ?? cast.mood}
        action={react.action}
        seq={react.seq}
        onClick={poke}
        onPointerEnter={hover}
      />
      {cast.card && (
        <span className="cluster-card" aria-hidden="true">
          <i style={{ flexGrow: 5 }} /><i style={{ flexGrow: 3 }} /><i style={{ flexGrow: 1 }} />
        </span>
      )}
    </span>
  );
}

export default function HeroCluster() {
  return (
    <div className="cluster" role="img" aria-label="The four EmoBots: Blue, Red, Yellow and Green">
      <span className="cluster-glow" aria-hidden="true" />
      {CAST.map(c => <ClusterBot key={c.bot} cast={c} />)}
    </div>
  );
}
