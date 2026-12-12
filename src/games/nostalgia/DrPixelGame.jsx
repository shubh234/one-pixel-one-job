import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { ParticleFX } from '../../utils/canvasFX';

const COLS = 8;
const ROWS = 14;
const CELL = 28;
const W = COLS * CELL;
const H = ROWS * CELL;
const COLORS = ['#ef4444', '#38bdf8', '#facc15'];

function makeJar(level) {
  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  const count = 6 + level * 3;
  for (let i = 0; i < count; i++) {
    const r = 5 + Math.floor(Math.random() * (ROWS - 5));
    const c = Math.floor(Math.random() * COLS);
    grid[r][c] = { color: COLORS[i % 3], virus: true };
  }
  return grid;
}

function makePill() {
  return {
    x: 3,
    y: 0,
    horiz: true,
    c1: COLORS[Math.floor(Math.random() * 3)],
    c2: COLORS[Math.floor(Math.random() * 3)],
  };
}

export function DrPixelGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    grid: makeJar(1),
    pill: makePill(),
    level: 1,
    lastDrop: 0,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  const cellsOf = (p) => [
    { x: p.x, y: p.y, color: p.c1 },
    { x: p.horiz ? p.x + 1 : p.x, y: p.horiz ? p.y : p.y + 1, color: p.c2 },
  ];

  const valid = (p, grid) =>
    cellsOf(p).every(({ x, y }) => x >= 0 && x < COLS && y >= 0 && y < ROWS && !grid[y][x]);

  const clearMatches = (st) => {
    const toClear = [];
    for (let r = 0; r < ROWS; r++) {
      let run = 1;
      for (let c = 1; c <= COLS; c++) {
        if (c < COLS && st.grid[r][c] && st.grid[r][c - 1] && st.grid[r][c].color === st.grid[r][c - 1].color) run++;
        else {
          if (run >= 4) for (let k = c - run; k < c; k++) toClear.push([r, k]);
          run = 1;
        }
      }
    }
    for (let c = 0; c < COLS; c++) {
      let run = 1;
      for (let r = 1; r <= ROWS; r++) {
        if (r < ROWS && st.grid[r][c] && st.grid[r - 1][c] && st.grid[r][c].color === st.grid[r - 1][c].color) run++;
        else {
          if (run >= 4) for (let k = r - run; k < r; k++) toClear.push([k, c]);
          run = 1;
        }
      }
    }
    if (toClear.length > 0) {
      toClear.forEach(([r, c]) => {
        if (st.grid[r][c]) st.fx.burst(c * CELL + 14, r * CELL + 14, st.grid[r][c].color, 10);
        st.grid[r][c] = null;
      });
      st.score += toClear.length * 40;
      setScore(st.score);
      sound.play('score');
    }
  };

  const lock = () => {
    const st = stateRef.current;
    cellsOf(st.pill).forEach(({ x, y, color }) => {
      st.grid[y][x] = { color, virus: false };
    });
    clearMatches(st);

    const virusesLeft = st.grid.flat().filter((cell) => cell?.virus).length;
    if (virusesLeft === 0) {
      st.level += 1;
      st.score += 300;
      setScore(st.score);
      setHudInfo({ level: st.level });
      st.grid = makeJar(st.level);
      sound.play('levelUp');
    }

    st.pill = makePill();
    if (!valid(st.pill, st.grid)) {
      st.ended = true;
      sound.play('hit');
      onGameOver(st.score, 'Bottle filled to the top!');
    }
  };

  const move = (dx, dy) => {
    const st = stateRef.current;
    if (paused || st.ended) return false;
    const next = { ...st.pill, x: st.pill.x + dx, y: st.pill.y + dy };
    if (valid(next, st.grid)) {
      st.pill = next;
      return true;
    }
    return false;
  };

  const rotate = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    const next = st.pill.horiz
      ? { ...st.pill, horiz: false }
      : { ...st.pill, horiz: true, c1: st.pill.c2, c2: st.pill.c1 };
    if (valid(next, st.grid)) {
      st.pill = next;
      sound.play('click');
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); move(-1, 0); }
      else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); move(1, 0); }
      else if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); if (!move(0, 1)) lock(); }
      else if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); rotate(); }
      else if (e.code === 'Space') { e.preventDefault(); while (move(0, 1)) {} lock(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf;

    const loop = (ts) => {
      raf = requestAnimationFrame(loop);
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused && ts - st.lastDrop >= Math.max(180, 560 - st.level * 40)) {
        st.lastDrop = ts;
        if (!move(0, 1)) lock();
      }

      ctx.fillStyle = '#090d1a';
      ctx.fillRect(0, 0, W, H);

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const cell = st.grid[r][c];
          if (!cell) continue;
          ctx.fillStyle = cell.color;
          if (cell.virus) {
            ctx.beginPath(); ctx.arc(c * CELL + 14, r * CELL + 14, 10, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(c * CELL + 9, r * CELL + 11, 3, 3);
            ctx.fillRect(c * CELL + 16, r * CELL + 11, 3, 3);
          } else {
            ctx.fillRect(c * CELL + 2, r * CELL + 2, CELL - 4, CELL - 4);
          }
        }
      }

      cellsOf(st.pill).forEach(({ x, y, color }) => {
        ctx.fillStyle = color;
        ctx.fillRect(x * CELL + 2, y * CELL + 2, CELL - 4, CELL - 4);
      });

      st.fx.updateAndDraw(ctx, 1);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => move(-1, 0)}>LEFT</button>
          <button className="touch-btn" onPointerDown={rotate}>ROT</button>
          <button className="touch-btn" onPointerDown={() => move(1, 0)}>RIGHT</button>
          <button className="touch-btn" onPointerDown={() => { while (move(0, 1)) {} lock(); }}>DROP</button>
        </div>
      </div>
    </div>
  );
}
