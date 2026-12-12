import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 380;
const H = 480;

function makePlatforms() {
  const plats = [{ x: W / 2 - 36, y: H - 40, w: 72, type: 'green', vx: 0 }];
  for (let i = 1; i < 14; i++) {
    const r = Math.random();
    plats.push({
      x: 20 + Math.random() * (W - 104),
      y: H - 40 - i * 44,
      w: 64,
      type: r < 0.2 ? 'spring' : r < 0.42 ? 'move' : 'green',
      vx: r >= 0.2 && r < 0.42 ? 1.5 : 0,
    });
  }
  return plats;
}

export function DoodleClimberGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    px: W / 2,
    py: H - 70,
    vx: 0,
    vy: -7.5,
    camY: 0,
    plats: makePlatforms(),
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

      if (!paused) {
        if (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft) st.vx = -4.2;
        else if (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight) st.vx = 4.2;
        else st.vx *= Math.pow(0.84, dt);

        st.px += st.vx * dt;
        if (st.px < -12) st.px = W + 12;
        if (st.px > W + 12) st.px = -12;

        st.vy += 0.28 * dt;
        st.py += st.vy * dt;

        if (st.py - st.camY < H * 0.4) {
          const delta = H * 0.4 - (st.py - st.camY);
          st.camY -= delta;
          st.score += Math.floor(delta * 0.6);
          setScore(st.score);
          setHudInfo({ level: Math.floor(st.score / 300) + 1 });
        }

        st.plats.forEach((pl) => {
          if (pl.vx !== 0) {
            pl.x += pl.vx * dt;
            if (pl.x < 10 || pl.x + pl.w > W - 10) pl.vx *= -1;
          }
          if (st.vy > 0 && st.px + 10 > pl.x && st.px - 10 < pl.x + pl.w && st.py + 14 >= pl.y && st.py + 14 <= pl.y + 14) {
            st.vy = pl.type === 'spring' ? -13.2 : -8.8;
            st.fx.burst(st.px, pl.y, pl.type === 'spring' ? '#facc15' : '#4ade80', 8);
            sound.play(pl.type === 'spring' ? 'powerUp' : 'jump');
          }
        });

        while (st.plats[st.plats.length - 1].y > st.camY - 60) {
          const lastY = st.plats[st.plats.length - 1].y;
          const r = Math.random();
          st.plats.push({
            x: 16 + Math.random() * (W - 96),
            y: lastY - (42 + Math.random() * 14),
            w: 64,
            type: r < 0.16 ? 'spring' : r < 0.42 ? 'move' : 'green',
            vx: r >= 0.16 && r < 0.42 ? 1.7 : 0,
          });
        }
        st.plats = st.plats.filter((pl) => pl.y - st.camY < H + 40);

        if (st.py - st.camY > H + 25) {
          st.ended = true;
          sound.play('hit');
          onGameOver(st.score, 'Fell below the notebook!');
        }
      }

      // Graph-paper notebook backdrop
      ctx.fillStyle = '#fefce8';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 20) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

      st.plats.forEach((pl) => {
        const y = pl.y - st.camY;
        ctx.fillStyle = pl.type === 'move' ? '#38bdf8' : '#22c55e';
        ctx.fillRect(pl.x, y, pl.w, 11);
        ctx.strokeStyle = '#14532d';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(pl.x, y, pl.w, 11);
        if (pl.type === 'spring') {
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(pl.x + pl.w / 2 - 7, y - 6, 14, 6);
        }
      });

      // Doodle Jumper Sprite
      const py = st.py - st.camY;
      ctx.fillStyle = '#84cc16';
      ctx.fillRect(st.px - 11, py - 12, 22, 22);
      ctx.fillRect(st.px + 8, py - 8, 8, 5); // snout
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(st.px - 4, py - 8, 3, 3);
      ctx.fillRect(st.px + 2, py - 8, 3, 3);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(st.px - 9, py + 10, 5, 5);
      ctx.fillRect(st.px + 4, py + 10, 5, 5);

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
