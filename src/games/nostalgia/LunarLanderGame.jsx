import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 540;
const H = 360;

function makeStage(level) {
  const padW = Math.max(54, 92 - (level - 1) * 10);
  const padX = 110 + Math.random() * (W - 220 - padW);
  const padY = H - 36;
  return {
    level,
    ship: { x: 90 + Math.random() * (W - 180), y: 52, vx: (Math.random() - 0.5) * 0.8, vy: 0, angle: 0, fuel: 100 },
    pad: { x: padX, y: padY, w: padW },
    stars: Array.from({ length: 45 }, () => ({ x: Math.random() * W, y: Math.random() * (H - 80), s: Math.random() * 2 + 1 })),
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  };
}

export function LunarLanderGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef(makeStage(1));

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

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      const s = st.ship;
      const thrusting = !paused && (keysRef.current.ArrowUp || keysRef.current.w || keysRef.current[' '] || keysRef.current.touchThrust) && s.fuel > 0;
      const rotL = !paused && (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft);
      const rotR = !paused && (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight);

      if (!paused) {
        if (rotL) s.angle -= 0.05 * dt;
        if (rotR) s.angle += 0.05 * dt;

        if (thrusting) {
          s.vx += Math.sin(s.angle) * 0.085 * dt;
          s.vy -= Math.cos(s.angle) * 0.095 * dt;
          s.fuel = Math.max(0, s.fuel - 0.25 * dt);
        }
        s.vy += 0.036 * dt; // lunar gravity
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        if (s.x < 14) { s.x = 14; s.vx = 0; }
        if (s.x > W - 14) { s.x = W - 14; s.vx = 0; }

        if (s.y + 14 >= st.pad.y) {
          const onPad = s.x >= st.pad.x + 8 && s.x <= st.pad.x + st.pad.w - 8;
          const safeSpeed = Math.abs(s.vy) < 1.85 && Math.abs(s.vx) < 1.25 && Math.abs(s.angle) < 0.32;
          if (onPad && safeSpeed) {
            const pts = 200 + Math.round(s.fuel * 2);
            const total = st.score + pts;
            const nextLvl = st.level + 1;
            const next = makeStage(nextLvl);
            next.score = total;
            stateRef.current = next;
            setScore(total);
            setHudInfo({ level: nextLvl });
            sound.play('levelUp');
            return;
          } else {
            st.ended = true;
            st.fx.burst(s.x, s.y, '#ef4444', 24);
            sound.play('hit');
            onGameOver(st.score, onPad ? 'Landed too fast or tilted!' : 'Missed the landing pad!');
            return;
          }
        }
      }

      // Deep space backdrop
      ctx.fillStyle = '#030712';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      st.stars.forEach((star) => ctx.fillRect(star.x, star.y, star.s, star.s));

      // Moon craters & ridge
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, H - 36, W, 36);
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, H - 36, W, 5);

      // Glowing Landing Pad
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(st.pad.x, st.pad.y - 3, st.pad.w, 6);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(st.pad.x, st.pad.y - 8, 6, 8);
      ctx.fillRect(st.pad.x + st.pad.w - 6, st.pad.y - 8, 6, 8);

      // Lunar Module Sprite
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      if (thrusting) {
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(-5, 11);
        ctx.lineTo(0, 22 + Math.random() * 8);
        ctx.lineTo(5, 11);
        ctx.closePath();
        ctx.fill();
      }
      // Landing legs
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-7, 6); ctx.lineTo(-12, 14);
      ctx.moveTo(7, 6); ctx.lineTo(12, 14);
      ctx.stroke();
      // Gold descent stage + silver cabin
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-9, 2, 18, 7);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-7, -10, 14, 12);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-4, -7, 8, 5);
      ctx.restore();

      // Fuel & Speed HUD
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 12px "Courier New", monospace';
      ctx.fillText(`FUEL`, 14, 22);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(54, 12, 100, 10);
      ctx.fillStyle = s.fuel > 25 ? '#22c55e' : '#ef4444';
      ctx.fillRect(54, 12, s.fuel, 10);
      ctx.fillStyle = Math.abs(s.vy) < 1.85 ? '#4ade80' : '#ef4444';
      ctx.fillText(`V-SPD: ${s.vy.toFixed(1)}`, W - 110, 22);

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  const setTouch = (k, v) => { keysRef.current[k] = v; };

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => setTouch('touchLeft', true)} onPointerUp={() => setTouch('touchLeft', false)} onPointerLeave={() => setTouch('touchLeft', false)}>ROT L</button>
          <button className="touch-btn wide" onPointerDown={() => setTouch('touchThrust', true)} onPointerUp={() => setTouch('touchThrust', false)} onPointerLeave={() => setTouch('touchThrust', false)}>THRUST</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>ROT R</button>
        </div>
      </div>
    </div>
  );
}
