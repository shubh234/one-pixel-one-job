import React, { useEffect, useRef, useState } from 'react';
import { sound } from '../../utils/sound';
import { PixelIcon, PixelPal } from '../../components/PixelArt';

const COLS = 11;
const ROWS = 9;

function makeArena() {
  const grid = Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, (_, c) => {
      if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1) return 1; // solid
      if (r % 2 === 0 && c % 2 === 0) return 1;
      if ((r <= 2 && c <= 2)) return 0; // spawn safe
      return Math.random() < 0.55 ? 2 : 0; // 2 = crate
    })
  );
  return grid;
}

export function BomberArenaGame({ score, setScore, paused, onGameOver }) {
  const [grid, setGrid] = useState(() => makeArena());
  const [player, setPlayer] = useState({ x: 1, y: 1 });
  const [bombs, setBombs] = useState([]);
  const [flames, setFlames] = useState([]);
  const [enemies, setEnemies] = useState([
    { x: 9, y: 1, dx: 0, dy: 1 },
    { x: 9, y: 7, dx: -1, dy: 0 },
    { x: 5, y: 7, dx: 1, dy: 0 },
  ]);

  const stateRef = useRef({ grid, player, bombs, enemies, score });
  stateRef.current = { grid, player, bombs, enemies, score };

  const move = (dx, dy) => {
    if (paused) return;
    const nx = player.x + dx;
    const ny = player.y + dy;
    if (grid[ny]?.[nx] !== 0) return;
    if (bombs.some((b) => b.x === nx && b.y === ny)) return;
    setPlayer({ x: nx, y: ny });
    sound.play('move');
  };

  const dropBomb = () => {
    if (paused) return;
    if (bombs.some((b) => b.x === player.x && b.y === player.y)) return;
    const bx = player.x;
    const by = player.y;
    const id = Date.now() + Math.random();
    setBombs((prev) => [...prev, { id, x: bx, y: by }]);
    sound.play('click');
    fusesRef.current.push({ id, bx, by, left: 1400 });
  };

  // Bomb fuses tick only while the game is running, and stop on unmount/restart
  // (a stray setTimeout used to explode during pause or end a freshly restarted run).
  const fusesRef = useRef([]);
  const explodeRef = useRef(null);
  useEffect(() => {
    if (paused) return undefined;
    const t = setInterval(() => {
      const due = [];
      fusesRef.current = fusesRef.current.filter((fz) => {
        fz.left -= 100;
        if (fz.left <= 0) { due.push(fz); return false; }
        return true;
      });
      due.forEach((fz) => explodeRef.current?.(fz));
    }, 100);
    return () => clearInterval(t);
  }, [paused]);

  explodeRef.current = ({ id, bx, by }) => {
    {
      setBombs((prev) => prev.filter((b) => b.id !== id));
      const { grid: g, player: p, enemies: ens, score: sc } = stateRef.current;
      const blast = [[bx, by]];
      [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx, dy]) => {
        for (let step = 1; step <= 2; step++) {
          const tx = bx + dx * step;
          const ty = by + dy * step;
          if (g[ty]?.[tx] === 1) break;
          blast.push([tx, ty]);
          if (g[ty]?.[tx] === 2) break;
        }
      });

      const nextGrid = g.map((r) => [...r]);
      let gained = 0;
      blast.forEach(([tx, ty]) => {
        if (nextGrid[ty][tx] === 2) {
          nextGrid[ty][tx] = 0;
          gained += 20;
        }
      });

      const nextEnemies = ens.filter((en) => {
        const hit = blast.some(([tx, ty]) => tx === en.x && ty === en.y);
        if (hit) gained += 100;
        return !hit;
      });

      setGrid(nextGrid);
      setEnemies(nextEnemies);
      if (gained > 0) {
        setScore(sc + gained);
        sound.play('score');
      } else {
        sound.play('hit');
      }

      setFlames(blast.map(([x, y]) => `${x},${y}`));
      setTimeout(() => setFlames([]), 320);

      if (blast.some(([tx, ty]) => tx === p.x && ty === p.y)) {
        onGameOver(sc + gained, 'Caught in your own bomb blast!');
      } else if (nextEnemies.length === 0) {
        onGameOver(sc + gained + 250, 'All arena monsters defeated!', 'ARENA CLEARED!');
      }
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); move(0, -1); }
      if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); move(0, 1); }
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); move(-1, 0); }
      if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); move(1, 0); }
      if (e.code === 'Space') { e.preventDefault(); dropBomb(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setEnemies((prev) =>
        prev.map((en) => {
          const dirs = [[1,0],[-1,0],[0,1],[0,-1]].filter(([dx, dy]) => grid[en.y + dy]?.[en.x + dx] === 0);
          const pick = dirs.find(([dx, dy]) => dx === en.dx && dy === en.dy) || dirs[Math.floor(Math.random() * dirs.length)];
          if (!pick) return en;
          const nx = en.x + pick[0];
          const ny = en.y + pick[1];
          if (nx === player.x && ny === player.y) {
            sound.play('hit');
            onGameOver(score, 'Touched by an arena monster!');
          }
          return { x: nx, y: ny, dx: pick[0], dy: pick[1] };
        })
      );
    }, 520);
    return () => clearInterval(t);
  }, [paused, grid, player, score, onGameOver]);

  return (
    <div className="board-panel" style={{ background: '#14532d', color: '#fff' }}>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${COLS}, 28px)`, gap: 2 }}>
        {grid.map((row, y) =>
          row.map((cell, x) => {
            const key = `${x},${y}`;
            const isP = player.x === x && player.y === y;
            const isE = enemies.some((e) => e.x === x && e.y === y);
            const isB = bombs.some((b) => b.x === x && b.y === y);
            const isF = flames.includes(key);
            return (
              <div
                key={key}
                style={{
                  width: 28,
                  height: 28,
                  background: isF ? '#f97316' : cell === 1 ? '#475569' : cell === 2 ? '#b45309' : '#22c55e',
                  display: 'grid',
                  placeItems: 'center',
                  fontFamily: 'var(--pixel-font)',
                  fontSize: 11,
                  color: '#fff',
                }}
              >
                {isP ? <PixelIcon art="platformer" size={24} /> : isE ? <PixelPal pal="boing" size={20} /> : isB ? <PixelIcon art="bomber" size={20} /> : ''}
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
        <button className="touch-btn action" onClick={dropBomb}>BOMB (SPACE)</button>
      </div>
    </div>
  );
}
