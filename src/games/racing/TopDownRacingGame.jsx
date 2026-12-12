import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 400;
const H = 460;
const LANES = [105, 168, 232, 295];

export function TopDownRacingGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    lane: 1,
    px: LANES[1],
    cars: [],
    coins: [],
    scroll: 0,
    spawnT: 25,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  const steer = (dl) => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    st.lane = Math.max(0, Math.min(3, st.lane + dl));
    sound.play('click');
  };

  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); steer(-1); }
      else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); steer(1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const drawCar = (x, y, body, stripe) => {
      ctx.fillStyle = body;
      ctx.fillRect(x - 15, y - 24, 30, 48);
      ctx.fillStyle = stripe;
      ctx.fillRect(x - 4, y - 22, 8, 44);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x - 11, y - 10, 22, 12); // windshield
      ctx.fillRect(x - 18, y - 18, 4, 10);
      ctx.fillRect(x + 14, y - 18, 4, 10);
      ctx.fillRect(x - 18, y + 8, 4, 10);
      ctx.fillRect(x + 14, y + 8, 4, 10);
    };

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      const speed = Math.min(8.2, 4.2 + st.score / 300);
      if (!paused) {
        st.px += (LANES[st.lane] - st.px) * 0.25 * dt;
        st.scroll += speed * dt;
        st.score += 0.25 * dt;
        setScore(Math.floor(st.score));
        setHudInfo({ level: Math.floor(st.score / 250) + 1 });

        st.spawnT -= dt;
        if (st.spawnT <= 0) {
          st.spawnT = Math.max(24, 46 - st.score / 50);
          const l = Math.floor(Math.random() * 4);
          const colors = ['#38bdf8', '#22c55e', '#a855f7', '#fb923c'];
          st.cars.push({ x: LANES[l], y: -40, color: colors[l] });
          if (Math.random() < 0.4) {
            const cl = (l + 1) % 4;
            st.coins.push({ x: LANES[cl], y: -40 });
          }
        }

        st.cars = st.cars.filter((c) => {
          c.y += (speed - 1.2) * dt;
          if (Math.abs(c.x - st.px) < 24 && Math.abs(c.y - (H - 64)) < 42) {
            st.ended = true;
            st.fx.burst(st.px, H - 64, '#ef4444', 22);
            sound.play('hit');
            onGameOver(Math.floor(st.score), 'Crashed into highway traffic!');
          }
          return c.y < H + 60;
        });

        st.coins = st.coins.filter((c) => {
          c.y += speed * dt;
          if (Math.abs(c.x - st.px) < 22 && Math.abs(c.y - (H - 64)) < 30) {
            st.score += 50;
            setScore(Math.floor(st.score));
            st.fx.burst(c.x, c.y, '#facc15', 12);
            sound.play('collect');
            return false;
          }
          return c.y < H + 30;
        });
      }

      // Grass shoulders + Asphalt Highway
      ctx.fillStyle = '#15803d';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#334155';
      ctx.fillRect(68, 0, W - 136, H);

      // Red/white rumble strips
      for (let y = -((st.scroll) % 36); y < H; y += 36) {
        ctx.fillStyle = (Math.floor((y + st.scroll) / 36) % 2 === 0) ? '#ef4444' : '#ffffff';
        ctx.fillRect(64, y, 6, 18);
        ctx.fillRect(W - 70, y, 6, 18);
      }
      ctx.fillStyle = '#facc15';
      for (let y = -((st.scroll) % 44); y < H; y += 44) {
        ctx.fillRect(W / 2 - 2, y, 4, 22);
      }

      st.coins.forEach((c) => {
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(c.x, c.y, 9, 0, Math.PI * 2); ctx.fill();
      });
      st.cars.forEach((c) => drawCar(c.x, c.y, c.color, '#ffffff'));
      drawCar(st.px, H - 64, '#ef4444', '#facc15');
      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn wide" onPointerDown={() => steer(-1)}>STEER LEFT</button>
          <button className="touch-btn wide" onPointerDown={() => steer(1)}>STEER RIGHT</button>
        </div>
      </div>
    </div>
  );
}
