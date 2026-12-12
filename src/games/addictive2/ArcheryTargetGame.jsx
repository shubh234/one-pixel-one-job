import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { drawClouds, drawSkyBackdrop, ParticleFX } from '../../utils/canvasFX';

const W = 540;
const H = 340;

export function ArcheryTargetGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    aimY: H / 2,
    aimDir: 1,
    targetY: H / 2,
    targetDir: 1,
    arrowsLeft: 10,
    arrow: null,
    popups: [],
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 10, level: 1 });
  }, [setHudInfo]);

  const shoot = () => {
    const st = stateRef.current;
    if (paused || st.ended || st.arrow) return;
    st.arrow = { x: 76, y: st.aimY, vx: 9.5 };
    sound.play('shoot');
  };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.code === 'Space' || e.key === 'Enter') && !paused) {
        e.preventDefault();
        shoot();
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

      if (!paused) {
        st.aimY += st.aimDir * 2.5 * dt;
        if (st.aimY < 58 || st.aimY > H - 64) st.aimDir *= -1;

        st.targetY += st.targetDir * (1.8 + Math.min(1.6, st.score / 400)) * dt;
        if (st.targetY < 66 || st.targetY > H - 72) st.targetDir *= -1;

        if (st.arrow) {
          st.arrow.x += st.arrow.vx * dt;
          if (st.arrow.x >= W - 66) {
            const dist = Math.abs(st.arrow.y - st.targetY);
            let pts = 0;
            let label = 'MISS!';
            if (dist < 10) { pts = 100; label = 'BULLSEYE +100!'; }
            else if (dist < 22) { pts = 60; label = 'INNER +60'; }
            else if (dist < 36) { pts = 30; label = 'OUTER +30'; }

            if (pts > 0) {
              st.score += pts;
              setScore(st.score);
              st.fx.burst(W - 62, st.arrow.y, pts === 100 ? '#facc15' : '#38bdf8', 16);
              sound.play(pts === 100 ? 'levelUp' : 'score');
            } else {
              sound.play('hit');
            }
            st.popups.push({ x: W - 110, y: st.arrow.y - 12, text: label, life: 42 });
            st.arrow = null;
            st.arrowsLeft -= 1;
            setHudInfo({ lives: st.arrowsLeft, level: 11 - st.arrowsLeft });
            if (st.arrowsLeft <= 0) {
              st.ended = true;
              onGameOver(st.score, `Quiver empty! Final archery score: ${st.score}`);
            }
          }
        }
      }

      // Bright meadow archery range
      drawSkyBackdrop(ctx, W, H, '#0284c7', '#bae6fd');
      drawClouds(ctx, W, 18);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(0, H - 52, W, 52);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(0, H - 52, W, 6);

      // Wooden Bow & Archer sight
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(54, st.aimY, 24, -Math.PI / 2.2, Math.PI / 2.2);
      ctx.stroke();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(58, st.aimY - 22);
      ctx.lineTo(52, st.aimY);
      ctx.lineTo(58, st.aimY + 22);
      ctx.stroke();

      // Target stand & 5-ring bullseye
      ctx.fillStyle = '#78350f';
      ctx.fillRect(W - 62, st.targetY + 34, 8, 40);
      const rings = [
        { r: 36, c: '#f8fafc' },
        { r: 28, c: '#0f172a' },
        { r: 20, c: '#38bdf8' },
        { r: 12, c: '#ef4444' },
        { r: 6, c: '#facc15' },
      ];
      rings.forEach((ring) => {
        ctx.fillStyle = ring.c;
        ctx.beginPath();
        ctx.arc(W - 60, st.targetY, ring.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Flying Arrow
      if (st.arrow) {
        const ax = st.arrow.x;
        const ay = st.arrow.y;
        ctx.fillStyle = '#78350f';
        ctx.fillRect(ax - 24, ay - 1.5, 24, 3);
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(ax, ay - 4); ctx.lineTo(ax + 7, ay); ctx.lineTo(ax, ay + 4); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(ax - 26, ay - 4, 6, 3);
        ctx.fillRect(ax - 26, ay + 1, 6, 3);
      }

      st.fx.updateAndDraw(ctx, dt);
      st.popups = st.popups.filter((pop) => {
        pop.y -= 0.7 * dt;
        pop.life -= dt;
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 13px "Courier New", monospace';
        ctx.fillText(pop.text, pop.x, pop.y);
        return pop.life > 0;
      });
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={shoot} />
      <div className="touch-pad">
        <button className="touch-btn wide" onPointerDown={shoot}>LOOSE ARROW (SPACE)</button>
      </div>
    </div>
  );
}
