import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 440;
const H = 380;

export function FishingFrenzyGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    angle: 0,
    dir: 1,
    hookLen: 36,
    casting: false,
    reeling: false,
    caught: null,
    fish: Array.from({ length: 8 }, () => ({
      x: 50 + Math.random() * (W - 100),
      y: 140 + Math.random() * 200,
      vx: (Math.random() > 0.5 ? 1 : -1) * (0.9 + Math.random()),
      pts: Math.random() < 0.25 ? 100 : 40,
      color: Math.random() < 0.25 ? '#facc15' : '#f97316',
    })),
    timeLeft: 45,
    lastSec: 0,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => { setHudInfo({ timer: 45 }); }, [setHudInfo]);

  const cast = () => {
    const st = stateRef.current;
    if (paused || st.casting || st.reeling || st.ended) return;
    st.casting = true;
    sound.play('shoot');
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'Space' || e.key === 'ArrowDown') { e.preventDefault(); cast(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    return startNormalizedLoop((dt, ts) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        if (ts - st.lastSec > 1000) {
          st.lastSec = ts;
          st.timeLeft -= 1;
          setHudInfo({ timer: st.timeLeft });
          if (st.timeLeft <= 0) {
            st.ended = true;
            onGameOver(st.score, 'Fishing trip complete!');
            return;
          }
        }

        if (!st.casting && !st.reeling) {
          st.angle += st.dir * 0.028 * dt;
          if (st.angle > 1.1 || st.angle < -1.1) st.dir = -st.dir;
        } else if (st.casting) {
          st.hookLen += 5.5 * dt;
          const hx = W / 2 + Math.sin(st.angle) * st.hookLen;
          const hy = 50 + Math.cos(st.angle) * st.hookLen;
          const hitIdx = st.fish.findIndex((f) => Math.hypot(f.x - hx, f.y - hy) < 22);
          if (hitIdx !== -1) {
            st.caught = st.fish.splice(hitIdx, 1)[0];
            st.casting = false;
            st.reeling = true;
            sound.play('collect');
          } else if (hx < 10 || hx > W - 10 || hy > H - 10) {
            st.casting = false;
            st.reeling = true;
          }
        } else if (st.reeling) {
          st.hookLen -= (st.caught ? 4.2 : 6.5) * dt;
          if (st.hookLen <= 36) {
            st.hookLen = 36;
            st.reeling = false;
            if (st.caught) {
              st.score += st.caught.pts;
              setScore(st.score);
              st.fx.burst(W / 2, 54, '#fde047', 14);
              st.fx.popup(W / 2, 44, `+${st.caught.pts}`, '#fde047');
              sound.play('score');
              st.caught = null;
              st.fish.push({
                x: 50 + Math.random() * (W - 100),
                y: 140 + Math.random() * 200,
                vx: (Math.random() > 0.5 ? 1 : -1) * 1.2,
                pts: Math.random() < 0.25 ? 100 : 40,
                color: Math.random() < 0.25 ? '#facc15' : '#f97316',
              });
            }
          }
        }

        st.fish.forEach((f) => {
          f.x += f.vx * dt;
          if (f.x < 24 || f.x > W - 24) f.vx = -f.vx;
        });
      }

      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(0, 0, W, 70);
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(0, 70, W, H - 70);

      // Boat & Fisherman
      ctx.fillStyle = '#78350f';
      ctx.fillRect(W / 2 - 32, 42, 64, 18);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(W / 2 - 28, 38, 56, 6);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(W / 2 - 6, 22, 12, 16);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(W / 2 - 5, 13, 10, 9);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(W / 2 - 7, 10, 14, 4);

      const hx = W / 2 + Math.sin(st.angle) * st.hookLen;
      const hy = 50 + Math.cos(st.angle) * st.hookLen;
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(W / 2 + 10, 34); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(hx, hy, 5, 0, Math.PI * 2); ctx.fill();

      // Pixel-art Fish with tails, fins & eyes
      st.fish.forEach((f) => {
        const dir = f.vx >= 0 ? 1 : -1;
        ctx.save();
        ctx.translate(Math.round(f.x), Math.round(f.y));
        ctx.scale(dir, 1);
        ctx.fillStyle = f.color;
        ctx.fillRect(-10, -7, 20, 14);
        ctx.fillRect(-16, -9, 7, 18); // tail fin
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-3, -10, 7, 4); // dorsal fin
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(4, -4, 4, 4);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(6, -3, 2, 2);
        ctx.restore();
      });
      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onClick={cast} />
      <button className="touch-btn action" onClick={cast}>CAST HOOK (SPACE / TAP)</button>
    </div>
  );
}
