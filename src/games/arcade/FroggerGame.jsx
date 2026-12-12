import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { drawSprite, SPRITES, PALETTE } from '../../utils/pixelDraw';
import { ParticleFX } from '../../utils/canvasFX';

const COLS = 13;
const ROWS = 12;
const CELL = 34;

function makeLanes(level) {
  const mult = 1 + (level - 1) * 0.16;
  return {
    2: { type: 'log', speed: 1.4 * mult, items: [0, 4, 9], w: 3 },
    3: { type: 'log', speed: -1.8 * mult, items: [1, 6, 10], w: 2 },
    4: { type: 'log', speed: 1.5 * mult, items: [2, 8], w: 3 },
    5: { type: 'log', speed: -1.3 * mult, items: [0, 5, 9], w: 2 },
    7: { type: 'car', speed: -2.0 * mult, items: [1, 6, 10], w: 2, color: '#ef4444' },
    8: { type: 'car', speed: 2.3 * mult, items: [2, 8], w: 2, color: '#facc15' },
    9: { type: 'car', speed: -1.7 * mult, items: [0, 4, 9], w: 1, color: '#38bdf8' },
    10: { type: 'car', speed: 2.6 * mult, items: [3, 9], w: 1, color: '#f97316' },
  };
}

export function FroggerGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    frog: { x: 6, y: 11 },
    goals: [1, 4, 6, 8, 11],
    filled: [],
    lanes: makeLanes(1),
    lives: 3,
    level: 1,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 3, level: 1 });
  }, [setHudInfo]);

  const hop = (dx, dy) => {
    if (paused || stateRef.current.ended) return;
    const f = stateRef.current.frog;
    const nx = Math.max(0, Math.min(COLS - 1, f.x + dx));
    const ny = Math.max(0, Math.min(ROWS - 1, f.y + dy));
    if (nx !== f.x || ny !== f.y) {
      f.x = nx;
      f.y = ny;
      sound.play('jump');
      if (dy < 0) {
        stateRef.current.score += 10;
        setScore(stateRef.current.score);
      }
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      const m = {
        ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
        ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
        ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
        ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
      };
      if (m[e.key]) {
        e.preventDefault();
        hop(m[e.key][0], m[e.key][1]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const resetFrog = () => {
      stateRef.current.frog = { x: 6, y: 11 };
    };

    const loseLife = () => {
      const s = stateRef.current;
      s.lives -= 1;
      s.fx.burst(s.frog.x * CELL + CELL / 2, s.frog.y * CELL + CELL / 2, '#ef4444', 14);
      s.fx.triggerShake(6);
      setHudInfo({ lives: s.lives, level: s.level });
      sound.play('hit');
      if (s.lives <= 0) {
        s.ended = true;
        onGameOver(s.score, 'Watch out for traffic and the river!');
      } else {
        resetFrog();
      }
    };

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        Object.entries(st.lanes).forEach(([rowStr, lane]) => {
          const step = lane.speed * 0.013 * dt;
          lane.items = lane.items.map((pos) => {
            let next = pos + step;
            if (next > COLS + 1) next = -lane.w;
            if (next < -lane.w - 1) next = COLS;
            return next;
          });

          const r = Number(rowStr);
          if (Math.round(st.frog.y) === r) {
            if (lane.type === 'car') {
              const hit = lane.items.some((pos) => st.frog.x + 0.7 > pos && st.frog.x + 0.3 < pos + lane.w);
              if (hit) loseLife();
            } else if (lane.type === 'log') {
              const onLog = lane.items.some((pos) => st.frog.x + 0.6 > pos && st.frog.x + 0.4 < pos + lane.w);
              if (!onLog) {
                loseLife();
              } else {
                st.frog.x += step;
                if (st.frog.x < 0 || st.frog.x >= COLS) loseLife();
              }
            }
          }
        });

        // Goal row
        if (st.frog.y === 1 || st.frog.y === 0) {
          const gx = Math.round(st.frog.x);
          const match = st.goals.find((g) => Math.abs(g - gx) <= 0.6);
          if (match !== undefined && !st.filled.includes(match)) {
            st.filled.push(match);
            st.score += 100;
            setScore(st.score);
            sound.play('score');
            resetFrog();
            if (st.filled.length === st.goals.length) {
              st.level += 1;
              st.filled = [];
              st.lanes = makeLanes(st.level);
              setHudInfo({ lives: st.lives, level: st.level });
              sound.play('levelUp');
            }
          } else {
            loseLife();
          }
        }
      }

      // Draw rows
      for (let r = 0; r < ROWS; r++) {
        ctx.fillStyle =
          r <= 1 ? '#14532d' : r <= 5 ? '#1d4ed8' : r === 6 || r === 11 ? '#4d7c0f' : '#334155';
        ctx.fillRect(0, r * CELL, COLS * CELL, CELL);
      }

      // Goals (lilypad alcoves)
      st.goals.forEach((g) => {
        ctx.fillStyle = st.filled.includes(g) ? '#fde047' : '#16a34a';
        ctx.beginPath();
        ctx.arc(g * CELL + CELL / 2, CELL, CELL * 0.42, 0, Math.PI * 2);
        ctx.fill();
        if (st.filled.includes(g)) {
          drawSprite(ctx, SPRITES.frog, PALETTE, g * CELL + CELL / 2, CELL, 2);
        }
      });

      // Lanes (wood logs with bark + cars with windshields & headlights)
      Object.entries(st.lanes).forEach(([rStr, lane]) => {
        const r = Number(rStr);
        lane.items.forEach((pos) => {
          const lx = pos * CELL + 2;
          const ly = r * CELL + 5;
          const lw = lane.w * CELL - 4;
          const lh = CELL - 10;
          if (lane.type === 'log') {
            ctx.fillStyle = '#78350f';
            ctx.fillRect(lx, ly, lw, lh);
            ctx.fillStyle = '#92400e';
            ctx.fillRect(lx + 2, ly + 2, lw - 4, lh - 6);
            ctx.fillStyle = '#b45309';
            ctx.fillRect(lx + 6, ly + 5, lw - 12, 3);
          } else {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(lx + 4, ly - 2, 7, lh + 4);
            ctx.fillRect(lx + lw - 11, ly - 2, 7, lh + 4);
            ctx.fillStyle = lane.color;
            ctx.fillRect(lx, ly, lw, lh);
            ctx.fillStyle = '#0f172a';
            const frontX = lane.speed > 0 ? lx + lw - 12 : lx + 4;
            ctx.fillRect(frontX, ly + 3, 8, lh - 6);
            ctx.fillStyle = '#fde047';
            const lightX = lane.speed > 0 ? lx + lw - 3 : lx;
            ctx.fillRect(lightX, ly + 2, 3, 4);
            ctx.fillRect(lightX, ly + lh - 6, 3, 4);
          }
        });
      });

      // Crisp Pixel-Art Frog
      drawSprite(ctx, SPRITES.frog, PALETTE, st.frog.x * CELL + CELL / 2, st.frog.y * CELL + CELL / 2, 2.3);
      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-wrap">
      <canvas ref={canvasRef} width={COLS * CELL} height={ROWS * CELL} className="game-canvas" />
      <div className="touch-controls">
        <div className="touch-dpad">
          <span />
          <button className="touch-btn" onClick={() => hop(0, -1)}>▲</button>
          <span />
          <button className="touch-btn" onClick={() => hop(-1, 0)}>◀</button>
          <button className="touch-btn" onClick={() => hop(0, 1)}>▼</button>
          <button className="touch-btn" onClick={() => hop(1, 0)}>▶</button>
        </div>
      </div>
    </div>
  );
}
