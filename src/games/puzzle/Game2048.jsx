import React, { useCallback, useEffect, useRef, useState } from 'react';
import { sound } from '../../utils/sound';

const emptyGrid = () => Array.from({ length: 4 }, () => Array(4).fill(0));

function addRandom(grid) {
  const empty = [];
  grid.forEach((row, r) => row.forEach((v, c) => v === 0 && empty.push([r, c])));
  if (!empty.length) return { grid, spawned: null };
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const next = grid.map((row) => [...row]);
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return { grid: next, spawned: `${r},${c}` };
}

function slideRow(row) {
  const vals = row.filter(Boolean);
  let gained = 0;
  for (let i = 0; i < vals.length - 1; i++) {
    if (vals[i] === vals[i + 1]) {
      vals[i] *= 2;
      gained += vals[i];
      vals.splice(i + 1, 1);
    }
  }
  while (vals.length < 4) vals.push(0);
  return { row: vals, gained };
}

function canMove(g) {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (g[r][c] === 0) return true;
      if (r < 3 && g[r][c] === g[r + 1][c]) return true;
      if (c < 3 && g[r][c] === g[r][c + 1]) return true;
    }
  }
  return false;
}

const TILE_STYLE = {
  0: ['#cdc1b4', '#776e65'],
  2: ['#eee4da', '#776e65'],
  4: ['#ede0c8', '#776e65'],
  8: ['#f2b179', '#fff'],
  16: ['#f59563', '#fff'],
  32: ['#f67c5f', '#fff'],
  64: ['#f65e3b', '#fff'],
  128: ['#edcf72', '#fff'],
  256: ['#edcc61', '#fff'],
  512: ['#edc850', '#fff'],
  1024: ['#edc53f', '#fff'],
  2048: ['#c6f432', '#17121f'],
};

export function Game2048({ score, setScore, paused, onGameOver }) {
  const [grid, setGrid] = useState(() => addRandom(addRandom(emptyGrid()).grid).grid);
  const [moveTick, setMoveTick] = useState(0);
  const [lastSpawn, setLastSpawn] = useState(null);
  const touchStartRef = useRef(null);

  const move = useCallback(
    (dir) => {
      if (paused) return;
      let next = grid.map((r) => [...r]);
      let gained = 0;

      const rotateCW = (g) => g[0].map((_, i) => g.map((r) => r[i]).reverse());
      const times = dir === 'left' ? 0 : dir === 'down' ? 1 : dir === 'right' ? 2 : 3;
      for (let i = 0; i < times; i++) next = rotateCW(next);

      next = next.map((row) => {
        const res = slideRow(row);
        gained += res.gained;
        return res.row;
      });

      for (let i = 0; i < (4 - times) % 4; i++) next = rotateCW(next);

      if (JSON.stringify(next) === JSON.stringify(grid)) return;

      const { grid: withTile, spawned } = addRandom(next);
      setGrid(withTile);
      setLastSpawn(spawned);
      setMoveTick((t) => t + 1);

      const nextScore = score + gained;
      if (gained > 0) {
        setScore(nextScore);
        sound.play('collect');
      } else {
        sound.play('move');
      }

      if (!canMove(withTile)) {
        onGameOver(nextScore, 'No more valid merges left!');
      }
    },
    [grid, paused, score, setScore, onGameOver]
  );

  useEffect(() => {
    const onKey = (e) => {
      const m = {
        ArrowLeft: 'left', a: 'left', A: 'left',
        ArrowRight: 'right', d: 'right', D: 'right',
        ArrowUp: 'up', w: 'up', W: 'up',
        ArrowDown: 'down', s: 'down', S: 'down',
      };
      if (m[e.key]) {
        e.preventDefault();
        move(m[e.key]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  const onTouchStart = (e) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const onTouchEnd = (e) => {
    if (!touchStartRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
    else move(dy > 0 ? 'down' : 'up');
  };

  return (
    <div className="board-panel" style={{ background: '#faf8ef' }}>
      <div
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(60px, 76px))',
          gap: 8,
          padding: 10,
          background: '#bbada0',
          border: '3px solid #24221d',
          borderRadius: 12,
          touchAction: 'none',
        }}
      >
        {grid.map((row, r) =>
          row.map((v, c) => {
            const [bg, fg] = TILE_STYLE[v] || ['#3c3a32', '#fff'];
            const isNew = lastSpawn === `${r},${c}`;
            return (
              <div
                key={`${r}-${c}-${isNew ? moveTick : 0}`}
                className={v > 0 ? 'tile-pop' : ''}
                style={{
                  aspectRatio: '1',
                  background: bg,
                  color: fg,
                  display: 'grid',
                  placeItems: 'center',
                  fontFamily: 'var(--pixel-font)',
                  fontSize: v >= 1024 ? 14 : v >= 100 ? 17 : 20,
                  borderRadius: 8,
                  border: '2px solid rgba(0,0,0,0.14)',
                  transition: 'background-color 0.14s ease, transform 0.14s ease',
                }}
              >
                {v || ''}
              </div>
            );
          })
        )}
      </div>
      <div className="touch-controls">
        <div className="touch-dpad">
          <span />
          <button className="touch-btn" onClick={() => move('up')}>▲</button>
          <span />
          <button className="touch-btn" onClick={() => move('left')}>◀</button>
          <button className="touch-btn" onClick={() => move('down')}>▼</button>
          <button className="touch-btn" onClick={() => move('right')}>▶</button>
        </div>
      </div>
    </div>
  );
}
