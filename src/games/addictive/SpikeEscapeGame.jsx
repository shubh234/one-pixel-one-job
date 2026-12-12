import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 400;
const H = 440;
const WALL_W = 28;

export function SpikeEscapeGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    px: W / 2,
    py: H / 2,
    vx: 3.4,
    vy: -2,
    spikesLeft: [90, 220],
    spikesRight: [140, 300],
    coin: { x: W / 2, y: 120 },
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  const flap = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    st.vy = -5.9;
    sound.play('jump');
  };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') && !paused) {
        e.preventDefault();
        flap();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const rollSpikes = (count) => {
      const slots = [55, 115, 175, 235, 295, 355];
      slots.sort(() => Math.random() - 0.5);
      return slots.slice(0, count);
    };

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        st.vy += 0.27 * dt;
        st.px += st.vx * dt;
        st.py += st.vy * dt;

        if (st.py < 28 || st.py > H - 28) {
          st.ended = true;
          st.fx.burst(st.px, st.py, '#ef4444', 18);
          sound.play('hit');
          onGameOver(st.score, 'Hit the ceiling or floor spikes!');
          return;
        }

        // Wall bounce + spike check
        const count = Math.min(4, 2 + Math.floor(st.score / 50));
        if (st.px - 12 <= WALL_W) {
          if (st.spikesLeft.some((sy) => Math.abs(st.py - sy) < 18)) {
            st.ended = true;
            st.fx.burst(st.px, st.py, '#ef4444', 18);
            sound.play('hit');
            onGameOver(st.score, 'Impaled on a left wall spike!');
            return;
          }
          st.px = WALL_W + 12;
          st.vx = Math.abs(st.vx) + 0.04;
          st.score += 10;
          setScore(st.score);
          setHudInfo({ level: Math.floor(st.score / 50) + 1 });
          st.spikesRight = rollSpikes(count);
          sound.play('score');
        } else if (st.px + 12 >= W - WALL_W) {
          if (st.spikesRight.some((sy) => Math.abs(st.py - sy) < 18)) {
            st.ended = true;
            st.fx.burst(st.px, st.py, '#ef4444', 18);
            sound.play('hit');
            onGameOver(st.score, 'Impaled on a right wall spike!');
            return;
          }
          st.px = W - WALL_W - 12;
          st.vx = -(Math.abs(st.vx) + 0.04);
          st.score += 10;
          setScore(st.score);
          setHudInfo({ level: Math.floor(st.score / 50) + 1 });
          st.spikesLeft = rollSpikes(count);
          sound.play('score');
        }

        if (Math.hypot(st.px - st.coin.x, st.py - st.coin.y) < 20) {
          st.score += 20;
          setScore(st.score);
          st.fx.burst(st.coin.x, st.coin.y, '#facc15', 12);
          sound.play('collect');
          st.coin = { x: 80 + Math.random() * (W - 160), y: 70 + Math.random() * (H - 140) };
        }
      }

      // Dungeon shaft background
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 0, WALL_W, H);
      ctx.fillRect(W - WALL_W, 0, WALL_W, H);

      // Top & bottom spikes
      ctx.fillStyle = '#ef4444';
      for (let x = WALL_W; x < W - WALL_W; x += 20) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 10, 16); ctx.lineTo(x + 20, 0); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + 10, H - 16); ctx.lineTo(x + 20, H); ctx.fill();
      }
      st.spikesLeft.forEach((sy) => {
        ctx.beginPath(); ctx.moveTo(WALL_W, sy - 11); ctx.lineTo(WALL_W + 18, sy); ctx.lineTo(WALL_W, sy + 11); ctx.fill();
      });
      st.spikesRight.forEach((sy) => {
        ctx.beginPath(); ctx.moveTo(W - WALL_W, sy - 11); ctx.lineTo(W - WALL_W - 18, sy); ctx.lineTo(W - WALL_W, sy + 11); ctx.fill();
      });

      // Gold coin
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(st.coin.x, st.coin.y, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(st.coin.x - 2, st.coin.y - 4, 3, 8);

      // Winged Pixel Bat/Bird Ninja
      ctx.save();
      ctx.translate(st.px, st.py);
      ctx.scale(Math.sign(st.vx) || 1, 1);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-10, -9, 20, 18);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(2, -6, 6, 6);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(5, -4, 3, 3);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(10, -2, 6, 4); // beak
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(-12, st.vy < 0 ? -4 : 0, 8, 7); // wing
      ctx.restore();

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={flap} />
      <div className="touch-pad">
        <button className="touch-btn wide" onPointerDown={flap}>FLAP (SPACE)</button>
      </div>
    </div>
  );
}
