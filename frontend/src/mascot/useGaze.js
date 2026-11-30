import { useEffect, useState } from 'react';

export const prefersReducedMotion = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// One shared pointer listener for every robot on the page, throttled to one update per frame.
const subscribers = new Set();
let pointer = null;
let frame = 0;
let touchTimer = 0;

const publish = () => { frame = 0; subscribers.forEach(fn => fn(pointer)); };
const schedule = () => { if (!frame) frame = requestAnimationFrame(publish); };

function onMove(e) {
  clearTimeout(touchTimer);
  pointer = { x: e.clientX, y: e.clientY };
  schedule();
}
function onUp(e) {
  // Touch has no hover: after the finger lifts, eyes drift back to centre.
  if (e.pointerType !== 'mouse') touchTimer = setTimeout(() => { pointer = null; schedule(); }, 1200);
}

export function subscribePointer(fn) {
  if (!subscribers.size) {
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true }); // a touch that becomes a scroll ends here
  }
  subscribers.add(fn);
  fn(pointer);
  return () => {
    subscribers.delete(fn);
    if (!subscribers.size) {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      cancelAnimationFrame(frame);
      frame = 0;
      clearTimeout(touchTimer);
    }
  };
}

// Latest pointer position in viewport coordinates, or null (no pointer yet, touch ended, or tracking off).
export function useGaze(enabled = true) {
  const [p, setP] = useState(null);
  useEffect(() => {
    if (!enabled || prefersReducedMotion()) { setP(null); return undefined; }
    return subscribePointer(setP);
  }, [enabled]);
  return p;
}
