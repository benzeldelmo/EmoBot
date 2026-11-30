import { useRef, useState } from 'react';

// Pick up an element with any pointer (mouse, pen, touch) and let it spring back to where it started.
// Returns the handlers to spread on the element, its inline style, and whether it's being dragged.
export function useDrag({ onDrop } = {}) {
  const start = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const onPointerDown = e => {
    if (e.button !== undefined && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY };
    setDragging(true);
  };
  const onPointerMove = e => {
    if (!start.current) return;
    setOffset({ x: e.clientX - start.current.x, y: e.clientY - start.current.y });
  };
  const end = () => {
    if (!start.current) return;
    start.current = null;
    setDragging(false);
    setOffset({ x: 0, y: 0 });
    onDrop?.();
  };

  const style = {
    transform: `translate(${offset.x}px, ${offset.y}px)`,
    transition: dragging ? 'none' : 'transform .4s cubic-bezier(.3,1.4,.5,1)',
    touchAction: 'none',
    cursor: dragging ? 'grabbing' : 'grab',
  };
  return { dragging, style, handlers: { onPointerDown, onPointerMove, onPointerUp: end, onPointerCancel: end } };
}
