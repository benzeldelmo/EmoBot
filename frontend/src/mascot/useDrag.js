import { useRef, useState } from 'react';

// Pixels a press may wobble and still count as a click.
export const DRAG_SLOP = 4;
export const isDrag = (dx, dy) => Math.hypot(dx, dy) >= DRAG_SLOP;

// Horizontal swipe: -1 previous, 1 next, 0 not a swipe (too short, or more vertical than horizontal).
export const SWIPE_MIN = 48;
export const swipeStep = (dx, dy) => (Math.abs(dx) < SWIPE_MIN || Math.abs(dy) > Math.abs(dx) ? 0 : dx < 0 ? 1 : -1);

// Pick up an element with any pointer (mouse, pen, touch) and let it spring back to where it started.
// The pointer is captured only once the press turns into a drag, so plain clicks and double-clicks
// still reach the element underneath. Returns the handlers to spread on the element, its style, and dragging.
export function useDrag({ onDrop, onSwipe } = {}) {
  const start = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const onPointerDown = e => {
    if (e.button !== undefined && e.button !== 0) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
  };
  const onPointerMove = e => {
    const s = start.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.moved) {
      if (!isDrag(dx, dy)) return;
      s.moved = true;
      e.currentTarget.setPointerCapture?.(s.id);
      setDragging(true);
    }
    setOffset({ x: dx, y: dy });
  };
  const end = e => {
    const s = start.current;
    start.current = null;
    if (!s?.moved) return; // it was a click: leave it to onClick / onDoubleClick
    setDragging(false);
    setOffset({ x: 0, y: 0 });
    const step = onSwipe && e?.clientX !== undefined ? swipeStep(e.clientX - s.x, e.clientY - s.y) : 0;
    if (step) onSwipe(step); else onDrop?.();
  };

  const style = {
    transform: `translate(${offset.x}px, ${offset.y}px)`,
    transition: dragging ? 'none' : 'transform .4s cubic-bezier(.3,1.4,.5,1)',
    touchAction: 'none',
    cursor: dragging ? 'grabbing' : 'grab',
  };
  return { dragging, style, handlers: { onPointerDown, onPointerMove, onPointerUp: end, onPointerCancel: end } };
}
