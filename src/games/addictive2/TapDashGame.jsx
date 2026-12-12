import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 540;
const H = 340;
const GROUND = 276;

export function TapDashGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    started: true,
    p: { x: 105, y: GROUND - 26, vy: 0, onGround: true, doubleLeft: 1, runAnim: 0, trail: [] },
    obstacles: [],
    gems: [],
    spawnT: 40,
    scroll: 0,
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
    if (!st.started) st.started = true;
    if (st.p.onGround) {
      st.p.vy = -8.6;
      st.p.onGround = false;
      st.p.doubleLeft = 1;
      sound.play('jump');
    } else if (st.p.doubleLeft > 0) {
      st.p.vy = -7.6;
      st.p.doubleLeft = 0;
      st.fx.burst(st.p.x + 10, st.p.y + 24, '#38bdf8', 10);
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

      const speed = Math.min(6.4, 3.6 + st.score / 350);
      if (!paused && st.started) {
        st.scroll += speed * dt;
        const p = st.p;
        p.runAnim += 0.3 * dt;
        p.vy += 0.42 * dt;
        p.y += p.vy * dt;
        if (p.y >= GROUND - 26) {
          p.y = GROUND - 26;
          p.vy = 0;
          p.onGround = true;
          p.doubleLeft = 1;
        }
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 6) p.trail.shift();

        st.spawnT -= dt;
        if (st.spawnT <= 0) {
          st.spawnT = Math.max(46, 86 - st.score / 35) + Math.random() * 28;
          const tall = Math.random() < 0.35;
          const h = tall ? 38 : 24;
          st.obstacles.push({ x: W + 20, y: GROUND - h, w: 22, h });
          if (Math.random() < 0.65) {
            st.gems.push({ x: W + 31, y: GROUND - h - 42, taken: false });
          }
        }

        st.obstacles = st.obstacles.filter((o) => {
          o.x -= speed * dt;
          if (p.x + 18 > o.x + 3 && p.x + 2 < o.x + o.w - 3 && p.y + 24 > o.y + 3) {
            st.ended = true;
            st.fx.burst(p.x + 10, p.y + 12, '#ef4444', 18);
            sound.play('hit');
            onGameOver(Math.floor(st.score), 'Hit a neon spike! Try double-jumping!');
          }
          return o.x > -40;
        });

        st.gems = st.gems.filter((g) => {
          g.x -= speed * dt;
          if (!g.taken && Math.hypot((p.x + 10) - g.x, (p.y + 13) - g.y) < 20) {
            g.taken = true;
            st.score += 25;
            st.fx.burst(g.x, g.y, '#facc15', 10);
            sound.play('collect');
          }
          return !g.taken && g.x > -20;
        });

        st.score += 0.16 * dt;
        setScore(Math.floor(st.score));
        setHudInfo({ level: Math.floor(st.score / 150) + 1 });
      }

      // Synthwave cyber skyline
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#0f0728');
      grad.addColorStop(0.7, '#31105f');
      grad.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Synthwave sun
      ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
      ctx.beginPath();
      ctx.arc(W - 110, 115, 48, 0, Math.PI * 2);
      ctx.fill();

      // Parallax city silhouettes
      ctx.fillStyle = '#1e1b4b';
      for (let i = 0; i < 12; i++) {
        const bx = ((i * 58 - (st.scroll * 0.3) % 58) + W + 58) % (W + 58) - 58;
        const bh = 42 + ((i * 31) % 54);
        ctx.fillRect(bx, GROUND - bh, 46, bh);
      }

      // Neon grid floor
      ctx.fillStyle = '#090d1a';
      ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(0, GROUND, W, 3);
      ctx.strokeStyle = 'rgba(236, 72, 153, 0.35)';
      for (let x = -((st.scroll) % 32); x < W; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, GROUND); ctx.lineTo(x - 18, H); ctx.stroke();
      }

      // Spikes
      st.obstacles.forEach((o) => {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(o.x, GROUND);
        ctx.lineTo(o.x + o.w / 2, o.y);
        ctx.lineTo(o.x + o.w, GROUND);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fca5a5';
        ctx.fillRect(o.x + o.w / 2 - 2, o.y + 6, 3, o.h - 8);
      });

      // Gems
      st.gems.forEach((g) => {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(g.x, g.y - 8);
        ctx.lineTo(g.x + 7, g.y);
        ctx.lineTo(g.x, g.y + 8);
        ctx.lineTo(g.x - 7, g.y);
        ctx.closePath();
        ctx.fill();
      });

      // Trail & Cyber Runner sprite
      st.p.trail.forEach((t, i) => {
        ctx.fillStyle = `rgba(56, 189, 248, ${(i + 1) * 0.06})`;
        ctx.fillRect(t.x + 2, t.y + 4, 14, 18);
      });
      const px = st.p.x;
      const py = st.p.y;
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(px + 2, py + 8, 14, 11);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(px + 3, py, 12, 9);
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(px + 8, py + 2, 7, 3); // visor
      const stride = st.p.onGround ? Math.sin(st.p.runAnim) * 4 : 3;
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(px + 3 + stride, py + 19, 5, 7);
      ctx.fillRect(px + 10 - stride, py + 19, 5, 7);

      if (false && !st.started) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fillRect(W / 2 - 135, H / 2 - 30, 270, 56);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(W / 2 - 135, H / 2 - 30, 270, 56);
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 15px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('TAP / SPACE TO DASH & DOUBLE-JUMP', W / 2, H / 2 + 4);
        ctx.textAlign = 'left';
      }

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={jump} />
      <div className="touch-pad">
        <button className="touch-btn wide" onPointerDown={jump}>JUMP / DOUBLE JUMP</button>
      </div>
    </div>
  );
}
