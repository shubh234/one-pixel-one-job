import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';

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

      // Goals
      st.goals.forEach((g) => {
        ctx.fillStyle = st.filled.includes(g) ? '#fde047' : '#22c55e';
        ctx.fillRect(g * CELL + 4, 6, CELL - 8, CELL * 1.5);
      });

      // Lanes
      Object.entries(st.lanes).forEach(([rStr, lane]) => {
        const r = Number(rStr);
        lane.items.forEach((pos) => {
          ctx.fillStyle = lane.type === 'log' ? '#92400e' : lane.color;
          ctx.fillRect(pos * CELL + 2, r * CELL + 5, lane.w * CELL - 4, CELL - 10);
        });
      });

      // Frog
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(st.frog.x * CELL + 6, st.frog.y * CELL + 6, CELL - 12, CELL - 12);
      ctx.fillStyle = '#052e16';
      ctx.fillRect(st.frog.x * CELL + 9, st.frog.y * CELL + 8, 4, 4);
      ctx.fillRect(st.frog.x * CELL + 20, st.frog.y * CELL + 8, 4, 4);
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
