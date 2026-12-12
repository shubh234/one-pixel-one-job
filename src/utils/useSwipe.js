import { useRef } from 'react';

// Pointer-based swipe detection for canvases/boards. Returns props to spread on the element.
// onSwipe receives (dx, dy) as a unit direction: (1,0) right, (-1,0) left, (0,1) down, (0,-1) up.
export function useSwipe(onSwipe, minDist = 22) {
  const start = useRef(null);
  const cb = useRef(onSwipe);
  cb.current = onSwipe;
  return {
    onPointerDown: (e) => {
      start.current = { x: e.clientX, y: e.clientY, fired: false };
    },
    onPointerMove: (e) => {
      const s = start.current;
      if (!s || s.fired) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < minDist) return;
      s.fired = true;
      if (Math.abs(dx) > Math.abs(dy)) cb.current(Math.sign(dx), 0);
      else cb.current(0, Math.sign(dy));
      // allow chaining swipes without lifting the finger
      start.current = { x: e.clientX, y: e.clientY, fired: false };
    },
    onPointerUp: () => { start.current = null; },
    onPointerCancel: () => { start.current = null; },
    style: { touchAction: 'none' },
  };
}
