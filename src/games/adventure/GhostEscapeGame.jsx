import React, { useEffect, useState } from 'react';
import { sound } from '../../utils/sound';
import { PixelIcon, PixelPal } from '../../components/PixelArt';

const MAZE = [
  [1,1,1,1,1,1,1,1,1,1,1],
  [1,0,0,0,0,1,0,0,0,0,1],
  [1,0,1,1,0,1,0,1,1,0,1],
  [1,0,0,0,0,0,0,0,0,0,1],
  [1,0,1,0,1,1,1,0,1,0,1],
  [1,0,1,0,0,0,0,0,1,0,1],
  [1,0,0,0,1,0,1,0,0,0,1],
  [1,1,1,1,1,1,1,1,1,1,1],
];

export function GhostEscapeGame({ score, setScore, paused, onGameOver }) {
  const [player, setPlayer] = useState({ x: 1, y: 1 });
  const [orbs, setOrbs] = useState(['9,1', '5,3', '1,6', '9,6', '5,5']);
  const [ghosts, setGhosts] = useState([
    { x: 9, y: 3, stun: 0 },
    { x: 5, y: 6, stun: 0 },
  ]);

  const move = (dx, dy) => {
    if (paused) return;
    const nx = player.x + dx;
    const ny = player.y + dy;
    if (MAZE[ny]?.[nx] === 1) return;
    setPlayer({ x: nx, y: ny });
    sound.play('move');

    const key = `${nx},${ny}`;
    if (orbs.includes(key)) {
      const nextOrbs = orbs.filter((o) => o !== key);
      setOrbs(nextOrbs);
      const ns = score + 100;
      setScore(ns);
      sound.play('score');
      if (nextOrbs.length === 0) {
        onGameOver(ns + 200, 'Collected all 5 haunted orbs!', 'ESCAPED!');
      }
    }
  };

  const flashStun = () => {
    if (paused) return;
    sound.play('shoot');
    setGhosts((prev) =>
      prev.map((g) =>
        Math.hypot(g.x - player.x, g.y - player.y) <= 3 ? { ...g, stun: 5 } : g
      )
    );
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); move(0, -1); }
      if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); move(0, 1); }
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); move(-1, 0); }
      if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); move(1, 0); }
      if (e.code === 'Space') { e.preventDefault(); flashStun(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setGhosts((prev) =>
        prev.map((g) => {
          if (g.stun > 0) return { ...g, stun: g.stun - 1 };
          const dirs = [[1,0],[-1,0],[0,1],[0,-1]].filter(([dx, dy]) => MAZE[g.y + dy]?.[g.x + dx] === 0);
          dirs.sort((a, b) => {
            const da = Math.hypot(g.x + a[0] - player.x, g.y + a[1] - player.y);
            const db = Math.hypot(g.x + b[0] - player.x, g.y + b[1] - player.y);
            return da - db;
          });
          const pick = Math.random() < 0.7 ? dirs[0] : dirs[Math.floor(Math.random() * dirs.length)];
          if (!pick) return g;
          const nx = g.x + pick[0];
          const ny = g.y + pick[1];
          if (nx === player.x && ny === player.y) {
            sound.play('hit');
            onGameOver(score, 'Caught in the dark by a phantom!');
          }
          return { ...g, x: nx, y: ny };
        })
      );
    }, 450);
    return () => clearInterval(t);
  }, [paused, player, score, onGameOver]);

  return (
    <div className="board-panel" style={{ background: '#09090b', color: '#fff' }}>
      <div style={{ fontFamily: 'var(--mono-font)', fontSize: 12 }}>
        Orbs Left: <strong>{orbs.length}</strong> · Space = Flash Stun
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(11, 28px)', gap: 2 }}>
        {MAZE.map((row, y) =>
          row.map((v, x) => {
            const lit = Math.hypot(x - player.x, y - player.y) <= 2.6;
            const isP = player.x === x && player.y === y;
            const ghost = ghosts.find((g) => g.x === x && g.y === y);
            const isOrb = orbs.includes(`${x},${y}`);
            return (
              <div
                key={`${x}-${y}`}
                style={{
                  width: 28,
                  height: 28,
                  background: !lit ? '#030712' : v === 1 ? '#4c1d95' : '#1e1b4b',
                  display: 'grid',
                  placeItems: 'center',
                  fontFamily: 'var(--pixel-font)',
                  fontSize: 11,
                  color: isP ? '#22c55e' : ghost ? (ghost.stun ? '#94a3b8' : '#f43f5e') : '#facc15',
                }}
              >
                {!lit ? '' : isP ? <PixelIcon art="platformer" size={24} /> : ghost ? <PixelIcon art="ghost" size={22} /> : isOrb ? '✦' : ''}
              </div>
            );
          })
        )}
      </div>
      <div className="touch-controls">
        <div className="touch-dpad">
          <span />
          <button className="touch-btn" onClick={() => move(0, -1)}>▲</button>
          <span />
          <button className="touch-btn" onClick={() => move(-1, 0)}>◀</button>
          <button className="touch-btn" onClick={() => move(0, 1)}>▼</button>
          <button className="touch-btn" onClick={() => move(1, 0)}>▶</button>
        </div>
        <button className="touch-btn action" onClick={flashStun}>FLASH (SPACE)</button>
      </div>
    </div>
  );
}
