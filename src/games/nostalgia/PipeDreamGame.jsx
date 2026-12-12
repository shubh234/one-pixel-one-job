import React, { useState, useEffect, useCallback } from 'react';
import { sound } from '../../utils/sound';

// Exits: 0=Top, 1=Right, 2=Bottom, 3=Left
const TYPES = [
  { id: 'straight', exits: [0, 2], label: '┃' },
  { id: 'straightH', exits: [1, 3], label: '━' },
  { id: 'curveNE', exits: [0, 1], label: '┗' },
  { id: 'curveSE', exits: [1, 2], label: '┏' },
  { id: 'curveSW', exits: [2, 3], label: '┓' },
  { id: 'curveNW', exits: [3, 0], label: '┛' },
  { id: 'cross', exits: [0, 1, 2, 3], label: '╋' },
];

const SIZE = 6;
const OPPOSITE = { 0: 2, 1: 3, 2: 0, 3: 1 };
const DIR_DELTA = { 0: [-1, 0], 1: [0, 1], 2: [1, 0], 3: [0, -1] };

function randomPipe() {
  return TYPES[Math.floor(Math.random() * TYPES.length)];
}

function makeStartGrid() {
  const g = Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => ({ pipe: null, filled: false })));
  g[0][0] = { pipe: TYPES[1], filled: true }; // Start horizontal pipe at (0,0)
  return g;
}

function traceFlow(grid) {
  const next = grid.map((row) => row.map((cell) => ({ ...cell, filled: false })));
  if (!next[0][0].pipe) return { next, count: 0 };

  const visited = new Set(['0,0']);
  const q = [[0, 0, 3]]; // entered from left (3)
  next[0][0].filled = true;
  let count = 1;

  while (q.length > 0) {
    const [r, c, enterFrom] = q.shift();
    const pipe = next[r][c].pipe;
    if (!pipe || !pipe.exits.includes(enterFrom)) continue;

    for (const ex of pipe.exits) {
      if (ex === enterFrom && pipe.id !== 'cross') continue;
      const [dr, dc] = DIR_DELTA[ex];
      const nr = r + dr;
      const nc = c + dc;
      const key = `${nr},${nc}`;
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && !visited.has(key)) {
        const neighbor = next[nr][nc].pipe;
        const opp = OPPOSITE[ex];
        if (neighbor && neighbor.exits.includes(opp)) {
          visited.add(key);
          next[nr][nc].filled = true;
          count++;
          q.push([nr, nc, opp]);
        }
      }
    }
  }
  return { next, count };
}

export function PipeDreamGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [grid, setGrid] = useState(makeStartGrid);
  const [queue, setQueue] = useState(() => [randomPipe(), randomPipe(), randomPipe()]);
  const [timer, setTimer] = useState(18);
  const [level, setLevel] = useState(1);

  useEffect(() => {
    setHudInfo({ level });
  }, [level, setHudInfo]);

  const flushFlow = useCallback((curGrid) => {
    const { next, count } = traceFlow(curGrid);
    setGrid(next);
    const needed = 4 + level;
    if (count < needed) {
      sound.play('hit');
      onGameOver(score, `Water only reached ${count} pipes (needed ${needed} connected from IN).`);
      return;
    }
    const bonus = count * 50;
    setScore(score + bonus);
    sound.play('levelUp');
    const nl = level + 1;
    setLevel(nl);
    setGrid(makeStartGrid());
    setTimer(Math.max(10, 19 - nl));
  }, [level, score, setScore, onGameOver]);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          flushFlow(grid);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [paused, grid, flushFlow]);

  const placePipe = (r, c) => {
    if (paused || (r === 0 && c === 0)) return;
    const raw = grid.map((row) => row.map((cell) => ({ ...cell })));
    raw[r][c] = { pipe: queue[0], filled: false };
    const { next } = traceFlow(raw);
    setGrid(next);
    setQueue([...queue.slice(1), randomPipe()]);
    setScore(score + 20);
    sound.play('click');
  };

  const connectedCount = grid.flat().filter((c) => c.filled).length;

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', minWidth: 330 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: 10 }}>
        <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 11, color: '#38bdf8' }}>
          NEXT: {queue.map((q) => q.label).join('  ')}
        </div>
        <div style={{ fontFamily: 'var(--mono-font)', fontSize: 12, color: timer > 4 ? '#facc15' : '#ef4444' }}>
          FLOW: {timer}s · {connectedCount}/{4 + level}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${SIZE}, 46px)`, gap: 4 }}>
        {grid.map((row, r) =>
          row.map((cell, c) => (
            <button
              key={`${r}-${c}`}
              onClick={() => placePipe(r, c)}
              style={{
                width: 46,
                height: 46,
                background: cell.filled ? '#0284c7' : cell.pipe ? '#1e3a8a' : '#1e293b',
                border: r === 0 && c === 0 ? '2px solid #22c55e' : cell.filled ? '2px solid #7dd3fc' : '1.5px solid #475569',
                color: cell.filled ? '#e0f2fe' : cell.pipe ? '#38bdf8' : '#64748b',
                fontSize: 24,
                fontWeight: 800,
                display: 'grid',
                placeItems: 'center',
                cursor: r === 0 && c === 0 ? 'default' : 'pointer',
              }}
            >
              {cell.pipe ? cell.pipe.label : '+'}
            </button>
          ))
        )}
      </div>

      <button className="pixel-btn primary-btn sm-btn" onClick={() => flushFlow(grid)}>
        FLUSH WATER NOW!
      </button>
    </div>
  );
}
