import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';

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

      // Boat
      ctx.fillStyle = '#92400e';
      ctx.fillRect(W / 2 - 28, 42, 56, 20);

      const hx = W / 2 + Math.sin(st.angle) * st.hookLen;
      const hy = 50 + Math.cos(st.angle) * st.hookLen;
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(W / 2, 50); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(hx, hy, 6, 0, Math.PI * 2); ctx.fill();

      st.fish.forEach((f) => {
        ctx.fillStyle = f.color;
        ctx.fillRect(f.x - 14, f.y - 8, 28, 16);
      });
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onClick={cast} />
      <button className="touch-btn action" onClick={cast}>CAST HOOK (SPACE / TAP)</button>
    </div>
  );
}
