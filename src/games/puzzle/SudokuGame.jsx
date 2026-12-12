import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';
import { useKeyDown } from '../../utils/useKeyDown';

const SOLVED = [
  [5,3,4,6,7,8,9,1,2],
  [6,7,2,1,9,5,3,4,8],
  [1,9,8,3,4,2,5,6,7],
  [8,5,9,7,6,1,4,2,3],
  [4,2,6,8,5,3,7,9,1],
  [7,1,3,9,2,4,8,5,6],
  [9,6,1,5,3,7,2,8,4],
  [2,8,7,4,1,9,6,3,5],
  [3,4,5,2,8,6,1,7,9],
];

function makePuzzle() {
  return SOLVED.map((row) => row.map((v) => (Math.random() < 0.56 ? v : 0)));
}

export function SudokuGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [fixed] = useState(() => makePuzzle());
  const [board, setBoard] = useState(() => fixed.map((r) => [...r]));
  const [sel, setSel] = useState(null);
  const [mistakes, setMistakes] = useState(0);

  useKeyDown((e) => {
    if (paused) return;
    if (/^[1-9]$/.test(e.key)) { e.preventDefault(); enterNum(Number(e.key)); return; }
    const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (d) {
      e.preventDefault();
      const [r, c] = sel || [0, 0];
      setSel([Math.max(0, Math.min(8, r + (sel ? d[0] : 0))), Math.max(0, Math.min(8, c + (sel ? d[1] : 0)))]);
    }
  });

  useEffect(() => {
    setHudInfo({ lives: 3 - mistakes, level: 1 });
  }, [mistakes, setHudInfo]);

  const enterNum = (n) => {
    if (paused || !sel) return;
    const [r, c] = sel;
    if (fixed[r][c] !== 0) return;

    if (n === SOLVED[r][c]) {
      const next = board.map((row) => [...row]);
      next[r][c] = n;
      setBoard(next);
      const ns = score + 30;
      setScore(ns);
      sound.play('collect');

      if (next.every((row, ri) => row.every((val, ci) => val === SOLVED[ri][ci]))) {
        sound.play('levelUp');
        onGameOver(ns + 400, 'Solved the 9×9 Sudoku puzzle!', 'SUDOKU SOLVED!');
      }
    } else {
      const nm = mistakes + 1;
      setMistakes(nm);
      sound.play('hit');
      if (nm >= 3) onGameOver(score, 'Too many wrong numbers (3 mistakes).');
    }
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(390px, 100%)', padding: 12 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(9, 34px)', border: '2px solid #facc15' }}>
        {board.map((row, r) =>
          row.map((v, c) => {
            const isFixed = fixed[r][c] !== 0;
            const isSel = sel && sel[0] === r && sel[1] === c;
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => !isFixed && setSel([r, c])}
                style={{
                  width: 34,
                  height: 34,
                  background: isSel ? '#1e3a8a' : isFixed ? '#1e293b' : '#090d16',
                  color: isFixed ? '#94a3b8' : '#38bdf8',
                  borderTop: r % 3 === 0 ? '2px solid #facc15' : '1px solid #334155',
                  borderLeft: c % 3 === 0 ? '2px solid #facc15' : '1px solid #334155',
                  borderRight: 'none',
                  borderBottom: 'none',
                  fontFamily: 'var(--mono-font)',
                  fontWeight: 700,
                  fontSize: 15,
                  cursor: isFixed ? 'default' : 'pointer',
                }}
              >
                {v || ''}
              </button>
            );
          })
        )}
      </div>

      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <button
            key={n}
            onClick={() => enterNum(n)}
            className="pixel-btn sm-btn"
            style={{ width: 32, height: 34, padding: 0, background: '#38bdf8', color: '#0f172a' }}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}
