import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 380;
const H = 460;
const TIERS = [
  { r: 12, color: '#ef4444', pts: 10 },
  { r: 17, color: '#f97316', pts: 20 },
  { r: 23, color: '#a855f7', pts: 35 },
  { r: 29, color: '#facc15', pts: 55 },
  { r: 36, color: '#22c55e', pts: 80 },
  { r: 44, color: '#ec4899', pts: 120 },
  { r: 54, color: '#16a34a', pts: 200 },
];

export function SuikaMergeGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    aimX: W / 2,
    nextTier: 0,
    balls: [],
    dropCd: 0,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  const drop = () => {
    const st = stateRef.current;
    if (paused || st.ended || st.dropCd > 0) return;
    const t = TIERS[st.nextTier];
    st.balls.push({ x: st.aimX, y: 54, vx: 0, vy: 1, tier: st.nextTier, r: t.r });
    st.nextTier = Math.floor(Math.random() * 3);
    st.dropCd = 24;
    sound.play('click');
  };

  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      if (e.key === 'ArrowLeft' || e.key === 'a') stateRef.current.aimX = Math.max(30, stateRef.current.aimX - 18);
      else if (e.key === 'ArrowRight' || e.key === 'd') stateRef.current.aimX = Math.min(W - 30, stateRef.current.aimX + 18);
      else if (e.code === 'Space') { e.preventDefault(); drop(); }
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

      if (!paused) {
        if (st.dropCd > 0) st.dropCd -= dt;

        for (const b of st.balls) {
          b.vy += 0.3 * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.vx *= Math.pow(0.98, dt);

          if (b.x - b.r < 14) { b.x = 14 + b.r; b.vx = Math.abs(b.vx) * 0.5; }
          if (b.x + b.r > W - 14) { b.x = W - 14 - b.r; b.vx = -Math.abs(b.vx) * 0.5; }
          if (b.y + b.r > H - 14) { b.y = H - 14 - b.r; b.vy = -Math.abs(b.vy) * 0.25; }
        }

        // Circle-circle collisions & merges
        for (let i = 0; i < st.balls.length; i++) {
          for (let j = i + 1; j < st.balls.length; j++) {
            const a = st.balls[i];
            const b = st.balls[j];
            if (!a || !b || a.dead || b.dead) continue;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.hypot(dx, dy) || 0.01;
            const minD = a.r + b.r;
            if (dist < minD) {
              if (a.tier === b.tier && a.tier < TIERS.length - 1) {
                a.dead = true;
                b.dead = true;
                const nt = TIERS[a.tier + 1];
                st.balls.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, vx: 0, vy: -1.5, tier: a.tier + 1, r: nt.r });
                st.score += nt.pts;
                setScore(st.score);
                setHudInfo({ level: Math.floor(st.score / 200) + 1 });
                st.fx.burst((a.x + b.x) / 2, (a.y + b.y) / 2, nt.color, 14);
                sound.play('score');
              } else {
                const overlap = (minD - dist) * 0.5;
                const nx = dx / dist;
                const ny = dy / dist;
                a.x -= nx * overlap; a.y -= ny * overlap;
                b.x += nx * overlap; b.y += ny * overlap;
                a.vx -= nx * 0.35; a.vy -= ny * 0.35;
                b.vx += nx * 0.35; b.vy += ny * 0.35;
              }
            }
          }
        }
        st.balls = st.balls.filter((b) => !b.dead);

        if (st.balls.some((b) => b.y - b.r < 72 && Math.abs(b.vy) < 0.35 && st.dropCd <= 0)) {
          st.ended = true;
          sound.play('hit');
          onGameOver(st.score, 'Jar overflowed!');
          return;
        }
      }

      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 4;
      ctx.strokeRect(12, 74, W - 24, H - 86);

      // Next fruit preview at top
      const prev = TIERS[st.nextTier];
      ctx.fillStyle = prev.color;
      ctx.beginPath(); ctx.arc(st.aimX, 42, prev.r, 0, Math.PI * 2); ctx.fill();

      // Cute faced fruits
      for (const b of st.balls) {
        const t = TIERS[b.tier];
        ctx.fillStyle = t.color;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(b.x - 4, b.y - 2, 2.5, 2.5);
        ctx.fillRect(b.x + 2, b.y - 2, 2.5, 2.5);
      }

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  useEffect(() => {
    const onMove = (e) => {
      if (paused || !canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      stateRef.current.aimX = Math.max(30, Math.min(W - 30, ((e.clientX - rect.left) / rect.width) * W));
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [paused]);

  return (
    <div className="game-stage-wrap">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="game-canvas"
        onPointerDown={drop}
      />
      <div className="touch-pad">
        <button className="touch-btn wide" onPointerDown={drop}>DROP FRUIT (SPACE)</button>
      </div>
    </div>
  );
}
