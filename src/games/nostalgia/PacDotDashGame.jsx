import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 540;
const H = 300;
const LANES = [80, 150, 220];

export function PacDotDashGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    lane: 1,
    mouth: 0,
    power: 0,
    items: [],
    spawnT: 20,
    scroll: 0,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  const moveLane = (dl) => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    st.lane = Math.max(0, Math.min(2, st.lane + dl));
    sound.play('click');
  };

  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); moveLane(-1); }
      else if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); moveLane(1); }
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

      const speed = Math.min(7.2, 3.6 + st.score / 250);
      if (!paused) {
        st.mouth += 0.25 * dt;
        st.scroll += speed * dt;
        if (st.power > 0) st.power = Math.max(0, st.power - dt);

        st.spawnT -= dt;
        if (st.spawnT <= 0) {
          st.spawnT = 22 + Math.random() * 14;
          const lane = Math.floor(Math.random() * 3);
          const r = Math.random();
          const type = r < 0.28 ? 'ghost' : r < 0.4 ? 'power' : 'dot';
          st.items.push({ x: W + 24, lane, type, color: ['#ef4444', '#f472b6', '#38bdf8'][lane] });
        }

        const py = LANES[st.lane];
        st.items = st.items.filter((it) => {
          it.x -= speed * dt;
          if (Math.abs(it.x - 84) < 22 && it.lane === st.lane) {
            if (it.type === 'ghost') {
              if (st.power > 0) {
                st.score += 100;
                setScore(st.score);
                st.fx.burst(84, py, '#38bdf8', 14);
                sound.play('score');
                return false;
              }
              st.ended = true;
              st.fx.burst(84, py, '#facc15', 18);
              sound.play('hit');
              onGameOver(st.score, 'Crashed into a neon ghost!');
              return false;
            } else {
              st.score += it.type === 'power' ? 50 : 15;
              if (it.type === 'power') st.power = 260;
              setScore(st.score);
              setHudInfo({ level: Math.floor(st.score / 200) + 1 });
              st.fx.burst(84, py, '#fde047', 8);
              sound.play(it.type === 'power' ? 'powerUp' : 'collect');
              return false;
            }
          }
          return it.x > -30;
        });
      }

      ctx.fillStyle = '#040814';
      ctx.fillRect(0, 0, W, H);

      // Neon lane rails
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 2;
      [44, 115, 185, 256].forEach((y) => {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      });

      // Items
      st.items.forEach((it) => {
        const iy = LANES[it.lane];
        if (it.type === 'dot') {
          ctx.fillStyle = '#fde68a';
          ctx.beginPath(); ctx.arc(it.x, iy, 5, 0, Math.PI * 2); ctx.fill();
        } else if (it.type === 'power') {
          ctx.fillStyle = '#fef08a';
          ctx.beginPath(); ctx.arc(it.x, iy, 10, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = st.power > 0 ? '#2563eb' : it.color;
          ctx.beginPath(); ctx.arc(it.x, iy - 2, 12, Math.PI, 0);
          ctx.lineTo(it.x + 12, iy + 11); ctx.lineTo(it.x - 12, iy + 11); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(it.x - 6, iy - 6, 4, 4);
          ctx.fillRect(it.x + 2, iy - 6, 4, 4);
        }
      });

      // Pac-Man hero
      const py = LANES[st.lane];
      const open = 0.12 + Math.abs(Math.sin(st.mouth)) * 0.45;
      ctx.fillStyle = st.power > 0 ? '#38bdf8' : '#facc15';
      ctx.beginPath();
      ctx.moveTo(84, py);
      ctx.arc(84, py, 15, open, Math.PI * 2 - open);
      ctx.closePath();
      ctx.fill();

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn wide" onPointerDown={() => moveLane(-1)}>LANE UP</button>
          <button className="touch-btn wide" onPointerDown={() => moveLane(1)}>LANE DOWN</button>
        </div>
      </div>
    </div>
  );
}
