import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { drawClouds, drawSkyBackdrop, ParticleFX } from '../../utils/canvasFX';

const W = 540;
const H = 320;
const GROUND = 264;

export function SkateboardRunnerGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    py: GROUND - 28,
    vy: 0,
    onGround: true,
    rot: 0,
    obstacles: [],
    coins: [],
    spawnT: 30,
    scroll: 0,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  const ollie = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    if (st.onGround) {
      st.vy = -9.2;
      st.onGround = false;
      sound.play('jump');
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') && !paused) {
        e.preventDefault();
        ollie();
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

      const speed = Math.min(7.5, 4.2 + st.score / 400);
      if (!paused) {
        st.scroll += speed * dt;
        st.vy += 0.45 * dt;
        st.py += st.vy * dt;
        if (!st.onGround) st.rot += 0.14 * dt;
        if (st.py >= GROUND - 28) {
          if (!st.onGround) {
            st.score += 15;
            st.fx.burst(96, GROUND, '#facc15', 8);
          }
          st.py = GROUND - 28;
          st.vy = 0;
          st.rot = 0;
          st.onGround = true;
        }

        st.spawnT -= dt;
        if (st.spawnT <= 0) {
          st.spawnT = 42 + Math.random() * 28;
          const isRail = Math.random() < 0.45;
          st.obstacles.push({ x: W + 20, w: isRail ? 48 : 20, h: isRail ? 20 : 26, isRail });
          if (Math.random() < 0.7) st.coins.push({ x: W + 34, y: GROUND - 68 });
        }

        st.obstacles = st.obstacles.filter((o) => {
          o.x -= speed * dt;
          if (96 + 12 > o.x && 96 - 12 < o.x + o.w && st.py + 26 > GROUND - o.h) {
            if (o.isRail && st.vy >= 0 && st.py + 20 <= GROUND - o.h + 10) {
              // Rail grind!
              st.py = GROUND - o.h - 28;
              st.vy = 0;
              st.score += 2 * dt;
            } else {
              st.ended = true;
              st.fx.burst(96, st.py + 14, '#ef4444', 18);
              sound.play('hit');
              onGameOver(Math.floor(st.score), 'Bailed on the boardwalk!');
            }
          }
          return o.x > -60;
        });

        st.coins = st.coins.filter((c) => {
          c.x -= speed * dt;
          if (Math.hypot(96 - c.x, (st.py + 12) - c.y) < 22) {
            st.score += 30;
            st.fx.burst(c.x, c.y, '#38bdf8', 10);
            sound.play('collect');
            return false;
          }
          return c.x > -20;
        });

        st.score += 0.2 * dt;
        setScore(Math.floor(st.score));
        setHudInfo({ level: Math.floor(st.score / 250) + 1 });
      }

      drawSkyBackdrop(ctx, W, GROUND, '#f97316', '#fde047');
      drawClouds(ctx, W, st.scroll * 0.25);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, GROUND, W, 5);

      st.obstacles.forEach((o) => {
        ctx.fillStyle = o.isRail ? '#38bdf8' : '#ef4444';
        ctx.fillRect(o.x, GROUND - o.h, o.w, o.isRail ? 6 : o.h);
      });

      st.coins.forEach((c) => {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(c.x, c.y, 8, 0, Math.PI * 2); ctx.fill();
      });

      // Skater + Skateboard
      ctx.save();
      ctx.translate(96, st.py + 14);
      ctx.rotate(st.rot);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-16, 10, 32, 4);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(-10, 15, 3, 0, Math.PI * 2); ctx.arc(10, 15, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-6, -8, 12, 18);
      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(-5, -16, 10, 8);
      ctx.restore();

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={ollie} />
      <div className="touch-pad">
        <button className="touch-btn wide" onPointerDown={ollie}>OLLIE / GRIND (SPACE)</button>
      </div>
    </div>
  );
}
