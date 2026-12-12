import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { drawSkyBackdrop, ParticleFX } from '../../utils/canvasFX';

const W = 480;
const H = 360;
const HORIZON_Y = 148;

function drawF1Car(ctx, x, y, sc, bodyColor, lean = 0) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  const lx = Math.round(lean * 4 * sc);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(-26 * sc, -2 * sc, 52 * sc, 6 * sc);

  // Rear tires
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-26 * sc, -18 * sc, 10 * sc, 18 * sc);
  ctx.fillRect(16 * sc, -18 * sc, 10 * sc, 18 * sc);
  ctx.fillStyle = '#334155';
  ctx.fillRect(-24 * sc, -14 * sc, 6 * sc, 10 * sc);
  ctx.fillRect(18 * sc, -14 * sc, 6 * sc, 10 * sc);

  // Rear wing
  ctx.fillStyle = bodyColor;
  ctx.fillRect(-22 * sc + lx * 0.3, -24 * sc, 44 * sc, 7 * sc);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(-16 * sc + lx * 0.3, -22 * sc, 32 * sc, 3 * sc);

  // Engine cover & chassis
  ctx.fillStyle = bodyColor;
  ctx.fillRect(-14 * sc + lx * 0.5, -18 * sc, 28 * sc, 14 * sc);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-3 * sc + lx * 0.5, -15 * sc, 6 * sc, 6 * sc); // rain light

  // Cockpit & driver helmet
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-8 * sc + lx * 0.8, -28 * sc, 16 * sc, 8 * sc);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(-5 * sc + lx, -34 * sc, 10 * sc, 8 * sc);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-4 * sc + lx, -32 * sc, 8 * sc, 3 * sc);

  ctx.restore();
}

export function PixelRacerGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    px: 0,
    lean: 0,
    scroll: 0,
    rivals: [
      { x: -0.45, z: 0.25, color: '#38bdf8' },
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

      const speed = Math.min(0.018, 0.0085 + st.score / 65000);
      const curve = Math.sin(st.scroll * 0.08) * 0.45;

      if (!paused) {
        st.lean = 0;
        if (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft) {
          st.px -= 0.028 * dt;
          st.lean = -1;
        }
        if (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight) {
          st.px += 0.028 * dt;
          st.lean = 1;
        }
        st.px = Math.max(-0.92, Math.min(0.92, st.px));

        st.scroll += speed * 38 * dt;
        st.score += 0.35 * dt;
        setScore(Math.floor(st.score));
        setHudInfo({ level: Math.floor(st.score / 250) + 1 });

        st.rivals.forEach((r) => {
          r.z += speed * dt;
          if (r.z > 1) {
            r.z = 0.05;
            r.x = (Math.random() - 0.5) * 1.3;
          }
          if (r.z > 0.86 && r.z < 0.96 && Math.abs(r.x - st.px) < 0.26) {
            st.ended = true;
            st.fx.burst(W / 2 + st.px * 130, H - 52, '#ef4444', 24);
            sound.play('hit');
            onGameOver(Math.floor(st.score), 'Collided on the Grand Prix straight!');
          }
        });
      }

      drawSkyBackdrop(ctx, W, HORIZON_Y, '#1e1b4b', '#f97316');
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(W / 2, HORIZON_Y - 12, 34, Math.PI, 0); ctx.fill();

      // Smooth 2px perspective striped grass + curving road
      const roadH = H - HORIZON_Y;
      for (let y = 0; y < roadH; y += 2) {
        const t = y / roadH;
        const stripe = Math.floor(t * 10 + st.scroll) % 2 === 0;
        const cx = W / 2 + curve * Math.pow(1 - t, 2) * 110;
        ctx.fillStyle = stripe ? '#16a34a' : '#15803d';
        ctx.fillRect(0, HORIZON_Y + y, W, 2);
        const rw = 40 + t * 290;
        ctx.fillStyle = stripe ? '#334155' : '#475569';
        ctx.fillRect(cx - rw / 2, HORIZON_Y + y, rw, 2);
        ctx.fillStyle = stripe ? '#ef4444' : '#ffffff';
        ctx.fillRect(cx - rw / 2 - 6, HORIZON_Y + y, 6, 2);
        ctx.fillRect(cx + rw / 2, HORIZON_Y + y, 6, 2);
        if (stripe) {
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(cx - 2 * t, HORIZON_Y + y, Math.max(1, 4 * t), 2);
        }
      }

      // Rival F1 cars scaled by Z
      st.rivals
        .slice()
        .sort((a, b) => a.z - b.z)
        .forEach((r) => {
          const y = HORIZON_Y + r.z * roadH;
          const cx = W / 2 + curve * Math.pow(1 - r.z, 2) * 110;
          const rw = 40 + r.z * 290;
          const rx = cx + r.x * (rw * 0.42);
          const sc = 0.28 + r.z * 0.85;
          drawF1Car(ctx, rx, y, sc, r.color, 0);
        });

      // Player F1 Car
      const carX = W / 2 + st.px * 135;
      drawF1Car(ctx, carX, H - 22, 1.15, '#ef4444', st.lean);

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
