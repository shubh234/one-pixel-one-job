import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 460;
const H = 400;
const CX = W / 2;
const CY = H / 2;
const ORBIT_R = 116;

export function OrbitDodgeGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    angle: -Math.PI / 2,
    dir: 1,
    meteors: [],
    crystals: [{ a: Math.PI / 2 }],
    spawnT: 40,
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
    st.dir *= -1;
    sound.play('click');
  };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.code === 'Space' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !paused) {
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

      const px = CX + Math.cos(st.angle) * ORBIT_R;
      const py = CY + Math.sin(st.angle) * ORBIT_R;

      if (!paused) {
        st.angle += st.dir * (0.036 + Math.min(0.02, st.score / 8000)) * dt;
        st.spawnT -= dt;
        if (st.spawnT <= 0) {
          st.spawnT = Math.max(24, 52 - st.score / 25);
          const a = Math.random() * Math.PI * 2;
          const spd = 2.0 + Math.min(2.2, st.score / 250);
          st.meteors.push({ x: CX, y: CY, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 9 + Math.random() * 4 });
        }

        st.meteors = st.meteors.filter((m) => {
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          if (Math.hypot(m.x - px, m.y - py) < m.r + 10) {
            st.ended = true;
            st.fx.burst(px, py, '#ef4444', 20);
            sound.play('hit');
            onGameOver(Math.floor(st.score), 'Struck by a solar asteroid!');
          }
          return m.x > -20 && m.x < W + 20 && m.y > -20 && m.y < H + 20;
        });

        st.crystals.forEach((c) => {
          const cx = CX + Math.cos(c.a) * ORBIT_R;
          const cy = CY + Math.sin(c.a) * ORBIT_R;
          if (Math.hypot(cx - px, cy - py) < 20) {
            st.score += 30;
            setScore(Math.floor(st.score));
            setHudInfo({ level: Math.floor(st.score / 150) + 1 });
            st.fx.burst(cx, cy, '#facc15', 12);
            sound.play('collect');
            c.a = (c.a + Math.PI * (0.6 + Math.random() * 0.8)) % (Math.PI * 2);
          }
        });

        st.score += 0.1 * dt;
        setScore(Math.floor(st.score));
      }

      // Deep space
      ctx.fillStyle = '#030712';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      for (let i = 0; i < 36; i++) ctx.fillRect((i * 89) % W, (i * 59) % H, 2, 2);

      // Orbit ring
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(CX, CY, ORBIT_R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Ringed glowing planet in center
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.arc(CX, CY, 32, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath(); ctx.arc(CX - 6, CY - 6, 20, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(CX, CY, 52, 12, -0.25, 0, Math.PI * 2); ctx.stroke();

      // Star crystals
      st.crystals.forEach((c) => {
        const cx = CX + Math.cos(c.a) * ORBIT_R;
        const cy = CY + Math.sin(c.a) * ORBIT_R;
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 9); ctx.lineTo(cx + 8, cy); ctx.lineTo(cx, cy + 9); ctx.lineTo(cx - 8, cy);
        ctx.closePath();
        ctx.fill();
      });

      // Meteors
      st.meteors.forEach((m) => {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 0.45, 0, Math.PI * 2); ctx.fill();
      });

      // Player Spaceship oriented along tangent!
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(st.angle + (st.dir > 0 ? Math.PI : 0));
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(9, 10);
      ctx.lineTo(0, 5);
      ctx.lineTo(-9, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-2, -6, 4, 6);
      ctx.restore();

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={flip} />
      <div className="touch-pad">
        <button className="touch-btn wide" onPointerDown={flip}>REVERSE ORBIT (SPACE)</button>
      </div>
    </div>
  );
}
