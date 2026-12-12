// Normalized 60fps-equivalent delta-time loop so games never run 2x fast on 120Hz/144Hz displays
export function startNormalizedLoop(tickFn) {
  let raf = 0;
  let last = performance.now();

  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const raw = (now - last) / 16.6667;
    last = now;
    const dt = Math.min(2, Math.max(0.2, raw));
    tickFn(dt, now);
  };

  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
