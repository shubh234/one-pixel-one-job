import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';

const PICROSS = [
  {
    name: 'HEART',
    sol: [
      [0,1,0,1,0],
      [1,1,1,1,1],
      [1,1,1,1,1],
      [0,1,1,1,0],
      [0,0,1,0,0],
    ],
  },
  {
    name: 'INVADER',
    sol: [
      [0,1,0,1,0],
      [1,1,1,1,1],
      [1,0,1,0,1],
      [1,1,1,1,1],
      [0,1,0,1,0],
    ],
  },
];

function clues(arr) {
  const res = [];
  let run = 0;
  arr.forEach((v) => {
    if (v) run++;
    else if (run) { res.push(run); run = 0; }
  });
  if (run) res.push(run);
  return res.length ? res.join(' ') : '0';
}

export function NonogramPicrossGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [idx, setIdx] = useState(0);
  const [grid, setGrid] = useState(() => Array.from({ length: 5 }, () => Array(5).fill(0)));

  const puz = PICROSS[idx];

  useEffect(() => {
    setHudInfo({ level: `PIC ${idx + 1}/2` });
  }, [idx, setHudInfo]);

  const toggle = (r, c) => {
    if (paused) return;
    const next = grid.map((row) => [...row]);
    next[r][c] = next[r][c] ? 0 : 1;
    setGrid(next);
    sound.play('click');

    if (next.every((row, ri) => row.every((v, ci) => v === puz.sol[ri][ci]))) {
      const ns = score + 250;
      setScore(ns);
      sound.play('levelUp');
      if (idx + 1 >= PICROSS.length) {
        onGameOver(ns + 200, 'Revealed all pixel Nonogram art!', 'PICROSS MASTER!');
      } else {
        setIdx(idx + 1);
        setGrid(Array.from({ length: 5 }, () => Array(5).fill(0)));
      }
    }
  };

  const colClues = [0, 1, 2, 3, 4].map((c) => clues(puz.sol.map((r) => r[c])));

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(360px, 100%)', padding: 16 }}>
      <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 12, color: '#facc15' }}>
        SOLVE PIXEL ART: {puz.name}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '48px repeat(5, 42px)', gap: 4, alignItems: 'center' }}>
        <div />
        {colClues.map((cl, i) => (
          <div key={i} style={{ textAlign: 'center', fontFamily: 'var(--mono-font)', fontSize: 11, color: '#38bdf8' }}>{cl}</div>
        ))}
        {grid.map((row, r) => (
          <React.Fragment key={r}>
            <div style={{ textAlign: 'right', paddingRight: 6, fontFamily: 'var(--mono-font)', fontSize: 11, color: '#38bdf8' }}>
              {clues(puz.sol[r])}
            </div>
            {row.map((on, c) => (
              <button
                key={c}
                onClick={() => toggle(r, c)}
                style={{
                  width: 42,
                  height: 42,
                  background: on ? '#facc15' : '#1e293b',
                  border: '1.5px solid #475569',
                  borderRadius: 4,
                  cursor: 'pointer',
                }}
              />
            ))}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
