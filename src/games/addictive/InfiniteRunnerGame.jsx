import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { drawClouds, drawRollingHills, drawSkyBackdrop, ParticleFX } from '../../utils/canvasFX';
import { drawSprite, SPRITES, PALETTE } from '../../utils/pixelDraw';

const W = 560;
const H = 300;
const GROUND = 248;

export function InfiniteRunnerGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    py: GROUND - 26,
    vy: 0,
    onGround: true,
    ducking: false,
    obstacles: [],
    coins: [],
    scroll: 0,
    spawnT: 28,
    runAnim: 0,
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
      st.vy = -9.4;
      st.onGround = false;
      sound.play('jump');
    }
  };

  useEffect(() => {
    const down = (e) => {
      if (paused) return;
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); jump(); }
      if (e.key === 'ArrowDown' || e.key === 's') stateRef.current.ducking = true;
    };
    const up = (e) => {
      if (e.key === 'ArrowDown' || e.key === 's') stateRef.current.ducking = false;
    };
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

      const speed = Math.min(8.4, 4.4 + st.score / 360);
      if (!paused) {
        st.scroll += speed * dt;
        st.runAnim += 0.35 * dt;
        st.vy += 0.46 * dt;
        st.py += st.vy * dt;
        if (st.py >= GROUND - 26) { st.py = GROUND - 26; st.vy = 0; st.onGround = true; }

        st.spawnT -= dt;
        if (st.spawnT <= 0) {
          st.spawnT = Math.max(26, 52 - st.score / 55) + Math.random() * 20;
          const high = Math.random() < 0.3;
          st.obstacles.push({ x: W + 20, y: high ? GROUND - 46 : GROUND - 26, w: 22, h: high ? 22 : 26, high });
          if (Math.random() < 0.5) st.coins.push({ x: W + 30, y: GROUND - 66 });
        }

        const pH = st.ducking && st.onGround ? 14 : 26;
        const pTop = st.ducking && st.onGround ? GROUND - 14 : st.py;

        st.obstacles = st.obstacles.filter((o) => {
          o.x -= speed * dt;
          if (96 + 16 > o.x && 96 < o.x + o.w && pTop + pH > o.y && pTop < o.y + o.h) {
            st.ended = true;
            st.fx.burst(104, pTop + pH / 2, '#ef4444', 18);
            sound.play('hit');
            onGameOver(Math.floor(st.score), 'Tripped on an obstacle!');
          }
          return o.x > -30;
        });

        st.coins = st.coins.filter((c) => {
          c.x -= speed * dt;
          if (Math.hypot(104 - c.x, pTop + pH / 2 - c.y) < 20) {
            st.score += 30;
            st.fx.burst(c.x, c.y, '#facc15', 10);
            sound.play('collect');
            return false;
          }
          return c.x > -20;
        });

        st.score += 0.25 * dt;
        setScore(Math.floor(st.score));
        setHudInfo({ level: Math.floor(st.score / 250) + 1 });
      }

      drawSkyBackdrop(ctx, W, GROUND, '#0284c7', '#bae6fd');
      drawClouds(ctx, W, st.scroll * 0.25);
      drawRollingHills(ctx, W, GROUND, st.scroll * 0.5, '#4ade80', '#22c55e');
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, GROUND, W, H - GROUND);

      st.obstacles.forEach((o) => {
        ctx.fillStyle = o.high ? '#a855f7' : '#ef4444';
        ctx.fillRect(o.x, o.y, o.w, o.h);
      });

      st.coins.forEach((c) => {
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(c.x, c.y, 7, 0, Math.PI * 2); ctx.fill();
      });

      const pH = st.ducking && st.onGround ? 14 : 26;
      const pTop = st.ducking && st.onGround ? GROUND - 14 : st.py;
      ctx.save();
      ctx.translate(105, pTop + pH / 2);
      if (st.ducking && st.onGround) ctx.scale(1.15, 0.58);
      drawSprite(ctx, SPRITES.hero, PALETTE, 0, 0, 2.2);
      ctx.restore();

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={jump} />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn wide" onPointerDown={jump}>JUMP</button>
          <button
            className="touch-btn"
            onPointerDown={() => (stateRef.current.ducking = true)}
            onPointerUp={() => (stateRef.current.ducking = false)}
            onPointerLeave={() => (stateRef.current.ducking = false)}
          >
            DUCK
          </button>
        </div>
      </div>
    </div>
  );
}
