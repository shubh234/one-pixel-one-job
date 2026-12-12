import React, { useEffect, useState } from 'react';
import { sound } from '../../utils/sound';
import { PixelIcon } from '../../components/PixelArt';

const LEVELS = [
  [
    '#######',
    '#.....#',
    '#.B.T.#',
    '#..P..#',
    '#.B.T.#',
    '#.....#',
    '#######',
  ],
  [
    '#######',
    '#T...T#',
    '#.B.B.#',
    '#..P..#',
    '#.....#',
    '#.....#',
    '#######',
  ],
  [
    '#######',
    '#T.B.T#',
    '#..#..#',
    '#.B.P.#',
    '#..T..#',
    '#.....#',
    '#######',
  ],
  [
    '#######',
    '#..T..#',
    '#.B#B.#',
    '#T.P.T#',
    '#.B#..#',
    '#.....#',
    '#######',
  ],
];

function parseLevel(idx) {
  const raw = LEVELS[idx];
  const walls = new Set();
  const targets = new Set();
  const boxes = [];
  let player = { x: 1, y: 1 };
  raw.forEach((row, y) =>
    row.split('').forEach((ch, x) => {
      if (ch === '#') walls.add(`${x},${y}`);
      if (ch === 'T') targets.add(`${x},${y}`);
      if (ch === 'B') boxes.push({ x, y });
      if (ch === 'P') player = { x, y };
    })
  );
  return { walls, targets, boxes, player };
}

export function SokobanCrateGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [lvl, setLvl] = useState(0);
  const [state, setState] = useState(() => parseLevel(0));

  useEffect(() => {
    setHudInfo({ level: `${lvl + 1}/${LEVELS.length}` });
  }, [lvl, setHudInfo]);

  const move = (dx, dy) => {
    if (paused) return;
    const { walls, targets, boxes, player } = state;
    const nx = player.x + dx;
    const ny = player.y + dy;
    if (walls.has(`${nx},${ny}`)) return;

    const boxIdx = boxes.findIndex((b) => b.x === nx && b.y === ny);
    const nextBoxes = boxes.map((b) => ({ ...b }));
    if (boxIdx !== -1) {
      const bx = nx + dx;
      const by = ny + dy;
      if (walls.has(`${bx},${by}`) || nextBoxes.some((b) => b.x === bx && b.y === by)) return;
      nextBoxes[boxIdx] = { x: bx, y: by };
    }

    setState({ walls, targets, boxes: nextBoxes, player: { x: nx, y: ny } });
    sound.play('move');

    if (nextBoxes.every((b) => targets.has(`${b.x},${b.y}`))) {
      const ns = score + 200;
      setScore(ns);
      sound.play('score');
      if (lvl >= LEVELS.length - 1) {
        onGameOver(ns, 'Cleared all warehouse levels!', 'WAREHOUSE CLEAR!');
      } else {
        setLvl(lvl + 1);
        setState(parseLevel(lvl + 1));
      }
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); move(0, -1); }
      if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); move(0, 1); }
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); move(-1, 0); }
      if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); move(1, 0); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="board-panel">
      <div style={{ fontFamily: 'var(--mono-font)', fontSize: 12 }}>Level {lvl + 1}/{LEVELS.length} · Push brown crates onto green pads</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 36px)', gap: 2 }}>
        {Array.from({ length: 49 }, (_, i) => {
          const x = i % 7, y = Math.floor(i / 7), k = `${x},${y}`;
          const isW = state.walls.has(k);
          const isT = state.targets.has(k);
          const isB = state.boxes.some((b) => b.x === x && b.y === y);
          const isP = state.player.x === x && state.player.y === y;
          return (
            <div
              key={k}
              style={{
                width: 36,
                height: 36,
                background: isW ? '#475569' : isB ? '#b45309' : isT ? '#86efac' : '#f1f5f9',
                border: '1px solid #cbd5e1',
                display: 'grid',
                placeItems: 'center',
                fontFamily: 'var(--pixel-font)',
                fontSize: 13,
              }}
            >
              {isP ? <PixelIcon art="platformer" size={28} /> : isB ? '■' : isT ? '✦' : ''}
            </div>
          );
        })}
      </div>
      <div className="touch-dpad">
        <span />
        <button className="touch-btn" onClick={() => move(0, -1)}>▲</button>
        <span />
        <button className="touch-btn" onClick={() => move(-1, 0)}>◀</button>
        <button className="touch-btn" onClick={() => move(0, 1)}>▼</button>
        <button className="touch-btn" onClick={() => move(1, 0)}>▶</button>
      </div>
    </div>
  );
}
