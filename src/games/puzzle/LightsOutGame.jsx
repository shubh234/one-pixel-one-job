import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';

const SIZE = 5;

function makeBoard(moves = 6) {
  const g = Array.from({ length: SIZE }, () => Array(SIZE).fill(false));
  const toggleCell = (arr, r, c) => {
    [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => {
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < SIZE && cc >= 0 && cc < SIZE) arr[rr][cc] = !arr[rr][cc];
    });
  };
  for (let i = 0; i < moves; i++) {
    toggleCell(g, Math.floor(Math.random() * SIZE), Math.floor(Math.random() * SIZE));
  }
  if (g.every((r) => r.every((v) => !v))) toggleCell(g, 2, 2);
  return g;
}

export function LightsOutGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [lvl, setLvl] = useState(1);
  const [grid, setGrid] = useState(() => makeBoard(4));
  const [clicks, setClicks] = useState(0);

  useEffect(() => {
    setHudInfo({ level: lvl });
  }, [lvl, setHudInfo]);

  const press = (r, c) => {
    if (paused) return;
    const next = grid.map((row) => [...row]);
    [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => {
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < SIZE && cc >= 0 && cc < SIZE) next[rr][cc] = !next[rr][cc];
    });
    setGrid(next);
    setClicks((k) => k + 1);
    sound.play('click');

    if (next.every((row) => row.every((v) => !v))) {
      const ns = score + Math.max(80, 260 - clicks * 10);
      setScore(ns);
      sound.play('levelUp');
      if (lvl >= 5) {
        onGameOver(ns + 200, 'Cleared all 5 Lights Out circuits!', 'CIRCUIT MASTER!');
      } else {
        const nl = lvl + 1;
        setLvl(nl);
        setClicks(0);
        setGrid(makeBoard(3 + nl * 2));
      }
    }
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(340px, 100%)', padding: 16 }}>
      <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 12, color: '#facc15' }}>
        LVL {lvl}/5 · TURN ALL LIGHTS OFF
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${SIZE}, 48px)`, gap: 6 }}>
        {grid.map((row, r) =>
          row.map((on, c) => (
            <button
              key={`${r}-${c}`}
              onClick={() => press(r, c)}
              style={{
                width: 48,
                height: 48,
                borderRadius: 8,
                background: on ? '#facc15' : '#1e293b',
                border: on ? '2px solid #fef08a' : '2px solid #334155',
                boxShadow: on ? '0 0 14px rgba(250,204,21,0.55)' : 'none',
                cursor: 'pointer',
              }}
            />
          ))
        )}
      </div>
    </div>
  );
}
