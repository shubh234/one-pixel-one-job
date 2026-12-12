import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';

function makeGrid(lvl) {
  const size = Math.min(5, 3 + Math.floor(lvl / 2));
  const total = size * size;
  const nums = Array.from({ length: total }, (_, i) => i + 1).sort(() => Math.random() - 0.5);
  return { size, nums, total };
}

export function NumberPathGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [lvl, setLvl] = useState(1);
  const [grid, setGrid] = useState(() => makeGrid(1));
  const [nextNum, setNextNum] = useState(1);

  useEffect(() => {
    setHudInfo({ level: lvl });
  }, [lvl, setHudInfo]);

  const tap = (n) => {
    if (paused) return;
    if (n === nextNum) {
      sound.play('collect');
      setScore(score + 20);
      if (n === grid.total) {
        sound.play('levelUp');
        const nl = lvl + 1;
        setLvl(nl);
        setGrid(makeGrid(nl));
        setNextNum(1);
      } else {
        setNextNum(n + 1);
      }
    } else {
      sound.play('hit');
      onGameOver(score, `Tapped ${n} instead of ${nextNum}!`);
    }
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(380px, 100%)', padding: 16 }}>
      <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 13, color: '#facc15' }}>
        FIND NEXT NUMBER: {nextNum}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${grid.size}, 52px)`, gap: 6 }}>
        {grid.nums.map((n) => {
          const done = n < nextNum;
          return (
            <button
              key={n}
              onClick={() => tap(n)}
              disabled={done}
              style={{
                width: 52,
                height: 52,
                background: done ? '#15803d' : '#1e293b',
                color: done ? '#86efac' : '#38bdf8',
                border: '2px solid #38bdf8',
                borderRadius: 6,
                fontFamily: 'var(--pixel-font)',
                fontSize: 16,
                cursor: done ? 'default' : 'pointer',
                opacity: done ? 0.45 : 1,
              }}
            >
              {n}
            </button>
          );
        })}
      </div>
    </div>
  );
}
