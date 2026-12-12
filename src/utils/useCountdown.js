import { useEffect, useRef, useState } from 'react';

// 1-second countdown that keeps ticking regardless of how often the game re-renders.
// (Effects that list score/level in their deps restart the interval on every answer,
// which froze the clock for fast players.) onExpire always sees the latest closure.
export function useCountdown(initialSeconds, paused, onExpire) {
  const [timeLeft, setTimeLeft] = useState(initialSeconds);
  const expireRef = useRef(onExpire);
  const firedRef = useRef(false);
  expireRef.current = onExpire;

  useEffect(() => {
    if (paused) return undefined;
    const t = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [paused]);

  useEffect(() => {
    if (timeLeft > 0) {
      firedRef.current = false;
      return;
    }
    if (!firedRef.current) {
      firedRef.current = true;
      expireRef.current?.();
    }
  }, [timeLeft]);

  return [timeLeft, setTimeLeft];
}
