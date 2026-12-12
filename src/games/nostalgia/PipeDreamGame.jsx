import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';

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

function randomPipe() {
  return TYPES[Math.floor(Math.random() * TYPES.length)];
}

export function PipeDreamGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [grid, setGrid] = useState(() =>
    Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => ({ pipe: null, filled: false })))
  );
  const [queue, setQueue] = useState(() => [randomPipe(), randomPipe(), randomPipe()]);
  const [timer, setTimer] = useState(12);
  const [flowStarted, setFlowStarted] = useState(false);

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          setFlowStarted(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [paused]);

  const placePipe = (r, c) => {
    if (paused) return;
    const next = grid.map((row) => row.map((cell) => ({ ...cell })));
    next[r][c] = { pipe: queue[0], filled: r === 0 && c === 0 };
    setGrid(next);
    setQueue([...queue.slice(1), randomPipe()]);
    setScore(score + 20);
    sound.play('click');
  };

  const flowStep = () => {
    if (paused) return;
    const filledCount = grid.flat().filter((cell) => cell.pipe).length;
    if (filledCount < 5) {
      sound.play('hit');
      onGameOver(score, `Pipe network too short (${filledCount} pipes placed).`);
      return;
    }
    const bonus = filledCount * 40;
    setScore(score + bonus);
    sound.play('levelUp');
    setGrid(Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => ({ pipe: null, filled: false }))));
    setTimer(12);
    setFlowStarted(false);
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', minWidth: 330 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: 10 }}>
        <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 11, color: '#38bdf8' }}>
          NEXT: {queue.map((q) => q.label).join('  ')}
        </div>
        <div style={{ fontFamily: 'var(--mono-font)', fontSize: 12, color: timer > 0 ? '#facc15' : '#22c55e' }}>
          {timer > 0 ? `FLOW IN ${timer}s` : 'READY TO FLUSH!'}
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
                background: cell.pipe ? '#1e3a8a' : '#1e293b',
                border: r === 0 && c === 0 ? '2px solid #22c55e' : '1.5px solid #475569',
                color: cell.pipe ? '#38bdf8' : '#64748b',
                fontSize: 22,
                fontWeight: 800,
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              {cell.pipe ? cell.pipe.label : (r === 0 && c === 0 ? 'IN' : '+')}
            </button>
          ))
        )}
      </div>

      <button className="pixel-btn primary-btn sm-btn" onClick={flowStep}>
        {flowStarted ? 'FLUSH WATER!' : 'TEST FLOW'}
      </button>
    </div>
  );
}
