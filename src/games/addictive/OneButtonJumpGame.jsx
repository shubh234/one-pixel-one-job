import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { drawClouds, drawSkyBackdrop, ParticleFX } from '../../utils/canvasFX';

const W = 540;
const H = 300;
const GROUND = 248;

export function OneButtonJumpGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    py: GROUND - 24,
    vy: 0,
    onGround: true,
    spikes: [],
    gems: [],
    scroll: 0,
    spawnT: 32,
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
      st.vy = -9.6;
      st.onGround = false;
      st.fx.burst(92, GROUND, '#e2e8f0', 8);
      sound.play('jump');
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') && !paused) {
        e.preventDefault();
        jump();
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

      const speed = Math.min(8.2, 4.4 + st.score / 380);
      if (!paused) {
        st.scroll += speed * dt;
        st.vy += 0.48 * dt;
        st.py += st.vy * dt;
        if (st.py >= GROUND - 24) { st.py = GROUND - 24; st.vy = 0; st.onGround = true; }

        st.spawnT -= dt;
        if (st.spawnT <= 0) {
          st.spawnT = Math.max(26, 54 - st.score / 50) + Math.random() * 20;
          const count = Math.random() < 0.35 ? 2 : 1;
          for (let i = 0; i < count; i++) st.spikes.push({ x: W + 20 + i * 20, h: 24 });
          if (Math.random() < 0.5) st.gems.push({ x: W + 28, y: GROUND - 66 });
        }

        st.spikes = st.spikes.filter((s) => {
          s.x -= speed * dt;
          if (92 + 12 > s.x && 92 - 10 < s.x + 18 && st.py + 22 > GROUND - s.h + 4) {
            st.ended = true;
            st.fx.burst(92, st.py + 12, '#ef4444', 20);
            sound.play('hit');
            onGameOver(Math.floor(st.score), 'Hit a crimson spike!');
          }
          return s.x > -30;
        });

        st.gems = st.gems.filter((g) => {
          g.x -= speed * dt;
          if (Math.hypot(92 - g.x, st.py + 12 - g.y) < 20) {
            st.score += 35;
            st.fx.burst(g.x, g.y, '#facc15', 12);
            sound.play('collect');
            return false;
          }
          return g.x > -20;
        });

        st.score += 0.25 * dt;
        setScore(Math.floor(st.score));
        setHudInfo({ level: Math.floor(st.score / 250) + 1 });
      }

      drawSkyBackdrop(ctx, W, GROUND, '#1e1b4b', '#6d28d9');
      drawClouds(ctx, W, st.scroll * 0.25);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, GROUND, W, 4);

      st.spikes.forEach((s) => {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.moveTo(s.x, GROUND); ctx.lineTo(s.x + 9, GROUND - s.h); ctx.lineTo(s.x + 18, GROUND); ctx.closePath(); ctx.fill();
      });

      st.gems.forEach((g) => {
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(g.x, g.y, 7, 0, Math.PI * 2); ctx.fill();
      });

      // Neon Cube Jumper
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(82, st.py, 22, 24);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(95, st.py + 5, 5, 5);
      ctx.fillRect(86, st.py + 5, 5, 5);

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={jump} />
      <div className="touch-pad">
        <button className="touch-btn wide" onPointerDown={jump}>JUMP! (SPACE)</button>
      </div>
    </div>
  );
}
