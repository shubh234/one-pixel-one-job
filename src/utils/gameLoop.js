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

// Fixed 60 Hz step for games whose physics are written "per frame".
// On 120/144 Hz screens the step runs ~every other frame; on slow devices it catches up
// (capped) — so the game plays at the same speed everywhere without rewriting its maths.
export function startFixedStepLoop(stepFn, hz = 60) {
  const stepMs = 1000 / hz;
  let raf = 0;
  let last = performance.now();
  let acc = stepMs; // draw immediately on the first frame
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    acc += Math.min(250, now - last);
    last = now;
    let steps = 0;
    while (acc >= stepMs && steps < 4) {
      stepFn(now);
      acc -= stepMs;
      steps += 1;
    }
    if (steps === 4) acc = 0;
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
