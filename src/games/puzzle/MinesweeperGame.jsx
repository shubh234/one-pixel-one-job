import React, { useEffect, useState } from 'react';
import { sound } from '../../utils/sound';

const LEVELS = [
  { size: 8, mines: 7 },
  { size: 9, mines: 10 },
  { size: 10, mines: 14 },
];

function generateBoard(size, mineCount, safeIdx) {
  const mines = Array(size * size).fill(false);
  let placed = 0;
  while (placed < mineCount) {
    const idx = Math.floor(Math.random() * size * size);
    if (idx !== safeIdx && !mines[idx]) {
      mines[idx] = true;
      placed += 1;
    }
  }
  return mines;
}

function neighbors(size, idx) {
  const r = Math.floor(idx / size);
  const c = idx % size;
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size) out.push(nr * size + nc);
    }
  }
  return out;
}

export function MinesweeperGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [level, setLevel] = useState(1);
  const { size, mines: mineCount } = LEVELS[level - 1];
  const [mines, setMines] = useState(null);
  const [revealed, setRevealed] = useState(new Set());
  const [flags, setFlags] = useState(new Set());
  const [flagMode, setFlagMode] = useState(false);

  useEffect(() => {
    setHudInfo({ level: `${level}/3` });
  }, [level, setHudInfo]);

  const countMines = (grid, idx) => neighbors(size, idx).filter((n) => grid[n]).length;

  const reveal = (idx) => {
    if (paused) return;
    if (flagMode) {
      toggleFlag(idx);
      return;
    }
    if (flags.has(idx) || revealed.has(idx)) return;

    const grid = mines || generateBoard(size, mineCount, idx);
    if (!mines) setMines(grid);

    if (grid[idx]) {
      const nextRev = new Set(revealed);
      grid.forEach((m, i) => m && nextRev.add(i));
      setRevealed(nextRev);
      sound.play('hit');
      onGameOver(score, 'Boom! You stepped on a mine.');
      return;
    }

    const nextRev = new Set(revealed);
    const queue = [idx];
    while (queue.length) {
      const cur = queue.shift();
      if (nextRev.has(cur) || flags.has(cur)) continue;
      nextRev.add(cur);
      if (countMines(grid, cur) === 0) {
        neighbors(size, cur).forEach((n) => {
          if (!nextRev.has(n) && !grid[n]) queue.push(n);
        });
      }
    }

    setRevealed(nextRev);
    const pts = score + (nextRev.size - revealed.size) * 10;
    setScore(pts);
    sound.play('collect');

    if (nextRev.size >= size * size - mineCount) {
      if (level >= 3) {
        onGameOver(pts + 300, 'Cleared all 3 Minesweeper boards!', 'SWEEPER MASTER!');
      } else {
        sound.play('levelUp');
        setLevel((l) => l + 1);
        setMines(null);
        setRevealed(new Set());
        setFlags(new Set());
      }
    }
  };

  const toggleFlag = (idx) => {
    if (paused || revealed.has(idx)) return;
    const next = new Set(flags);
    if (next.has(idx)) next.delete(idx);
    else next.add(idx);
    setFlags(next);
    sound.play('click');
  };

  const numColors = ['', '#2563eb', '#16a34a', '#dc2626', '#7c3aed', '#b45309', '#0891b2', '#111', '#64748b'];

  return (
    <div className="board-panel">
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', fontFamily: 'var(--mono-font)', fontSize: 12 }}>
        <span>Level {level}/3 · Mines: <strong>{mineCount - flags.size}</strong></span>
        <button
          className={`pixel-btn sm-btn ${flagMode ? 'primary-btn' : ''}`}
          onClick={() => setFlagMode((f) => !f)}
        >
          {flagMode ? 'FLAG: ON' : 'FLAG: OFF'}
        </button>
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${size}, minmax(26px, 34px))`,
          gap: 3,
          padding: 6,
          background: '#94a3b8',
          border: '3px solid #24221d',
          borderRadius: 10,
        }}
      >
        {Array.from({ length: size * size }, (_, i) => {
          const isRev = revealed.has(i);
          const isFlag = flags.has(i);
          const isMine = mines && mines[i];
          const n = mines && isRev && !isMine ? countMines(mines, i) : 0;
          return (
            <button
              key={`${level}-${i}`}
              onClick={() => reveal(i)}
              onContextMenu={(e) => {
                e.preventDefault();
                toggleFlag(i);
              }}
              className={isRev ? 'gem-tile pop' : 'gem-tile'}
              style={{
                aspectRatio: '1',
                border: isRev ? '1px solid #cbd5e1' : '2px solid #475569',
                borderRadius: 4,
                background: isRev ? (isMine ? '#ef4444' : '#f1f5f9') : '#cbd5e1',
                fontFamily: 'var(--pixel-font)',
                fontSize: 12,
                color: isMine ? '#fff' : numColors[n] || '#24221d',
                padding: 0,
              }}
            >
              {isFlag ? '⚑' : isRev ? (isMine ? '*' : n || '') : ''}
            </button>
          );
        })}
      </div>
    </div>
  );
}
