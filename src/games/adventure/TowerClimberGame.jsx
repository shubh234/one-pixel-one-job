import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 400;
const H = 460;

function makePlats() {
  const arr = [{ x: 40, y: H - 34, w: W - 80, vx: 0 }];
  for (let i = 1; i < 14; i++) {
    arr.push({
      x: 40 + Math.random() * (W - 150),
      y: H - 34 - i * 54,
      w: 84,
      vx: i % 3 === 0 ? 1.5 : 0,
    });
  }
  return arr;
}

export function TowerClimberGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    px: W / 2,
    py: H - 56,
    vx: 0,
    vy: 0,
    onGround: false,
    camY: 0,
    plats: makePlats(),
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  const jump = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    if (st.onGround) {
      st.vy = -10.2;
      st.onGround = false;
      sound.play('jump');
    }
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if ((e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') && !paused) { e.preventDefault(); jump(); }
    };
    const up = (e) => { keysRef.current[e.key] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        if (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft) st.vx = -4.0;
        else if (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight) st.vx = 4.0;
        else st.vx *= Math.pow(0.8, dt);

        st.px = Math.max(24, Math.min(W - 24, st.px + st.vx * dt));
        st.vy += 0.42 * dt;
        st.py += st.vy * dt;
        st.onGround = false;

        st.plats.forEach((pl) => {
          if (pl.vx !== 0) {
            pl.x += pl.vx * dt;
            if (pl.x < 24 || pl.x + pl.w > W - 24) pl.vx *= -1;
          }
          if (st.vy >= 0 && st.px + 10 > pl.x && st.px - 10 < pl.x + pl.w && st.py + 12 >= pl.y && st.py + 12 <= pl.y + 14) {
            st.py = pl.y - 12;
            st.vy = 0;
            st.onGround = true;
          }
        });

        if (st.py - st.camY < H * 0.4) {
          const delta = H * 0.4 - (st.py - st.camY);
          st.camY -= delta;
          st.score += Math.floor(delta * 0.5);
          setScore(st.score);
          setHudInfo({ level: Math.floor(st.score / 250) + 1 });
        }

        while (st.plats[st.plats.length - 1].y > st.camY - 60) {
          const lastY = st.plats[st.plats.length - 1].y;
          st.plats.push({
            x: 34 + Math.random() * (W - 140),
            y: lastY - (52 + Math.random() * 14),
            w: 80,
            vx: Math.random() < 0.35 ? 1.6 : 0,
          });
        }
        st.plats = st.plats.filter((pl) => pl.y - st.camY < H + 40);

        if (st.py - st.camY > H + 25) {
          st.ended = true;
          sound.play('hit');
          onGameOver(st.score, 'Fell down the tower!');
        }
      }

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 0, 20, H);
      ctx.fillRect(W - 20, 0, 20, H);

      st.plats.forEach((pl) => {
        ctx.fillStyle = pl.vx !== 0 ? '#38bdf8' : '#22c55e';
        ctx.fillRect(pl.x, pl.y - st.camY, pl.w, 12);
      });

      const py = st.py - st.camY;
      ctx.fillStyle = '#facc15';
      ctx.fillRect(st.px - 9, py - 12, 18, 24);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(st.px - 5, py - 8, 4, 4);
      ctx.fillRect(st.px + 1, py - 8, 4, 4);
      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  const setTouch = (k, v) => { keysRef.current[k] = v; };

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => setTouch('touchLeft', true)} onPointerUp={() => setTouch('touchLeft', false)} onPointerLeave={() => setTouch('touchLeft', false)}>LEFT</button>
          <button className="touch-btn wide" onPointerDown={jump}>JUMP</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>RIGHT</button>
        </div>
      </div>
    </div>
  );
}
