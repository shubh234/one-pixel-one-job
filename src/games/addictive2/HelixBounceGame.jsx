import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 400;
const H = 460;

function makeRing(y, idx) {
  const gapAngle = Math.random() * Math.PI * 2;
  const dangerAngle = (gapAngle + 1.8 + Math.random() * 2.2) % (Math.PI * 2);
  return {
    y,
    gapStart: gapAngle,
    gapSize: 0.95,
    dangerStart: dangerAngle,
    dangerSize: idx > 1 ? 0.85 : 0,
    passed: false,
  };
}

export function HelixBounceGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    rot: 0,
    ballY: 110,
    vy: 0,
    camY: 0,
    streak: 0,
    rings: Array.from({ length: 12 }, (_, i) => makeRing(190 + i * 90, i)),
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  useEffect(() => {
    const down = (e) => { keysRef.current[e.key] = true; };
    const up = (e) => { keysRef.current[e.key] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const norm = (a) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const inArc = (ang, start, size) => {
      const diff = norm(ang - start);
      return diff >= 0 && diff <= size;
    };

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        if (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft) st.rot -= 0.055 * dt;
        if (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight) st.rot += 0.055 * dt;

        st.vy = Math.min(8.5, st.vy + 0.28 * dt);
        st.ballY += st.vy * dt;
        if (st.ballY - st.camY > 150) st.camY = st.ballY - 150;

        for (const r of st.rings) {
          if (!r.passed && st.ballY > r.y + 8) {
            r.passed = true;
            st.streak += 1;
            st.score += 20 * st.streak;
            setScore(st.score);
            setHudInfo({ level: Math.floor(st.score / 200) + 1 });
            sound.play('collect');
          }

          if (!r.passed && st.vy > 0 && st.ballY + 10 >= r.y && st.ballY - 10 <= r.y + 12) {
            // Ball sits at front-center angle Math.PI / 2 relative to tower rotation
            const hitAngle = norm(Math.PI / 2 - st.rot);
            if (inArc(hitAngle, r.gapStart, r.gapSize)) {
              // Falling through gap!
            } else if (st.streak >= 2) {
              // Smash through!
              r.passed = true;
              st.vy = -5.6;
              st.streak = 0;
              st.fx.burst(W / 2, r.y - st.camY, '#facc15', 18);
              sound.play('score');
            } else if (r.dangerSize > 0 && inArc(hitAngle, r.dangerStart, r.dangerSize)) {
              st.ended = true;
              st.fx.burst(W / 2, r.y - st.camY, '#ef4444', 22);
              sound.play('hit');
              onGameOver(st.score, 'Bounced on a red hazard tile!');
              return;
            } else {
              st.ballY = r.y - 10;
              st.vy = -5.8;
              st.streak = 0;
              sound.play('jump');
            }
          }
        }

        while (st.rings[st.rings.length - 1].y < st.camY + H + 200) {
          const last = st.rings[st.rings.length - 1];
          st.rings.push(makeRing(last.y + 90, st.rings.length));
        }
        st.rings = st.rings.filter((r) => r.y - st.camY > -80);
      }

      // Gradient sky + central 3D tower column
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(1, '#312e81');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = '#475569';
      ctx.fillRect(W / 2 - 26, 0, 52, H);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(W / 2 - 14, 0, 14, H);

      // Rings rendered as flattened 3D ellipses
      for (const r of st.rings) {
        const sy = r.y - st.camY;
        if (sy < -30 || sy > H + 30) continue;
        for (let seg = 0; seg < 24; seg++) {
          const a0 = (seg / 24) * Math.PI * 2;
          const worldA = st.rot + a0;
          if (inArc(a0, r.gapStart, r.gapSize)) continue;
          const isDanger = r.dangerSize > 0 && inArc(a0, r.dangerStart, r.dangerSize);
          ctx.fillStyle = isDanger ? '#ef4444' : r.passed ? '#64748b' : '#38bdf8';
          const x = W / 2 + Math.cos(worldA) * 95;
          const y = sy + Math.sin(worldA) * 20;
          ctx.fillRect(x - 14, y - 5, 28, 11);
        }
      }

      // Glowing bouncy ball
      const by = st.ballY - st.camY;
      ctx.fillStyle = st.streak >= 2 ? '#facc15' : '#f43f5e';
      ctx.beginPath();
      ctx.arc(W / 2, by, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(W / 2 - 3, by - 3, 3.5, 0, Math.PI * 2);
      ctx.fill();

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  const setTouch = (k, v) => { keysRef.current[k] = v; };

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn wide" onPointerDown={() => setTouch('touchLeft', true)} onPointerUp={() => setTouch('touchLeft', false)} onPointerLeave={() => setTouch('touchLeft', false)}>ROTATE LEFT</button>
          <button className="touch-btn wide" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>ROTATE RIGHT</button>
        </div>
      </div>
    </div>
  );
}
