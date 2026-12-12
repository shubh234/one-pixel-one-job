import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';
import { useKeyDown } from '../../utils/useKeyDown';

function makeSolved() {
  return [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,0];
}

function makeShuffled() {
  const b = makeSolved();
  let empty = 15;
  for (let i = 0; i < 80; i++) {
    const r = Math.floor(empty / 4);
    const c = empty % 4;
    const nbrs = [];
    if (r > 0) nbrs.push(empty - 4);
    if (r < 3) nbrs.push(empty + 4);
    if (c > 0) nbrs.push(empty - 1);
    if (c < 3) nbrs.push(empty + 1);
    const pick = nbrs[Math.floor(Math.random() * nbrs.length)];
    [b[empty], b[pick]] = [b[pick], b[empty]];
    empty = pick;
  }
  return b;
}

export function SlidingPuzzleGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [tiles, setTiles] = useState(() => makeShuffled());
  const [moves, setMoves] = useState(0);

  useKeyDown((e) => {
    if (paused) return;
    const empty = tiles.indexOf(0);
    const r = Math.floor(empty / 4);
    const c = empty % 4;
    let src = -1;
    if (e.key === 'ArrowLeft' && c < 3) src = empty + 1;
    else if (e.key === 'ArrowRight' && c > 0) src = empty - 1;
    else if (e.key === 'ArrowUp' && r < 3) src = empty + 4;
    else if (e.key === 'ArrowDown' && r > 0) src = empty - 4;
    if (src >= 0) { e.preventDefault(); slide(src); }
  });

  useEffect(() => {
    setHudInfo({ level: `MOVES ${moves}` });
  }, [moves, setHudInfo]);

  const slide = (idx) => {
    if (paused || tiles[idx] === 0) return;
    const empty = tiles.indexOf(0);
    const r1 = Math.floor(idx / 4);
    const c1 = idx % 4;
    const r2 = Math.floor(empty / 4);
    const c2 = empty % 4;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;

    const next = [...tiles];
    [next[idx], next[empty]] = [next[empty], next[idx]];
    setTiles(next);
    const nm = moves + 1;
    setMoves(nm);
    sound.play('click');

    if (next.every((v, i) => v === (i === 15 ? 0 : i + 1))) {
      sound.play('levelUp');
      const final = Math.max(150, 800 - nm * 5);
      setScore(final);
      onGameOver(final, `Solved 15-Puzzle in ${nm} moves!`, 'PUZZLE SOLVED!');
    }
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(340px, 100%)', padding: 16 }}>
      <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 12, color: '#facc15' }}>
        15-PUZZLE · MOVES: {moves}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 62px)', gap: 6 }}>
        {tiles.map((v, i) => (
          <button
            key={i}
            onClick={() => slide(i)}
            style={{
              width: 62,
              height: 62,
              background: v === 0 ? '#090d16' : v === i + 1 ? '#15803d' : '#1e3a8a',
              color: '#f8fafc',
              border: v === 0 ? '2px dashed #334155' : '2px solid #38bdf8',
              borderRadius: 8,
              fontFamily: 'var(--pixel-font)',
              fontSize: 18,
              cursor: v === 0 ? 'default' : 'pointer',
            }}
          >
            {v || ''}
          </button>
        ))}
      </div>
    </div>
  );
}
