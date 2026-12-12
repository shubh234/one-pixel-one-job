import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 400;
const H = 460;
const BLOCK_H = 24;

export function StackTowerGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    stack: [{ x: 110, w: 180, color: '#38bdf8' }],
    moving: { x: 20, w: 180, vx: 3.1, color: '#a855f7' },
    offcuts: [],
    combo: 0,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  const drop = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    const top = st.stack[st.stack.length - 1];
    const m = st.moving;
    const overlapL = Math.max(top.x, m.x);
    const overlapR = Math.min(top.x + top.w, m.x + m.w);
    const overlapW = overlapR - overlapL;

    if (overlapW <= 4) {
      st.ended = true;
      st.fx.burst(m.x + m.w / 2, H - 50 - st.stack.length * BLOCK_H, '#ef4444', 20);
      sound.play('hit');
      onGameOver(st.score, 'Missed the tower completely!');
      return;
    }

    const perfect = Math.abs(m.x - top.x) < 6;
    const finalX = perfect ? top.x : overlapL;
    const finalW = perfect ? top.w : overlapW;

    if (!perfect) {
      st.combo = 0;
      const cutX = m.x < top.x ? m.x : overlapR;
      const cutW = m.w - overlapW;
      st.offcuts.push({ x: cutX, y: H - 40 - st.stack.length * BLOCK_H, w: cutW, vy: 0, color: m.color });
    } else {
      st.combo += 1;
      st.fx.burst(finalX + finalW / 2, H - 40 - st.stack.length * BLOCK_H, '#fde047', 14);
    }

    st.stack.push({ x: finalX, w: finalW, color: m.color });
    st.score += perfect ? 20 + st.combo * 5 : 10;
    setScore(st.score);
    setHudInfo({ level: st.stack.length });
    sound.play(perfect ? 'levelUp' : 'score');

    const hue = (st.stack.length * 28) % 360;
    st.moving = {
      x: st.stack.length % 2 === 0 ? 10 : W - finalW - 10,
      w: finalW,
      vx: (st.stack.length % 2 === 0 ? 1 : -1) * Math.min(6.4, 3.1 + st.stack.length * 0.14),
      color: `hsl(${hue}, 82%, 58%)`,
    };
  };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.code === 'Space' || e.key === 'ArrowDown') && !paused) {
        e.preventDefault();
        drop();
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
        st.moving.x += st.moving.vx * dt;
        if (st.moving.x < 8) { st.moving.x = 8; st.moving.vx = Math.abs(st.moving.vx); }
        if (st.moving.x + st.moving.w > W - 8) { st.moving.x = W - 8 - st.moving.w; st.moving.vx = -Math.abs(st.moving.vx); }

        st.offcuts = st.offcuts.filter((o) => {
          o.vy += 0.35 * dt;
          o.y += o.vy * dt;
          return o.y < H + 40;
        });
      }

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);

      const camShift = Math.max(0, (st.stack.length - 10) * BLOCK_H);
      const drawBevel = (x, y, w, color) => {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, BLOCK_H - 2);
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(x, y, w, 5);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(x, y + BLOCK_H - 6, w, 4);
      };

      st.stack.forEach((b, i) => {
        const y = H - 36 - i * BLOCK_H + camShift;
        if (y < H + 30 && y > -30) drawBevel(b.x, y, b.w, b.color);
      });

      const my = H - 36 - st.stack.length * BLOCK_H + camShift;
      drawBevel(st.moving.x, my, st.moving.w, st.moving.color);

      st.offcuts.forEach((o) => drawBevel(o.x, o.y + camShift, o.w, o.color));
      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={drop} />
      <div className="touch-pad">
        <button className="touch-btn wide" onPointerDown={drop}>DROP BLOCK (SPACE)</button>
      </div>
    </div>
  );
}
