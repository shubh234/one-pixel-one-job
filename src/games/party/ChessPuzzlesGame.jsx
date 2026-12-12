import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';

const PUZZLES = [
  {
    prompt: 'MATE IN 1: MOVE WHITE QUEEN (♕) TO CHECKMATE!',
    from: [3, 2],
    to: [0, 3],
    pieces: { '0,4': '♚', '1,4': '♟', '1,3': '♟', '3,2': '♕', '7,4': '♔' },
  },
  {
    prompt: 'BACK RANK MATE: MOVE WHITE ROOK (♖) TO TOP ROW!',
    from: [4, 0],
    to: [0, 0],
    pieces: { '0,6': '♚', '1,5': '♟', '1,6': '♟', '1,7': '♟', '4,0': '♖', '7,6': '♔' },
  },
  {
    prompt: 'KNIGHT FORK: MOVE WHITE KNIGHT (♘) TO WIN!',
    from: [4, 3],
    to: [2, 4],
    pieces: { '0,5': '♚', '0,3': '♜', '4,3': '♘', '7,4': '♔' },
  },
];

export function ChessPuzzlesGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [idx, setIdx] = useState(0);
  const [sel, setSel] = useState(null);

  const puz = PUZZLES[idx];

  useEffect(() => {
    setHudInfo({ level: `PUZZLE ${idx + 1}/3` });
  }, [idx, setHudInfo]);

  const clickCell = (r, c) => {
    if (paused) return;
    if (!sel) {
      if (r === puz.from[0] && c === puz.from[1]) {
        setSel([r, c]);
        sound.play('click');
      }
      return;
    }

    if (r === puz.to[0] && c === puz.to[1]) {
      const ns = score + 200;
      setScore(ns);
      setSel(null);
      sound.play('levelUp');
      if (idx + 1 >= PUZZLES.length) {
        onGameOver(ns + 200, 'Solved all 3 tactical chess puzzles!', 'GRANDMASTER!');
      } else {
        setIdx(idx + 1);
      }
    } else {
      sound.play('hit');
      setSel(null);
    }
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(380px, 100%)', padding: 14 }}>
      <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 11, color: '#facc15', textAlign: 'center' }}>
        {puz.prompt}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 38px)', border: '3px solid #78350f' }}>
        {Array.from({ length: 8 }, (_, r) =>
          Array.from({ length: 8 }, (_, c) => {
            const dark = (r + c) % 2 === 1;
            const piece = puz.pieces[`${r},${c}`];
            const isSel = sel && sel[0] === r && sel[1] === c;
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => clickCell(r, c)}
                style={{
                  width: 38,
                  height: 38,
                  background: isSel ? '#facc15' : dark ? '#92400e' : '#fef3c7',
                  color: '#0f172a',
                  border: 'none',
                  fontSize: 22,
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                }}
              >
                {piece || ''}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
