import { useEffect, useRef } from 'react';

// Window-level keydown listener that always calls the latest handler (no stale closures).
export function useKeyDown(handler) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.activeElement?.tagName === 'INPUT') return;
      ref.current?.(e);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
