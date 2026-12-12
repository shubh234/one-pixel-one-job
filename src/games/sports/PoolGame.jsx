import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';

const W = 540;
const H = 340;
const POCKETS = [
  [18, 18], [W / 2, 14], [W - 18, 18],
  [18, H - 18], [W / 2, H - 14], [W - 18, H - 18],
];

function initBalls() {
  const colors = ['#facc15', '#ef4444', '#3b82f6', '#a855f7', '#f97316', '#1e293b'];
  const balls = [{ x: 140, y: H / 2, vx: 0, vy: 0, color: '#ffffff', cue: true, potted: false }];
  let idx = 0;
  for (let col = 0; col < 3; col++) {
    for (let row = 0; row <= col; row++) {
      balls.push({
        x: 360 + col * 24,
        y: H / 2 - col * 13 + row * 26,
        vx: 0,
        vy: 0,
        color: colors[idx++],
        cue: false,
        potted: false,
      });
    }
  }
  return balls;
}

export function PoolGame({ setScore, paused, onGameOver }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    balls: initBalls(),
    drag: null,
    score: 0,
    shots: 0,
    ended: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf;

    const loop = () => {
      raf = requestAnimationFrame(loop);
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        const active = st.balls.filter((b) => !b.potted);
        active.forEach((b) => {
          b.x += b.vx;
          b.y += b.vy;
          b.vx *= 0.98;
          b.vy *= 0.98;
          if (Math.hypot(b.vx, b.vy) < 0.06) { b.vx = 0; b.vy = 0; }

          if (b.x < 22 || b.x > W - 22) { b.vx = -b.vx; b.x = Math.max(22, Math.min(W - 22, b.x)); }
          if (b.y < 22 || b.y > H - 22) { b.vy = -b.vy; b.y = Math.max(22, Math.min(H - 22, b.y)); }

          // Pockets
          POCKETS.forEach(([px, py]) => {
            if (Math.hypot(b.x - px, b.y - py) < 18) {
              if (b.cue) {
                b.x = 140; b.y = H / 2; b.vx = 0; b.vy = 0;
                sound.play('hit');
              } else {
                b.potted = true;
                st.score += 100;
                setScore(st.score);
                sound.play('score');
              }
            }
          });
        });

        // Ball-ball collisions
        for (let i = 0; i < active.length; i++) {
          for (let j = i + 1; j < active.length; j++) {
            const a = active[i];
            const b = active[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const d = Math.hypot(dx, dy);
            if (d < 22 && d > 0) {
              const nx = dx / d;
              const ny = dy / d;
              const overlap = 22 - d;
              a.x -= nx * overlap * 0.5;
              a.y -= ny * overlap * 0.5;
              b.x += nx * overlap * 0.5;
              b.y += ny * overlap * 0.5;
              const dvx = a.vx - b.vx;
              const dvy = a.vy - b.vy;
              const p = dvx * nx + dvy * ny;
              if (p > 0) {
                a.vx -= p * nx;
                a.vy -= p * ny;
                b.vx += p * nx;
                b.vy += p * ny;
                sound.play('move');
              }
            }
          }
        }

        if (st.balls.filter((b) => !b.cue && !b.potted).length === 0) {
          st.ended = true;
          const bonus = Math.max(50, 300 - st.shots * 15);
          setScore(st.score + bonus);
          onGameOver(st.score + bonus, `Cleared the table in ${st.shots} shots!`, 'TABLE CLEARED!');
        }
      }

      // Table
      ctx.fillStyle = '#78350f';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(14, 14, W - 28, H - 28);

      POCKETS.forEach(([px, py]) => {
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.arc(px, py, 14, 0, Math.PI * 2);
        ctx.fill();
      });

      const cue = st.balls[0];
      if (st.drag) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cue.x, cue.y);
        ctx.lineTo(cue.x + (cue.x - st.drag.x), cue.y + (cue.y - st.drag.y));
        ctx.stroke();
      }

      st.balls.forEach((b) => {
        if (b.potted) return;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 11, 0, Math.PI * 2);
        ctx.fill();
      });
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paused, onGameOver, setScore]);

  const getPos = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: ((cx - rect.left) / rect.width) * W, y: ((cy - rect.top) / rect.height) * H };
  };

  const moving = () => stateRef.current.balls.some((b) => !b.potted && Math.hypot(b.vx, b.vy) > 0.1);

  return (
    <div className="game-wrap">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="game-canvas"
        onMouseDown={(e) => { if (!paused && !moving()) stateRef.current.drag = getPos(e); }}
        onMouseMove={(e) => { if (stateRef.current.drag) stateRef.current.drag = getPos(e); }}
        onMouseUp={() => {
          const st = stateRef.current;
          if (!st.drag) return;
          const cue = st.balls[0];
          const dx = cue.x - st.drag.x;
          const dy = cue.y - st.drag.y;
          const mag = Math.min(14, Math.hypot(dx, dy) * 0.14);
          const ang = Math.atan2(dy, dx);
          if (mag > 0.5) {
            cue.vx = Math.cos(ang) * mag;
            cue.vy = Math.sin(ang) * mag;
            st.shots += 1;
            sound.play('shoot');
          }
          st.drag = null;
        }}
        onTouchStart={(e) => { if (!paused && !moving()) stateRef.current.drag = getPos(e); }}
        onTouchMove={(e) => { if (stateRef.current.drag) stateRef.current.drag = getPos(e); }}
        onTouchEnd={() => {
          const st = stateRef.current;
          if (!st.drag) return;
          const cue = st.balls[0];
          const dx = cue.x - st.drag.x;
          const dy = cue.y - st.drag.y;
          const mag = Math.min(14, Math.hypot(dx, dy) * 0.14);
          const ang = Math.atan2(dy, dx);
          if (mag > 0.5) {
            cue.vx = Math.cos(ang) * mag;
            cue.vy = Math.sin(ang) * mag;
            st.shots += 1;
            sound.play('shoot');
          }
          st.drag = null;
        }}
      />
      <div className="game-status-bar">Drag back to aim &amp; strike the white cue ball</div>
    </div>
  );
}
