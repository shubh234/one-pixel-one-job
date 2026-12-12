import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { ParticleFX } from '../../utils/canvasFX';
import { drawSprite, SPRITES, PALETTE } from '../../utils/pixelDraw';

const COLS = 8;
const ROWS = 15;
const CELL = 24;
const BOTTLE_X = 114;
const BOTTLE_Y = 34;
const W = 420;
const H = 408;
const COLORS = ['#ef4444', '#38bdf8', '#facc15'];

let nextLinkId = 1;

function makeJar(level) {
  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  const target = Math.min(28, 4 + level * 4);
  let placed = 0;
  let guard = 0;
  while (placed < target && guard < 300) {
    guard++;
    const r = 5 + Math.floor(Math.random() * (ROWS - 5));
    const c = Math.floor(Math.random() * COLS);
    if (!grid[r][c]) {
      grid[r][c] = { color: COLORS[placed % 3], virus: true, linkId: 0 };
      placed++;
    }
  }
  return grid;
}

function makePill() {
  return {
    x: 3,
    y: 0,
    rot: 0, // 0: c1-c2 horiz, 1: c1/c2 vert, 2: c2-c1 horiz, 3: c2/c1 vert
    c1: COLORS[Math.floor(Math.random() * 3)],
    c2: COLORS[Math.floor(Math.random() * 3)],
    linkId: nextLinkId++,
  };
}

function cellsOf(p) {
  if (p.rot === 0) return [{ x: p.x, y: p.y, color: p.c1, side: 'L' }, { x: p.x + 1, y: p.y, color: p.c2, side: 'R' }];
  if (p.rot === 1) return [{ x: p.x, y: p.y, color: p.c1, side: 'T' }, { x: p.x, y: p.y + 1, color: p.c2, side: 'B' }];
  if (p.rot === 2) return [{ x: p.x, y: p.y, color: p.c2, side: 'L' }, { x: p.x + 1, y: p.y, color: p.c1, side: 'R' }];
  return [{ x: p.x, y: p.y, color: p.c2, side: 'T' }, { x: p.x, y: p.y + 1, color: p.c1, side: 'B' }];
}

function valid(p, grid) {
  return cellsOf(p).every(({ x, y }) => x >= 0 && x < COLS && y >= 0 && y < ROWS && !grid[y][x]);
}

export function DrPixelGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    grid: makeJar(1),
    pill: makePill(),
    nextPill: makePill(),
    level: 1,
    lastDrop: 0,
    animT: 0,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  const applyGravityOnce = (grid) => {
    let moved = false;
    // Scan bottom-up so falling blocks settle cleanly
    for (let r = ROWS - 2; r >= 0; r--) {
      for (let c = 0; c < COLS; c++) {
        const cell = grid[r][c];
        if (!cell || cell.virus) continue;
        // Check if linked horizontally to right neighbor
        if (cell.linkId > 0 && c + 1 < COLS && grid[r][c + 1]?.linkId === cell.linkId) {
          if (!grid[r + 1][c] && !grid[r + 1][c + 1]) {
            grid[r + 1][c] = cell;
            grid[r + 1][c + 1] = grid[r][c + 1];
            grid[r][c] = null;
            grid[r][c + 1] = null;
            moved = true;
          }
          c++; // skip right partner
        } else if (cell.linkId > 0 && c - 1 >= 0 && grid[r][c - 1]?.linkId === cell.linkId) {
          // handled by left partner
        } else {
          // Single dot or vertical pair (bottom checks first, then top follows)
          if (!grid[r + 1][c]) {
            grid[r + 1][c] = cell;
            grid[r][c] = null;
            moved = true;
          }
        }
      }
    }
    return moved;
  };

  const resolveMatchesAndCascades = (st) => {
    let combo = 0;
    while (true) {
      const toClear = new Set();
      for (let r = 0; r < ROWS; r++) {
        let run = 1;
        for (let c = 1; c <= COLS; c++) {
          if (c < COLS && st.grid[r][c] && st.grid[r][c - 1] && st.grid[r][c].color === st.grid[r][c - 1].color) run++;
          else {
            if (run >= 4) for (let k = c - run; k < c; k++) toClear.add(`${r},${k}`);
            run = 1;
          }
        }
      }
      for (let c = 0; c < COLS; c++) {
        let run = 1;
        for (let r = 1; r <= ROWS; r++) {
          if (r < ROWS && st.grid[r][c] && st.grid[r - 1][c] && st.grid[r][c].color === st.grid[r - 1][c].color) run++;
          else {
            if (run >= 4) for (let k = r - run; k < r; k++) toClear.add(`${k},${c}`);
            run = 1;
          }
        }
      }

      if (toClear.size === 0) break;
      combo++;

      const clearedLinkIds = new Set();
      toClear.forEach((key) => {
        const [r, c] = key.split(',').map(Number);
        const cell = st.grid[r][c];
        if (cell) {
          if (cell.linkId > 0) clearedLinkIds.add(cell.linkId);
          st.fx.burst(BOTTLE_X + c * CELL + 12, BOTTLE_Y + r * CELL + 12, cell.color, 10);
          st.grid[r][c] = null;
        }
      });

      // Unlink any surviving half of a split capsule
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (st.grid[r][c] && clearedLinkIds.has(st.grid[r][c].linkId)) {
            st.grid[r][c].linkId = 0;
          }
        }
      }

      st.score += toClear.size * 50 * combo;
      setScore(st.score);
      sound.play(combo > 1 ? 'powerUp' : 'score');

      // Cascade all unsupported pills down before checking next chain
      while (applyGravityOnce(st.grid)) {}
    }
  };

  const lock = () => {
    const st = stateRef.current;
    cellsOf(st.pill).forEach(({ x, y, color }) => {
      st.grid[y][x] = { color, virus: false, linkId: st.pill.linkId };
    });
    resolveMatchesAndCascades(st);

    const virusesLeft = st.grid.flat().filter((cell) => cell?.virus).length;
    if (virusesLeft === 0) {
      st.level += 1;
      st.score += 400;
      setScore(st.score);
      setHudInfo({ level: st.level });
      st.grid = makeJar(st.level);
      sound.play('levelUp');
    }

    st.pill = st.nextPill;
    st.nextPill = makePill();
    if (!valid(st.pill, st.grid)) {
      st.ended = true;
      sound.play('hit');
      onGameOver(st.score, 'Bottle filled to the neck!');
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
    const nextRot = (st.pill.rot + 1) % 4;
    let next = { ...st.pill, rot: nextRot };
    if (!valid(next, st.grid)) {
      next = { ...st.pill, x: st.pill.x - 1, rot: nextRot };
    }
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
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'z') { e.preventDefault(); rotate(); }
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

    const drawVirus = (x, y, color, anim) => {
      const bob = Math.sin(anim) * 1.5;
      const vFrame = Math.floor(anim) % 2 === 0 ? SPRITES.virus1 : SPRITES.virus2;
      drawSprite(ctx, vFrame, { ...PALETTE, C: color }, x + CELL / 2, y + CELL / 2 + bob, 2.5);
    };

    const drawPillCell = (x, y, color) => {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(x + CELL / 2, y + CELL / 2, CELL / 2 - 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x + CELL / 2, y + CELL / 2, CELL / 2 - 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(x + CELL / 2 - 3, y + CELL / 2 - 3, 3, 0, Math.PI * 2);
      ctx.fill();
    };

    const loop = (ts) => {
      raf = requestAnimationFrame(loop);
      const st = stateRef.current;
      if (st.ended) return;

      st.animT += 0.08;
      if (!paused && ts - st.lastDrop >= Math.max(180, 540 - st.level * 38)) {
        st.lastDrop = ts;
        if (!move(0, 1)) lock();
      }

      // Background
      ctx.fillStyle = '#0b1022';
      ctx.fillRect(0, 0, W, H);

      // Left Panel: Magnifying Virus Jar
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      ctx.strokeRect(14, 150, 84, 108);
      ctx.fillStyle = '#111827';
      ctx.fillRect(16, 152, 80, 104);
      const virusColors = COLORS.filter((c) => st.grid.flat().some((cell) => cell?.virus && cell.color === c));
      virusColors.forEach((vc, idx) => {
        drawVirus(24 + (idx % 2) * 34, 168 + Math.floor(idx / 2) * 40, vc, st.animT + idx * 1.4);
      });

      // Center: Glass Pill Bottle
      ctx.fillStyle = '#050814';
      ctx.fillRect(BOTTLE_X, BOTTLE_Y, COLS * CELL, ROWS * CELL);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 4;
      ctx.strokeRect(BOTTLE_X - 2, BOTTLE_Y - 2, COLS * CELL + 4, ROWS * CELL + 4);
      // Bottle neck
      ctx.fillStyle = '#050814';
      ctx.fillRect(BOTTLE_X + 64, BOTTLE_Y - 18, 64, 18);
      ctx.strokeRect(BOTTLE_X + 62, BOTTLE_Y - 18, 68, 16);

      // Grid contents
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const cell = st.grid[r][c];
          if (!cell) continue;
          const px = BOTTLE_X + c * CELL;
          const py = BOTTLE_Y + r * CELL;
          if (cell.virus) drawVirus(px, py, cell.color, st.animT + c * 0.5);
          else drawPillCell(px, py, cell.color);
        }
      }

      // Active Pill
      cellsOf(st.pill).forEach(({ x, y, color }) => {
        drawPillCell(BOTTLE_X + x * CELL, BOTTLE_Y + y * CELL, color);
      });

      // Right Panel: Dr. Pixel & Next Pill
      const rx = BOTTLE_X + COLS * CELL + 18;
      ctx.fillStyle = '#111827';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.fillRect(rx, 46, 92, 92);
      ctx.strokeRect(rx, 46, 92, 92);
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 11px monospace';
      ctx.fillText('NEXT', rx + 30, 64);
      drawPillCell(rx + 22, 82, st.nextPill.c1);
      drawPillCell(rx + 46, 82, st.nextPill.c2);

      // Dr. Pixel sprite
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(rx + 26, 200, 40, 48); // lab coat
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(rx + 32, 174, 28, 24); // head
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(rx + 30, 170, 32, 6); // headband
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(rx + 41, 168, 10, 10); // mirror
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(rx + 37, 184, 4, 4);
      ctx.fillRect(rx + 49, 184, 4, 4);

      const vLeft = st.grid.flat().filter((c) => c?.virus).length;
      ctx.fillStyle = '#facc15';
      ctx.fillText(`VIRUS: ${vLeft}`, rx + 12, 278);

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
          <button className="touch-btn" onPointerDown={rotate}>ROTATE</button>
          <button className="touch-btn" onPointerDown={() => { if (!move(0, 1)) lock(); }}>DOWN</button>
          <button className="touch-btn" onPointerDown={() => move(1, 0)}>RIGHT</button>
        </div>
      </div>
    </div>
  );
}
