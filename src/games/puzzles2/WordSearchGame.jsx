import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';

const PUZZLES = [
  {
    words: ['SNAKE', 'PONG', 'ARCADE'],
    grid: [
      ['S', 'N', 'A', 'K', 'E', 'X'],
      ['A', 'R', 'C', 'A', 'D', 'E'],
      ['P', 'O', 'N', 'G', 'Q', 'Z'],
      ['M', 'L', 'K', 'J', 'H', 'G'],
      ['T', 'R', 'E', 'W', 'Q', 'P'],
      ['B', 'V', 'C', 'X', 'Z', 'M'],
    ],
  },
  {
    words: ['PIXEL', 'TETRIS', 'COIN'],
    grid: [
      ['P', 'I', 'X', 'E', 'L', 'W'],
      ['T', 'E', 'T', 'R', 'I', 'S'],
      ['C', 'O', 'I', 'N', 'K', 'M'],
      ['Z', 'X', 'C', 'V', 'B', 'N'],
      ['Q', 'A', 'Z', 'W', 'S', 'X'],
      ['R', 'F', 'V', 'T', 'G', 'B'],
    ],
  },
];

export function WordSearchGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [lvl, setLvl] = useState(0);
  const [selected, setSelected] = useState([]);
  const [found, setFound] = useState([]);

  const puz = PUZZLES[lvl];

  useEffect(() => {
    setHudInfo({ level: lvl + 1 });
  }, [lvl, setHudInfo]);

  const toggle = (r, c) => {
    if (paused) return;
    const k = `${r},${c}`;
    const next = selected.includes(k) ? selected.filter((x) => x !== k) : [...selected, k];
    setSelected(next);
    sound.play('click');

    const str = next.map((pos) => {
      const [rr, cc] = pos.split(',').map(Number);
      return puz.grid[rr][cc];
    }).join('');

    if (puz.words.includes(str) && !found.includes(str)) {
      const nextFound = [...found, str];
      setFound(nextFound);
      setSelected([]);
      const ns = score + 100;
      setScore(ns);
      sound.play('score');

      if (nextFound.length === puz.words.length) {
        if (lvl + 1 >= PUZZLES.length) {
          sound.play('levelUp');
          onGameOver(ns + 200, 'Found every hidden arcade word!', 'WORD MASTER!');
        } else {
          setLvl(lvl + 1);
          setFound([]);
        }
      }
    }
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(400px, 100%)', padding: 16 }}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center', fontFamily: 'var(--pixel-font)', fontSize: 11 }}>
        {puz.words.map((w) => (
          <span key={w} style={{ color: found.includes(w) ? '#4ade80' : '#facc15', textDecoration: found.includes(w) ? 'line-through' : 'none' }}>
            {w}
          </span>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 44px)', gap: 4 }}>
        {puz.grid.map((row, r) =>
          row.map((ch, c) => {
            const k = `${r},${c}`;
            const on = selected.includes(k);
            return (
              <button
                key={k}
                onClick={() => toggle(r, c)}
                style={{
                  width: 44,
                  height: 44,
                  background: on ? '#38bdf8' : '#1e293b',
                  color: on ? '#0f172a' : '#f8fafc',
                  border: '1.5px solid #475569',
                  fontFamily: 'var(--pixel-font)',
                  fontSize: 15,
                  borderRadius: 4,
                  cursor: 'pointer',
                }}
              >
                {ch}
              </button>
            );
          })
        )}
      </div>
      <button className="pixel-btn sm-btn" onClick={() => setSelected([])}>CLEAR SELECTION</button>
    </div>
  );
}
