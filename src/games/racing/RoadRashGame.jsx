import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { drawSkyBackdrop, ParticleFX } from '../../utils/canvasFX';

const W = 440;
const H = 400;

export function RoadRashGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    px: W / 2,
    scroll: 0,
    punch: 0,
    rivals: [
      { x: 160, y: -60, speed: 2.2, color: '#38bdf8' },
      { x: 280, y: -220, speed: 2.5, color: '#22c55e' },
    ],
    cars: [{ x: 220, y: -140 }],
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  const swingPunch = () => {
    const st = stateRef.current;
    if (paused || st.ended || st.punch > 0) return;
    st.punch = 14;
    sound.play('shoot');
    st.rivals.forEach((r) => {
      if (Math.abs(r.x - st.px) < 42 && Math.abs(r.y - (H - 68)) < 34) {
        r.y = -120 - Math.random() * 160;
        r.x = 120 + Math.random() * (W - 240);
        st.score += 150;
        setScore(Math.floor(st.score));
        st.fx.burst(st.px, H - 68, '#facc15', 16);
        sound.play('score');
      }
    });
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if (e.code === 'Space' && !paused) { e.preventDefault(); swingPunch(); }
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

      const speed = Math.min(8.5, 4.6 + st.score / 500);
      if (!paused) {
        if (st.punch > 0) st.punch = Math.max(0, st.punch - dt);
        st.scroll += speed * dt;
        if (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft) st.px = Math.max(88, st.px - 4.5 * dt);
        if (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight) st.px = Math.min(W - 88, st.px + 4.5 * dt);

        st.rivals.forEach((r) => {
          r.y += (speed - r.speed) * dt;
          if (r.y > H + 40) {
            r.y = -80 - Math.random() * 120;
            r.x = 110 + Math.random() * (W - 220);
          }
        });

        st.cars.forEach((c) => {
          c.y += (speed + 1.4) * dt;
          if (c.y > H + 50) {
            c.y = -90;
            c.x = 110 + Math.random() * (W - 220);
          }
          if (Math.abs(c.x - st.px) < 24 && Math.abs(c.y - (H - 68)) < 34) {
            st.ended = true;
            st.fx.burst(st.px, H - 68, '#ef4444', 22);
            sound.play('hit');
            onGameOver(Math.floor(st.score), 'Wiped out in oncoming traffic!');
          }
        });

        st.score += 0.25 * dt;
        setScore(Math.floor(st.score));
        setHudInfo({ level: Math.floor(st.score / 300) + 1 });
      }

      drawSkyBackdrop(ctx, W, 86, '#1e1b4b', '#f97316');
      ctx.fillStyle = '#15803d';
      ctx.fillRect(0, 86, W, H - 86);
      ctx.fillStyle = '#334155';
      ctx.fillRect(72, 86, W - 144, H - 86);
      ctx.fillStyle = '#facc15';
      for (let y = 86 + (st.scroll % 40); y < H; y += 40) ctx.fillRect(W / 2 - 2, y, 4, 20);

      st.cars.forEach((c) => {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(c.x - 16, c.y - 22, 32, 44);
      });

      const drawBike = (x, y, color) => {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x - 5, y - 20, 10, 40);
        ctx.fillStyle = color;
        ctx.fillRect(x - 10, y - 8, 20, 18);
      };

      st.rivals.forEach((r) => drawBike(r.x, r.y, r.color));
      drawBike(st.px, H - 68, '#ef4444');
      if (st.punch > 0) {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(st.px - 24, H - 72, 48, 8);
      }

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
          <button className="touch-btn wide" onPointerDown={swingPunch}>PUNCH (SPACE)</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>RIGHT</button>
        </div>
      </div>
    </div>
  );
}
