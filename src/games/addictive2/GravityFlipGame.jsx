import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';
import { drawSprite, SPRITES, PALETTE } from '../../utils/pixelDraw';

const W = 560;
const H = 300;
const FLOOR = H - 34;
const CEIL = 34;

export function GravityFlipGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    py: FLOOR - 22,
    vy: 0,
    grav: 1,
    bars: [],
    orbs: [],
    scroll: 0,
    spawnT: 25,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  const flip = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    st.grav *= -1;
    st.vy = st.grav * 2.4;
    st.fx.burst(96, st.py + 11, '#38bdf8', 10);
    sound.play('jump');
  };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'w') && !paused) {
        e.preventDefault();
        flip();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      const speed = Math.min(7.6, 4.0 + st.score / 400);
      if (!paused) {
        st.scroll += speed * dt;
        st.vy += st.grav * 0.56 * dt;
        st.py += st.vy * dt;
        if (st.py >= FLOOR - 22) { st.py = FLOOR - 22; st.vy = 0; }
        if (st.py <= CEIL) { st.py = CEIL; st.vy = 0; }

        st.spawnT -= dt;
        if (st.spawnT <= 0) {
          st.spawnT = Math.max(24, 48 - st.score / 60);
          const onTop = Math.random() < 0.5;
          const h = 42 + Math.random() * 54;
          st.bars.push({ x: W + 20, y: onTop ? CEIL : FLOOR - h, w: 24, h });
          st.orbs.push({ x: W + 32, y: onTop ? FLOOR - 28 : CEIL + 28 });
        }

        st.bars = st.bars.filter((b) => {
          b.x -= speed * dt;
          if (96 + 18 > b.x && 96 < b.x + b.w && st.py + 20 > b.y && st.py + 2 < b.y + b.h) {
            st.ended = true;
            st.fx.burst(106, st.py + 11, '#ef4444', 20);
            sound.play('hit');
            onGameOver(Math.floor(st.score), 'Smashed into a laser barrier!');
          }
          return b.x > -30;
        });

        st.orbs = st.orbs.filter((o) => {
          o.x -= speed * dt;
          if (Math.hypot(106 - o.x, st.py + 11 - o.y) < 18) {
            st.score += 30;
            st.fx.burst(o.x, o.y, '#facc15', 10);
            sound.play('collect');
            return false;
          }
          return o.x > -20;
        });

        st.score += 0.25 * dt;
        setScore(Math.floor(st.score));
        setHudInfo({ level: Math.floor(st.score / 250) + 1 });
      }

      ctx.fillStyle = '#090d1a';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, W, CEIL);
      ctx.fillRect(0, FLOOR, W, H - FLOOR);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, CEIL - 3, W, 3);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(0, FLOOR, W, 3);

      st.bars.forEach((b) => {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = '#fca5a5';
        ctx.fillRect(b.x + 4, b.y + 4, 5, b.h - 8);
      });

      st.orbs.forEach((o) => {
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(o.x, o.y, 7, 0, Math.PI * 2); ctx.fill();
      });

      // Cyber Ninja Runner Sprite (flips upside-down with gravity)
      ctx.save();
      ctx.translate(106, st.py + 11);
      if (st.grav < 0) ctx.scale(1, -1);
      drawSprite(ctx, SPRITES.ninja, { ...PALETTE, R: st.grav > 0 ? '#38bdf8' : '#f43f5e' }, 0, 0, 2.2);
      ctx.restore();

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={flip} />
      <div className="touch-pad">
        <button className="touch-btn wide" onPointerDown={flip}>FLIP GRAVITY (SPACE)</button>
      </div>
    </div>
  );
}
