// Keyboard focus helpers for dialogs.

// Index of the next focusable element, wrapping at both ends. current = -1 means focus is outside.
export function nextFocus(count, current, back) {
  if (current < 0) return back ? count - 1 : 0;
  return (current + (back ? -1 : 1) + count) % count;
}

const FOCUSABLE = 'button:not([disabled]):not([tabindex="-1"]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

// Keep Tab / Shift+Tab inside `container` (call from a keydown handler).
export function trapTab(e, container) {
  if (e.key !== 'Tab' || !container) return;
  const items = [...container.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null);
  if (!items.length) return;
  const i = items.indexOf(document.activeElement);
  const atEdge = i === -1 || (e.shiftKey ? i === 0 : i === items.length - 1);
  if (!atEdge) return; // let the browser move focus normally inside the dialog
  e.preventDefault();
  items[nextFocus(items.length, i, e.shiftKey)].focus();
}
