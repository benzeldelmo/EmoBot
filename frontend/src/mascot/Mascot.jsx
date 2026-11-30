import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { COLORS, EXPRESSIONS, ACTIONS, POSES, gazeTarget, headTilt, nextBlinkDelay } from './model.js';
import { useGaze, prefersReducedMotion } from './useGaze.js';
import './mascot.css';

const OUTLINE = '#202124';
const SCREEN = '#202124';
// Eye centres in SVG units; the face never moves between expressions, only these shapes change.
const EYE_L = 82;
const EYE_R = 118;
const EYE_Y = 92;
const MAX_TRAVEL = 5;
const VIEWBOX = { full: '0 0 200 220', compact: '0 0 200 220', head: '12 10 176 166', icon: '12 10 176 166' };

function Eye({ shape, cx }) {
  const cy = EYE_Y;
  const line = { fill: 'none', stroke: '#fff', strokeWidth: 5, strokeLinecap: 'round' };
  switch (shape) {
    case 'arc-up': return <path d={`M${cx - 10} ${cy + 5} Q${cx} ${cy - 11} ${cx + 10} ${cy + 5}`} {...line} />;
    case 'arc-down': return <path d={`M${cx - 10} ${cy - 4} Q${cx} ${cy + 10} ${cx + 10} ${cy - 4}`} {...line} />;
    case 'half': return <rect x={cx - 6} y={cy - 1} width="12" height="9" rx="4.5" fill="#fff" />;
    case 'wide': return <rect x={cx - 7} y={cy - 12} width="14" height="24" rx="7" fill="#fff" />;
    case 'dot': return <circle cx={cx} cy={cy} r="5.5" fill="#fff" />;
    case 'closed': return <path d={`M${cx - 8} ${cy + 2} H${cx + 8}`} {...line} />;
    case 'wink': return cx < 100
      ? <path d={`M${cx - 7} ${cy - 8} L${cx + 6} ${cy} L${cx - 7} ${cy + 8}`} {...line} strokeLinejoin="round" />
      : <rect x={cx - 5} y={cy - 10} width="10" height="20" rx="5" fill="#fff" />;
    case 'smirk': return cx < 100
      ? <path d={`M${cx - 8} ${cy - 1} L${cx + 7} ${cy - 5} L${cx + 7} ${cy + 6} Q${cx} ${cy + 11} ${cx - 8} ${cy + 6} Z`} fill="#fff" />
      : <path d={`M${cx - 7} ${cy - 5} L${cx + 8} ${cy - 1} L${cx + 8} ${cy + 6} Q${cx} ${cy + 11} ${cx - 7} ${cy + 6} Z`} fill="#fff" />;
    case 'squint': return <path d={cx < 100 ? `M${cx - 9} ${cy - 5} L${cx + 7} ${cy + 1} L${cx - 9} ${cy + 7}` : `M${cx + 9} ${cy - 5} L${cx - 7} ${cy + 1} L${cx + 9} ${cy + 7}`} {...line} strokeLinejoin="round" />;
    default: return <rect x={cx - 5} y={cy - 10} width="10" height="20" rx="5" fill="#fff" />;
  }
}

function Mouth({ shape }) {
  const line = { fill: 'none', stroke: '#fff', strokeWidth: 4, strokeLinecap: 'round' };
  switch (shape) {
    case 'smile': return <path d="M89 112 Q100 122 111 112" {...line} />;
    case 'open': return <path d="M89 110 Q100 128 111 110 Z" fill="#fff" />;
    case 'o': return <ellipse cx="100" cy="116" rx="5" ry="6" {...line} strokeWidth="3.5" />;
    case 'flat': return <path d="M92 116 H108" {...line} />;
    case 'wavy': return <path d="M88 117 q4 -5 8 0 t8 0 t8 0" {...line} strokeWidth="3.5" />;
    case 'frown': return <path d="M89 120 Q100 110 111 120" {...line} />;
    case 'small': return <path d="M96 116 H104" {...line} />;
    case 'talk': return <ellipse className="m-talk" cx="100" cy="115" rx="7" ry="5" fill="#fff" />;
    default: return null;
  }
}

function Fx({ kind }) {
  switch (kind) {
    case 'zzz': return <g className="m-fx m-zzz" fill="#5F6368" fontWeight="800" fontFamily="system-ui, sans-serif"><text x="160" y="40" fontSize="16">z</text><text x="172" y="24" fontSize="22">Z</text></g>;
    case 'sweat': return <path className="m-fx m-sweat" d="M156 46 q8 12 0 16 q-8 -4 0 -16 Z" fill="#8AB4F8" stroke={OUTLINE} strokeWidth="2.5" />;
    case 'sparkle': return <g className="m-fx m-sparkle" fill="#FBBC05" stroke={OUTLINE} strokeWidth="2"><path d="M168 20 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 Z" /><path d="M26 30 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z" /></g>;
    case 'question': return <text className="m-fx m-q" x="160" y="40" fontSize="30" fontWeight="800" fill="#5F6368" fontFamily="system-ui, sans-serif">?</text>;
    case 'exclaim': return <text className="m-fx m-q" x="164" y="40" fontSize="30" fontWeight="800" fill="#EA4335" fontFamily="system-ui, sans-serif">!</text>;
    case 'trail': return <g className="m-fx m-trail" fill="none" strokeLinecap="round"><path d="M18 214 Q60 236 110 226" stroke="var(--m-trim)" strokeWidth="9" opacity=".55" /><path d="M8 196 Q44 216 84 212" stroke="var(--m-trim)" strokeWidth="5" opacity=".35" /></g>;
    case 'dust': return <g className="m-fx m-dust" fill="#E8EAED" stroke="#BDC1C6" strokeWidth="2"><circle cx="54" cy="206" r="11" /><circle cx="40" cy="210" r="7" /><circle cx="146" cy="206" r="11" /><circle cx="160" cy="210" r="7" /></g>;
    case 'smoke': return <g className="m-fx m-smoke" fill="#fff" stroke="#DADCE0" strokeWidth="2"><circle cx="70" cy="214" r="16" /><circle cx="100" cy="222" r="20" /><circle cx="132" cy="214" r="15" /></g>;
    case 'dots': return <g className="m-fx m-dots" fill="#5F6368"><circle cx="150" cy="22" r="4" /><circle cx="163" cy="16" r="4" /><circle cx="176" cy="10" r="4" /></g>;
    default: return null;
  }
}

/**
 * EmoBot. Decorative (aria-hidden); clickable only when a handler is passed.
 * seq: bump it to replay the same action (the controller does this for repeated events).
 */
export default function Mascot({
  color = 'blue', variant = 'full', mood = 'neutral', action = null, seq = 0, pose = null, effect = null,
  track = true, lookAt = null, size = 120, className = '', onClick, onDoubleClick, onPointerEnter, onPointerDown, style,
}) {
  const svg = useRef(null);
  const reduced = useRef(false);
  const pointer = useGaze(track);
  const [gaze, setGaze] = useState({ dx: 0, dy: 0, tilt: 0 });
  const [blink, setBlink] = useState(false);
  const c = COLORS[color] ?? COLORS.blue;
  const expr = EXPRESSIONS[mood] ?? EXPRESSIONS.neutral;
  // An action plays once for its duration, then the robot returns to idle (arms down) until seq or action changes.
  const [done, setDone] = useState(null);
  const playKey = action && ACTIONS[action] ? `${action}-${seq}` : null;
  useEffect(() => {
    if (!playKey) return undefined;
    const t = setTimeout(() => setDone(playKey), ACTIONS[action].ms);
    return () => clearTimeout(t);
  }, [playKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = playKey && done !== playKey ? action : null;
  // Arms: the playing action's pose wins, then the static `pose` prop, else mittens at rest.
  const arms = act ? ACTIONS[act].arms : POSES.includes(pose) ? pose : 'rest';
  const isIcon = variant === 'icon';
  const showFeet = variant === 'full' || variant === 'compact';

  useLayoutEffect(() => { reduced.current = prefersReducedMotion(); }, []);

  // Eyes and head lean toward the pointer. Viewport → SVG units via the element's box.
  useEffect(() => {
    const el = svg.current;
    // lookAt ('left' | 'right') overrides the pointer, e.g. two family bots looking at each other.
    if (lookAt && !reduced.current) { const d = lookAt === 'left' ? -1 : 1; setGaze({ dx: d * MAX_TRAVEL, dy: 0, tilt: d * 5 }); return; }
    if (!el || !pointer) { setGaze({ dx: 0, dy: 0, tilt: 0 }); return; }
    const r = el.getBoundingClientRect();
    const eye = { x: r.left + r.width / 2, y: r.top + r.height * (variant === 'head' || isIcon ? 0.5 : 0.42) };
    const g = gazeTarget(eye, pointer, MAX_TRAVEL * (r.width / 200) || 1);
    const scale = 200 / (r.width || 200);
    setGaze({ dx: g.dx * scale, dy: g.dy * scale, tilt: headTilt(eye, pointer) });
  }, [pointer, variant, isIcon, lookAt]);

  // Natural blinking, one timer at a time; none under reduced motion or with closed-type eyes.
  useEffect(() => {
    if (reduced.current || isIcon || ['half', 'closed', 'arc-up', 'arc-down'].includes(expr.eyes)) return undefined;
    let t1 = 0;
    let t2 = 0;
    const loop = () => {
      const { delay, double } = nextBlinkDelay();
      t1 = setTimeout(() => {
        setBlink(true);
        t2 = setTimeout(() => {
          setBlink(false);
          if (double) t2 = setTimeout(() => { setBlink(true); t2 = setTimeout(() => { setBlink(false); loop(); }, 110); }, 140);
          else loop();
        }, 110);
      }, delay);
    };
    loop();
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [expr.eyes, isIcon]);

  const interactive = !!(onClick || onDoubleClick || onPointerEnter || onPointerDown);
  const vars = { '--m-body': c.body, '--m-rim': c.rim, '--m-trim': c.trim, '--m-foot': c.foot, '--m-tilt': `${expr.tilt + gaze.tilt}deg`, ...style };

  return (
    <svg
      ref={svg}
      className={`mascot m-${variant} ${act ? `act-${act}` : ''} pose-${arms} mood-${mood} ${interactive ? 'm-interactive' : ''} ${className}`}
      viewBox={VIEWBOX[variant] ?? VIEWBOX.full}
      width={size}
      height={size * (showFeet ? 1.1 : 1)}
      style={vars}
      aria-hidden="true"
      focusable="false"
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onPointerEnter={onPointerEnter}
      onPointerDown={onPointerDown}
    >
      {showFeet && <ellipse className="m-shadow" cx="100" cy="211" rx="54" ry="7" fill="rgba(32,33,36,.2)" />}
      <g className="m-bot" key={act ? `${act}-${seq}` : 'idle'}>
        <g className="m-float">
          {showFeet && (
            <g className="m-feet" fill="var(--m-foot)" stroke={OUTLINE} strokeWidth="6">
              <rect className="m-foot-l" x="60" y="164" width="36" height="36" rx="15" />
              <rect className="m-foot-r" x="104" y="164" width="36" height="36" rx="15" />
            </g>
          )}
          <g className="m-head">
            <g className="m-pins" fill="var(--m-body)" stroke={OUTLINE} strokeWidth="6">
              <rect x="60" y="10" width="24" height="36" rx="12" />
              <rect x="88" y="6" width="24" height="40" rx="12" />
              <rect x="116" y="10" width="24" height="36" rx="12" />
              <rect x="12" y="64" width="34" height="26" rx="13" />
              <rect x="12" y="96" width="34" height="26" rx="13" />
              <rect x="154" y="64" width="34" height="26" rx="13" />
              <rect x="154" y="96" width="34" height="26" rx="13" />
            </g>
            <rect x="32" y="32" width="136" height="140" rx="42" fill="var(--m-trim)" stroke={OUTLINE} strokeWidth="6" />
            <rect x="35" y="35" width="130" height="122" rx="39" fill="var(--m-body)" />
            {!isIcon && <path d="M50 70 Q50 48 72 46" fill="none" stroke="var(--m-rim)" strokeWidth="7" strokeLinecap="round" />}
            <rect x="50" y="52" width="100" height="80" rx="24" fill={SCREEN} />
            {!isIcon && <path d="M62 76 Q63 65 74 63" fill="none" stroke="#5F6368" strokeWidth="5" strokeLinecap="round" />}
            {!isIcon && (
              <g stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".95">
                <path d="M118 155 l5 -8" /><path d="M128 155 l5 -8" /><path d="M138 155 l5 -8" />
              </g>
            )}
            <g className={`m-face ${blink ? 'is-blink' : ''}`} key={mood}>
              <g className="m-eyes" transform={`translate(${gaze.dx.toFixed(2)} ${gaze.dy.toFixed(2)})`}>
                <Eye shape={expr.eyes} cx={EYE_L} />
                <Eye shape={expr.eyes} cx={EYE_R} />
              </g>
              {!isIcon && <Mouth shape={expr.mouth} />}
            </g>
          </g>
          {showFeet && (
            <g className="m-arms" fill="var(--m-body)" stroke={OUTLINE} strokeWidth="6">
              <g className="m-arm m-arm-l"><rect x="26" y="110" width="18" height="34" rx="9" /><circle cx="35" cy="148" r="14" /></g>
              <g className="m-arm m-arm-r"><rect x="156" y="110" width="18" height="34" rx="9" /><circle cx="165" cy="148" r="14" /></g>
            </g>
          )}
        </g>
      </g>
      {showFeet && effect && <Fx kind={effect} />}
      {!isIcon && variant !== 'compact' && <Fx kind={expr.fx} />}
    </svg>
  );
}
