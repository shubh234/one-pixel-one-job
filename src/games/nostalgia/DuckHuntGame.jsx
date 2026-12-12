import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { drawClouds, drawSkyBackdrop, ParticleFX } from '../../utils/canvasFX';

const W = 500;
const H = 360;

export function DuckHuntGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    ducks: [],
    popups: [],
    spawnT: 20,
    escaped: 0,
    wing: 0,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 5, level: 1 });
  }, [setHudInfo]);

  const shootAt = (e) => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const y = ((e.clientY - rect.top) / rect.height) * H;
    sound.play('shoot');

    let hitAny = false;
    st.ducks = st.ducks.filter((d) => {
      if (Math.hypot(d.x - x, d.y - y) < 24) {
        hitAny = true;
        const pts = d.fast ? 150 : 100;
        st.score += pts;
        setScore(st.score);
        setHudInfo({ lives: 5 - st.escaped, level: Math.floor(st.score / 500) + 1 });
        st.popups.push({ x: d.x, y: d.y - 10, text: `+${pts}`, life: 28 });
        st.fx.burst(d.x, d.y, '#fde047', 16);
        sound.play('score');
        return false;
      }
      return true;
    });
    if (!hitAny) st.fx.burst(x, y, '#ffffff', 5);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        st.wing += 0.35 * dt;
        st.spawnT -= dt;
        if (st.spawnT <= 0 && st.ducks.length < 3) {
          st.spawnT = Math.max(26, 62 - st.score / 80);
          const fast = Math.random() < 0.3;
          const fromL = Math.random() < 0.5;
          st.ducks.push({
            x: fromL ? 20 : W - 20,
            y: H - 80,
            vx: (fromL ? 1 : -1) * (fast ? 3.4 : 2.1 + Math.min(1.5, st.score / 900)),
            vy: -(1.4 + Math.random() * 1.4),
            fast,
          });
        }

        st.ducks = st.ducks.filter((d) => {
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          if (d.x < 16 || d.x > W - 16) d.vx *= -1;
          if (d.y < -20) {
            st.escaped += 1;
            setHudInfo({ lives: Math.max(0, 5 - st.escaped), level: Math.floor(st.score / 500) + 1 });
            sound.play('hit');
            if (st.escaped >= 5) {
              st.ended = true;
              onGameOver(st.score, '5 ducks flew away!');
            }
            return false;
          }
          return true;
        });
      }

      drawSkyBackdrop(ctx, W, H, '#0284c7', '#7dd3fc');
      drawClouds(ctx, W, 14);

      // Ducks
      st.ducks.forEach((d) => {
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.scale(Math.sign(d.vx) || 1, 1);
        ctx.fillStyle = d.fast ? '#ef4444' : '#15803d';
        ctx.fillRect(-10, -6, 18, 12);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(8, -4, 7, 4); // beak
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-4, Math.sin(st.wing) * 4 - 4, 10, 6); // flapping wing
        ctx.restore();
      });

      // Foreground grass & bushes
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(0, H - 54, W, 54);
      ctx.fillStyle = '#22c55e';
      for (let x = 0; x < W; x += 24) {
        ctx.beginPath(); ctx.arc(x + 12, H - 54, 14, Math.PI, 0); ctx.fill();
      }

      st.fx.updateAndDraw(ctx, dt);
      st.popups = st.popups.filter((pop) => {
        pop.y -= 0.7 * dt;
        pop.life -= dt;
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 13px "Courier New", monospace';
        ctx.fillText(pop.text, pop.x, pop.y);
        return pop.life > 0;
      });
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={shootAt} />
    </div>
  );
}
