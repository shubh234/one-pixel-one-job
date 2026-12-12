import React, { useEffect, useState } from 'react';
import { sound } from '../../utils/sound';

const SIZE = 7;
const GEMS = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#a855f7'];

function findMatches(g) {
  const matched = new Set();
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (c + 2 < SIZE && g[r][c] === g[r][c + 1] && g[r][c] === g[r][c + 2]) {
        matched.add(`${r},${c}`); matched.add(`${r},${c + 1}`); matched.add(`${r},${c + 2}`);
      }
      if (r + 2 < SIZE && g[r][c] === g[r + 1][c] && g[r][c] === g[r + 2][c]) {
        matched.add(`${r},${c}`); matched.add(`${r + 1},${c}`); matched.add(`${r + 2},${c}`);
      }
    }
  }
  return matched;
}

function makeBoard() {
  const g = Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => Math.floor(Math.random() * GEMS.length)));
  while (findMatches(g).size > 0) {
    findMatches(g).forEach((k) => {
      const [r, c] = k.split(',').map(Number);
      g[r][c] = Math.floor(Math.random() * GEMS.length);
    });
  }
  return g;
}

export function Match3GemsGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [grid, setGrid] = useState(() => makeBoard());
  const [sel, setSel] = useState(null);
  const [swapping, setSwapping] = useState(null); // { a: [r1,c1], b: [r2,c2], dr, dc }
  const [poppedCells, setPoppedCells] = useState(new Set());
  const [moves, setMoves] = useState(18);
  const [level, setLevel] = useState(1);
  const [banner, setBanner] = useState('Swap adjacent gems to match 3+!');

  const targetScore = level * 450;

  useEffect(() => {
    setHudInfo({ level, lives: moves, livesLabel: 'MOVES' });
  }, [level, moves, setHudInfo]);

  const tap = (r, c) => {
    if (paused || swapping) return;
    if (!sel) {
      setSel([r, c]);
      sound.play('click');
      return;
    }
    const [sr, sc] = sel;
    if (sr === r && sc === c) {
      setSel(null);
      return;
    }
    if (Math.abs(sr - r) + Math.abs(sc - c) !== 1) {
      setSel([r, c]);
      sound.play('click');
      return;
    }

    setSel(null);
    // Animate swap visually first!
    setSwapping({ a: [sr, sc], b: [r, c], dr: r - sr, dc: c - sc });

    setTimeout(() => {
      const next = grid.map((row) => [...row]);
      [next[sr][sc], next[r][c]] = [next[r][c], next[sr][sc]];
      const matches = findMatches(next);

      if (matches.size === 0) {
        // Invalid swap bounces back
        setSwapping(null);
        setBanner('No match! Try another pair.');
        sound.play('hit');
        return;
      }

      let totalGained = 0;
      let cascades = 0;
      let cur = next;
      let m = matches;
      const freshPop = new Set();

      while (m.size > 0) {
        cascades += 1;
        totalGained += m.size * 25 * cascades;
        m.forEach((k) => {
          const [mr, mc] = k.split(',').map(Number);
          cur[mr][mc] = -1;
          freshPop.add(k);
        });
        for (let col = 0; col < SIZE; col++) {
          const colVals = [];
          for (let row = SIZE - 1; row >= 0; row--) if (cur[row][col] !== -1) colVals.push(cur[row][col]);
          while (colVals.length < SIZE) colVals.push(Math.floor(Math.random() * GEMS.length));
          for (let row = SIZE - 1; row >= 0; row--) cur[row][col] = colVals[SIZE - 1 - row];
        }
        m = findMatches(cur);
      }

      setSwapping(null);
      setPoppedCells(freshPop);
      setTimeout(() => setPoppedCells(new Set()), 260);

      const ns = score + totalGained;
      setScore(ns);
      setGrid(cur);
      sound.play('score');

      let nextLevel = level;
      let nextMoves = moves - 1;
      if (ns >= targetScore) {
        nextLevel += 1;
        nextMoves += 10;
        setLevel(nextLevel);
        setBanner(`LEVEL ${nextLevel}! +10 Bonus Moves!`);
        sound.play('levelUp');
      } else {
        setBanner(cascades > 1 ? `${cascades}x CASCADE! +${totalGained}` : `Nice match! +${totalGained}`);
      }
      setMoves(nextMoves);

      if (nextMoves <= 0) {
        onGameOver(ns, `Reached Level ${nextLevel} with ${ns} pts!`, 'MOVES COMPLETE!');
      }
    }, 180);
  };

  return (
    <div className="board-panel">
      <div style={{ fontFamily: 'var(--mono-font)', fontSize: 12 }}>
        Level {level} Goal: <strong>{score}/{targetScore}</strong> · Moves: <strong>{moves}</strong>
      </div>
      <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 11, color: '#6b4cff' }}>{banner}</div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${SIZE}, minmax(36px, 44px))`, gap: 5, background: '#1e293b', padding: 8, borderRadius: 12 }}>
        {grid.map((row, r) =>
          row.map((g, c) => {
            const isSel = sel && sel[0] === r && sel[1] === c;
            const isPop = poppedCells.has(`${r},${c}`);
            let tx = 0, ty = 0;
            if (swapping) {
              if (swapping.a[0] === r && swapping.a[1] === c) {
                tx = swapping.dc * 48;
                ty = swapping.dr * 48;
              } else if (swapping.b[0] === r && swapping.b[1] === c) {
                tx = -swapping.dc * 48;
                ty = -swapping.dr * 48;
              }
            }
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => tap(r, c)}
                className={`gem-tile ${isSel ? 'selected' : ''} ${isPop ? 'pop' : ''}`}
                style={{
                  aspectRatio: '1',
                  border: '2px solid #0f172a',
                  background: GEMS[g],
                  borderRadius: g % 2 === 0 ? '6px' : '50%',
                  transform: tx || ty ? `translate(${tx}px, ${ty}px)` : undefined,
                }}
              />
            );
          })
        )}
      </div>
    </div>
  );
}
