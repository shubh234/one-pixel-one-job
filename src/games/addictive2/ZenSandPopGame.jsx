import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 460;
const H = 380;
const COLORS = ['#38bdf8', '#f472b6', '#facc15', '#4ade80', '#c084fc'];

export function ZenSandPopGame({ setScore, paused, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    bubbles: Array.from({ length: 14 }, (_, i) => ({
      x: 45 + Math.random() * (W - 90),
      y: 45 + Math.random() * (H - 90),
      r: 18 + Math.random() * 16,
      vx: (Math.random() - 0.5) * 0.7,
      vy: (Math.random() - 0.5) * 0.7,
      color: COLORS[i % COLORS.length],
    })),
    ripples: [],
    score: 0,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 'ZEN' });
  }, [setHudInfo]);

  const popAt = (e) => {
    if (paused) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const y = ((e.clientY - rect.top) / rect.height) * H;
    const st = stateRef.current;
    st.ripples.push({ x, y, r: 4, life: 28 });

    let popped = false;
    st.bubbles = st.bubbles.map((b, i) => {
      if (!popped && Math.hypot(b.x - x, b.y - y) < b.r + 6) {
        popped = true;
        st.score += 10;
        setScore(st.score);
        st.fx.burst(b.x, b.y, b.color, 16);
        sound.play('collect');
        return {
          x: 45 + Math.random() * (W - 90),
          y: 45 + Math.random() * (H - 90),
          r: 18 + Math.random() * 16,
          vx: (Math.random() - 0.5) * 0.8,
          vy: (Math.random() - 0.5) * 0.8,
          color: COLORS[(i + Math.floor(Math.random() * 4)) % COLORS.length],
        };
      }
      return b;
    });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (!paused) {
        st.bubbles.forEach((b) => {
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.x < b.r + 10 || b.x > W - b.r - 10) b.vx *= -1;
          if (b.y < b.r + 10 || b.y > H - b.r - 10) b.vy *= -1;
        });
      }

      // Warm Zen Sand Garden backdrop with raked lines
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.16)';
      ctx.lineWidth = 2;
      for (let y = 14; y < H; y += 16) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }

      st.ripples = st.ripples.filter((rp) => {
        rp.r += 2.2 * dt;
        rp.life -= dt;
        ctx.strokeStyle = `rgba(56, 189, 248, ${rp.life / 28})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
        return rp.life > 0;
      });

      st.bubbles.forEach((b) => {
        ctx.fillStyle = b.color;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath(); ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.28, 0, Math.PI * 2); ctx.fill();
      });

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, setScore]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={popAt} />
    </div>
  );
}
