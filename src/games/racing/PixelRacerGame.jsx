import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { drawSkyBackdrop, ParticleFX } from '../../utils/canvasFX';

const W = 480;
const H = 360;
const HORIZON_Y = 148;

export function PixelRacerGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    px: 0, // -1..1 road pos
    scroll: 0,
    rivals: [
      { x: -0.45, z: 0.2, color: '#38bdf8' },
      { x: 0.45, z: 0.65, color: '#22c55e' },
    ],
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

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      const speed = Math.min(0.025, 0.012 + st.score / 50000);
      if (!paused) {
        if (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft) st.px -= 0.035 * dt;
        if (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight) st.px += 0.035 * dt;
        st.px = Math.max(-0.92, Math.min(0.92, st.px));

        st.scroll += speed * 45 * dt;
        st.score += 0.35 * dt;
        setScore(Math.floor(st.score));
        setHudInfo({ level: Math.floor(st.score / 250) + 1 });

        st.rivals.forEach((r) => {
          r.z += speed * dt;
          if (r.z > 1) {
            r.z = 0.05;
            r.x = (Math.random() - 0.5) * 1.3;
          }
          if (r.z > 0.86 && r.z < 0.96 && Math.abs(r.x - st.px) < 0.28) {
            st.ended = true;
            st.fx.burst(W / 2 + st.px * 130, H - 52, '#ef4444', 24);
            sound.play('hit');
            onGameOver(Math.floor(st.score), 'Collided on the Grand Prix straight!');
          }
        });
      }

      // Sunset sky & horizon
      drawSkyBackdrop(ctx, W, HORIZON_Y, '#1e1b4b', '#f97316');
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(W / 2, HORIZON_Y - 12, 34, Math.PI, 0); ctx.fill();

      // Perspective striped grass + road
      for (let y = HORIZON_Y; y < H; y += 6) {
        const t = (y - HORIZON_Y) / (H - HORIZON_Y);
        const stripe = Math.floor(t * 10 + st.scroll) % 2 === 0;
        ctx.fillStyle = stripe ? '#16a34a' : '#15803d';
        ctx.fillRect(0, y, W, 6);
        const rw = 40 + t * 290;
        ctx.fillStyle = stripe ? '#334155' : '#475569';
        ctx.fillRect(W / 2 - rw / 2, y, rw, 6);
        ctx.fillStyle = stripe ? '#ef4444' : '#ffffff';
        ctx.fillRect(W / 2 - rw / 2 - 6, y, 6, 6);
        ctx.fillRect(W / 2 + rw / 2, y, 6, 6);
      }

      // Rival cars scaled by Z
      st.rivals.forEach((r) => {
        const y = HORIZON_Y + r.z * (H - HORIZON_Y);
        const rw = 40 + r.z * 290;
        const rx = W / 2 + r.x * (rw * 0.42);
        const sc = 0.25 + r.z * 0.85;
        ctx.fillStyle = r.color;
        ctx.fillRect(rx - 18 * sc, y - 20 * sc, 36 * sc, 24 * sc);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(rx - 12 * sc, y - 16 * sc, 24 * sc, 8 * sc);
      });

      // Player F1 Car
      const carX = W / 2 + st.px * 135;
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(carX - 24, H - 54, 48, 26);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(carX - 18, H - 62, 36, 12);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(carX - 30, H - 48, 8, 18);
      ctx.fillRect(carX + 22, H - 48, 8, 18);

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  const setTouch = (k, v) => { keysRef.current[k] = v; };

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn wide" onPointerDown={() => setTouch('touchLeft', true)} onPointerUp={() => setTouch('touchLeft', false)} onPointerLeave={() => setTouch('touchLeft', false)}>LEFT</button>
          <button className="touch-btn wide" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>RIGHT</button>
        </div>
      </div>
    </div>
  );
}
