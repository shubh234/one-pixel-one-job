import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { drawClouds, drawSkyBackdrop, ParticleFX } from '../../utils/canvasFX';

const W = 540;
const H = 360;

function makeCastle(level) {
  const blocks = [];
  const startX = 330;
  const cols = Math.min(4, 2 + Math.floor(level / 2));
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < 3; r++) {
      blocks.push({
        x: startX + c * 42,
        y: H - 56 - r * 36,
        w: 36,
        h: 34,
        isTarget: r === 2 && c === Math.floor(cols / 2),
        alive: true,
      });
    }
  }
  return blocks;
}

export function CannonBlastGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    angle: -0.6,
    power: 9.2,
    ball: null,
    blocks: makeCastle(1),
    shotsLeft: 6,
    level: 1,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1, lives: 6, livesLabel: 'SHOTS' });
  }, [setHudInfo]);

  const fire = () => {
    const st = stateRef.current;
    if (paused || st.ended || st.ball) return;
    st.ball = {
      x: 74 + Math.cos(st.angle) * 28,
      y: H - 56 + Math.sin(st.angle) * 28,
      vx: Math.cos(st.angle) * st.power,
      vy: Math.sin(st.angle) * st.power,
    };
    sound.play('shoot');
  };

  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      const st = stateRef.current;
      if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); st.angle = Math.max(-1.35, st.angle - 0.06); }
      else if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); st.angle = Math.min(-0.15, st.angle + 0.06); }
      else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); st.power = Math.min(12.5, st.power + 0.4); }
      else if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); st.power = Math.max(5.5, st.power - 0.4); }
      else if (e.code === 'Space') { e.preventDefault(); fire(); }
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

      if (!paused && st.ball) {
        const b = st.ball;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vy += 0.22 * dt;

        for (const blk of st.blocks) {
          if (blk.alive && b.x + 8 > blk.x && b.x - 8 < blk.x + blk.w && b.y + 8 > blk.y && b.y - 8 < blk.y + blk.h) {
            blk.alive = false;
            st.score += blk.isTarget ? 200 : 50;
            setScore(st.score);
            st.fx.burst(blk.x + blk.w / 2, blk.y + blk.h / 2, blk.isTarget ? '#facc15' : '#94a3b8', 16);
            sound.play(blk.isTarget ? 'levelUp' : 'score');
            st.ball = null;
            break;
          }
        }

        if (st.ball && (b.x > W + 20 || b.y > H - 24)) {
          st.fx.burst(b.x, Math.min(H - 24, b.y), '#94a3b8', 8);
          st.ball = null;
        }

        if (!st.ball) {
          if (st.blocks.every((blk) => !blk.alive || !blk.isTarget)) {
            st.level += 1;
            st.shotsLeft = 6;
            st.blocks = makeCastle(st.level);
            setHudInfo({ level: st.level, lives: st.shotsLeft, livesLabel: 'SHOTS' });
            sound.play('levelUp');
          } else {
            st.shotsLeft -= 1;
            setHudInfo({ level: st.level, lives: st.shotsLeft, livesLabel: 'SHOTS' });
            if (st.shotsLeft <= 0) {
              st.ended = true;
              sound.play('hit');
              onGameOver(st.score, 'Out of cannonballs!');
            }
          }
        }
      }

      drawSkyBackdrop(ctx, W, H, '#0284c7', '#bae6fd');
      drawClouds(ctx, W, 24);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(0, H - 26, W, 26);

      // Dotted trajectory guide
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let t = 2; t <= 16; t += 2) {
        const px = 74 + Math.cos(st.angle) * st.power * t;
        const py = H - 56 + Math.sin(st.angle) * st.power * t + 0.11 * t * t;
        ctx.fillRect(px - 2, py - 2, 4, 4);
      }

      // Cannon on wooden carriage
      ctx.save();
      ctx.translate(74, H - 56);
      ctx.rotate(st.angle);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-6, -8, 36, 16);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(26, -9, 5, 18);
      ctx.restore();
      ctx.fillStyle = '#78350f';
      ctx.beginPath(); ctx.arc(70, H - 40, 14, 0, Math.PI * 2); ctx.fill();

      // Castle blocks & Gold Crown target
      st.blocks.forEach((blk) => {
        if (!blk.alive) return;
        ctx.fillStyle = blk.isTarget ? '#facc15' : '#64748b';
        ctx.fillRect(blk.x, blk.y, blk.w, blk.h);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.strokeRect(blk.x, blk.y, blk.w, blk.h);
      });

      if (st.ball) {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(st.ball.x, st.ball.y, 8, 0, Math.PI * 2); ctx.fill();
      }

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={fire} />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => { stateRef.current.angle = Math.max(-1.35, stateRef.current.angle - 0.1); }}>AIM UP</button>
          <button className="touch-btn wide" onPointerDown={fire}>FIRE!</button>
          <button className="touch-btn" onPointerDown={() => { stateRef.current.angle = Math.min(-0.15, stateRef.current.angle + 0.1); }}>AIM DN</button>
        </div>
      </div>
    </div>
  );
}
