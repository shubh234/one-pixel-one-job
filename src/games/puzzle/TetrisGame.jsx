import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { diffMult } from '../../utils/difficulty';
import { ParticleFX } from '../../utils/canvasFX';

const COLS = 10;
const ROWS = 20;
const CELL = 24;
const BOARD_W = COLS * CELL;
const SIDE_W = 128;
const W = BOARD_W + SIDE_W;
const H = ROWS * CELL;

const TETROMINOES = [
  { id: 'I', shape: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], color: '#06b6d4' },
  { id: 'O', shape: [[1,1],[1,1]], color: '#facc15' },
  { id: 'T', shape: [[0,1,0],[1,1,1],[0,0,0]], color: '#a855f7' },
  { id: 'J', shape: [[1,0,0],[1,1,1],[0,0,0]], color: '#3b82f6' },
  { id: 'L', shape: [[0,0,1],[1,1,1],[0,0,0]], color: '#f97316' },
  { id: 'S', shape: [[0,1,1],[1,1,0],[0,0,0]], color: '#22c55e' },
  { id: 'Z', shape: [[1,1,0],[0,1,1],[0,0,0]], color: '#ef4444' },
];

// Super Rotation System wall kicks (x, y) with y pointing UP as in the guideline; key = from>to
const KICKS_JLSTZ = {
  '0>1': [[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]], '1>0': [[0,0],[1,0],[1,-1],[0,2],[1,2]],
  '1>2': [[0,0],[1,0],[1,-1],[0,2],[1,2]],     '2>1': [[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
  '2>3': [[0,0],[1,0],[1,1],[0,-2],[1,-2]],    '3>2': [[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],
  '3>0': [[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],  '0>3': [[0,0],[1,0],[1,1],[0,-2],[1,-2]],
};
const KICKS_I = {
  '0>1': [[0,0],[-2,0],[1,0],[-2,-1],[1,2]],   '1>0': [[0,0],[2,0],[-1,0],[2,1],[-1,-2]],
  '1>2': [[0,0],[-1,0],[2,0],[-1,2],[2,-1]],   '2>1': [[0,0],[1,0],[-2,0],[1,-2],[-2,1]],
  '2>3': [[0,0],[2,0],[-1,0],[2,1],[-1,-2]],   '3>2': [[0,0],[-2,0],[1,0],[-2,-1],[1,2]],
  '3>0': [[0,0],[1,0],[-2,0],[1,-2],[-2,1]],   '0>3': [[0,0],[-1,0],[2,0],[-1,2],[2,-1]],
};
const LOCK_DELAY = 500;
const MAX_LOCK_RESETS = 15;
// Guideline gravity: seconds per row = (0.8 - (level-1)*0.007)^(level-1)
const gravityMs = (level) => Math.max(16, Math.pow(0.8 - (level - 1) * 0.007, level - 1) * 1000);

function makeBag() {
  const bag = TETROMINOES.map((t) => ({ id: t.id, shape: t.shape.map((r) => [...r]), color: t.color }));
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

function spawnFrom(t) {
  return {
    id: t.id,
    shape: t.shape.map((r) => [...r]),
    color: t.color,
    x: Math.floor((COLS - t.shape[0].length) / 2),
    y: 0,
    rot: 0,
  };
}

export function TetrisGame({ setScore, paused, onGameOver, setHudInfo, difficulty = 'normal' }) {
  const dm = diffMult(difficulty);
  const canvasRef = useRef(null);
  const stateRef = useRef(null);

  if (!stateRef.current) {
    const bag = makeBag();
    const first = spawnFrom(bag.pop());
    const next = spawnFrom(bag.pop());
    stateRef.current = {
      board: Array.from({ length: ROWS }, () => Array(COLS).fill(null)),
      bag,
      piece: first,
      next,
      hold: null,
      canHold: true,
      score: 0,
      lines: 0,
      level: 1,
      lastDrop: 0,
      lockStart: null,
      lockResets: 0,
      combo: -1,
      b2b: false,
      banner: null,
      ended: false,
      fx: new ParticleFX(),
    };
  }

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  const valid = (shape, x, y, board) =>
    shape.every((row, dy) =>
      row.every(
        (v, dx) =>
          !v ||
          (x + dx >= 0 &&
            x + dx < COLS &&
            y + dy >= 0 &&
            y + dy < ROWS &&
            !board[y + dy][x + dx])
      )
    );

  const nextBagPiece = (st) => {
    if (st.bag.length === 0) st.bag = makeBag();
    return spawnFrom(st.bag.pop());
  };

  const lockPiece = () => {
    const st = stateRef.current;
    const p = st.piece;
    p.shape.forEach((row, dy) =>
      row.forEach((v, dx) => {
        if (v && p.y + dy >= 0 && p.y + dy < ROWS) {
          st.board[p.y + dy][p.x + dx] = p.color;
        }
      })
    );

    let cleared = 0;
    const newBoard = [];
    for (let r = 0; r < ROWS; r++) {
      if (st.board[r].every(Boolean)) {
        cleared++;
        st.fx.burst(BOARD_W / 2, r * CELL + CELL / 2, '#facc15', 18);
      } else {
        newBoard.push(st.board[r]);
      }
    }
    while (newBoard.length < ROWS) newBoard.unshift(Array(COLS).fill(null));
    st.board = newBoard;

    if (cleared > 0) {
      // Guideline scoring: single/double/triple/TETRIS, back-to-back Tetris x1.5, combos
      let pts = [0, 100, 300, 500, 800][cleared] * st.level;
      const tetris = cleared === 4;
      if (tetris && st.b2b) pts = Math.floor(pts * 1.5);
      st.b2b = tetris;
      st.combo += 1;
      if (st.combo > 0) pts += 50 * st.combo * st.level;
      st.score += pts;
      st.lines += cleared;
      const prevLevel = st.level;
      st.level = Math.floor(st.lines / 10) + 1;
      setScore(st.score);
      setHudInfo({ level: st.level });
      const label = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRIS!'][cleared];
      st.banner = {
        text: tetris && pts > 800 * st.level ? 'B2B TETRIS!' : label,
        sub: st.combo > 0 ? `${st.combo} COMBO +${pts}` : `+${pts}`,
        life: 70,
      };
      if (st.level > prevLevel) st.banner = { text: `LEVEL ${st.level}`, sub: `+${pts}`, life: 80 };
      sound.play(cleared >= 4 || st.level > prevLevel ? 'levelUp' : 'score');
    } else {
      st.combo = -1;
      sound.play('hit');
    }
    st.lockStart = null;
    st.lockResets = 0;

    st.piece = st.next;
    st.next = nextBagPiece(st);
    st.canHold = true;

    if (!valid(st.piece.shape, st.piece.x, st.piece.y, st.board)) {
      st.ended = true;
      sound.play('gameOver');
      onGameOver(st.score, `Stack reached the top after ${st.lines} lines!`);
    }
  };

  const move = (dx, dy) => {
    const st = stateRef.current;
    if (paused || st.ended) return false;
    if (valid(st.piece.shape, st.piece.x + dx, st.piece.y + dy, st.board)) {
      st.piece.x += dx;
      st.piece.y += dy;
      if (dy > 0) {
        st.lockStart = null;
      } else if (st.lockStart !== null && st.lockResets < MAX_LOCK_RESETS) {
        st.lockStart = performance.now(); // move reset (infinity is capped at 15)
        st.lockResets += 1;
      }
      return true;
    }
    return false;
  };

  const rotate = (dir = 1) => {
    const st = stateRef.current;
    if (paused || st.ended || st.piece.id === 'O') return;
    const s = st.piece.shape;
    const rotated = dir > 0
      ? s[0].map((_, i) => s.map((row) => row[i]).reverse())
      : s[0].map((_, i) => s.map((row) => row[row.length - 1 - i]));
    const from = st.piece.rot || 0;
    const to = (from + (dir > 0 ? 1 : 3)) % 4;
    const table = st.piece.id === 'I' ? KICKS_I : KICKS_JLSTZ;
    for (const [kx, ky] of table[`${from}>${to}`]) {
      if (valid(rotated, st.piece.x + kx, st.piece.y - ky, st.board)) {
        st.piece.shape = rotated;
        st.piece.x += kx;
        st.piece.y -= ky;
        st.piece.rot = to;
        if (st.lockStart !== null && st.lockResets < MAX_LOCK_RESETS) {
          st.lockStart = performance.now();
          st.lockResets += 1;
        }
        sound.play('click');
        return;
      }
    }
  };

  const hardDrop = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    let dist = 0;
    while (move(0, 1)) dist++;
    st.score += dist * 2;
    setScore(st.score);
    lockPiece();
  };

  const holdPiece = () => {
    const st = stateRef.current;
    if (paused || st.ended || !st.canHold) return;
    const base = TETROMINOES.find((t) => t.id === st.piece.id);
    const currentReset = spawnFrom(base);
    if (!st.hold) {
      st.hold = currentReset;
      st.piece = st.next;
      st.next = nextBagPiece(st);
    } else {
      const swap = st.hold;
      st.hold = currentReset;
      st.piece = spawnFrom(TETROMINOES.find((t) => t.id === swap.id));
    }
    st.canHold = false;
    sound.play('click');
  };

  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); move(-1, 0); }
      else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); move(1, 0); }
      else if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); if (move(0, 1)) { stateRef.current.score += 1; setScore(stateRef.current.score); } }
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'x' || e.key === 'X') { e.preventDefault(); rotate(1); }
      else if (e.key === 'z' || e.key === 'Z' || e.key === 'Control') { e.preventDefault(); rotate(-1); }
      else if (e.code === 'Space') { e.preventDefault(); hardDrop(); }
      else if (e.key === 'c' || e.key === 'C' || e.key === 'Shift') { e.preventDefault(); holdPiece(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf;

    const drawBlock = (x, y, color, alpha = 1) => {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(x + 2, y + 2, CELL - 4, 4);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(x + 2, y + CELL - 5, CELL - 4, 3);
      ctx.globalAlpha = 1;
    };

    const drawMiniPiece = (piece, ox, oy) => {
      if (!piece) return;
      const cell = 16;
      const w = piece.shape[0].length * cell;
      const h = piece.shape.length * cell;
      const sx = ox + (96 - w) / 2;
      const sy = oy + (56 - h) / 2;
      piece.shape.forEach((row, dy) =>
        row.forEach((v, dx) => {
          if (v) {
            ctx.fillStyle = piece.color;
            ctx.fillRect(sx + dx * cell + 1, sy + dy * cell + 1, cell - 2, cell - 2);
          }
        })
      );
    };

    const loop = (ts) => {
      raf = requestAnimationFrame(loop);
      const st = stateRef.current;
      if (st.ended) return;

      const dropMs = Math.max(16, gravityMs(st.level) / dm);
      if (paused) {
        st.lastDrop = ts; // don't bank gravity while paused
        if (st.lockStart !== null) st.lockStart = ts;
      } else {
        const grounded = !valid(st.piece.shape, st.piece.x, st.piece.y + 1, st.board);
        if (grounded) {
          // Lock delay: a grounded piece can still slide / rotate for half a second
          if (st.lockStart === null) st.lockStart = ts;
          if (ts - st.lockStart >= LOCK_DELAY || st.lockResets >= MAX_LOCK_RESETS) lockPiece();
          st.lastDrop = ts;
        } else if (ts - st.lastDrop >= dropMs) {
          st.lastDrop = ts;
          move(0, 1);
        }
      }

      // Board background & subtle grid
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(148,163,184,0.1)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= COLS; x++) {
        ctx.beginPath(); ctx.moveTo(x * CELL, 0); ctx.lineTo(x * CELL, H); ctx.stroke();
      }
      for (let y = 0; y <= ROWS; y++) {
        ctx.beginPath(); ctx.moveTo(0, y * CELL); ctx.lineTo(BOARD_W, y * CELL); ctx.stroke();
      }

      // Placed blocks
      st.board.forEach((row, y) =>
        row.forEach((c, x) => {
          if (c) drawBlock(x * CELL, y * CELL, c);
        })
      );

      // Ghost piece
      let ghostY = st.piece.y;
      while (valid(st.piece.shape, st.piece.x, ghostY + 1, st.board)) ghostY++;
      st.piece.shape.forEach((row, dy) =>
        row.forEach((v, dx) => {
          if (v) {
            ctx.strokeStyle = st.piece.color;
            ctx.lineWidth = 2;
            ctx.strokeRect((st.piece.x + dx) * CELL + 2, (ghostY + dy) * CELL + 2, CELL - 4, CELL - 4);
          }
        })
      );

      // Active piece
      st.piece.shape.forEach((row, dy) =>
        row.forEach((v, dx) => {
          if (v) drawBlock((st.piece.x + dx) * CELL, (st.piece.y + dy) * CELL, st.piece.color);
        })
      );

      // Side Panel (NEXT, HOLD, LINES, LEVEL)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(BOARD_W, 0, SIDE_W, H);
      ctx.fillStyle = '#334155';
      ctx.fillRect(BOARD_W, 0, 2, H);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 12px "Courier New", monospace';
      ctx.fillText('NEXT', BOARD_W + 16, 26);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(BOARD_W + 16, 34, 96, 62);
      drawMiniPiece(st.next, BOARD_W + 16, 37);

      ctx.fillStyle = '#94a3b8';
      ctx.fillText('HOLD (C)', BOARD_W + 16, 122);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(BOARD_W + 16, 130, 96, 62);
      drawMiniPiece(st.hold, BOARD_W + 16, 133);

      ctx.fillStyle = '#94a3b8';
      ctx.fillText('LINES', BOARD_W + 16, 228);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 20px "Courier New", monospace';
      ctx.fillText(String(st.lines), BOARD_W + 16, 252);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 12px "Courier New", monospace';
      ctx.fillText('LEVEL', BOARD_W + 16, 290);
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 20px "Courier New", monospace';
      ctx.fillText(String(st.level), BOARD_W + 16, 314);

      if (st.banner && st.banner.life > 0) {
        if (!paused) st.banner.life -= 1;
        const a = Math.min(1, st.banner.life / 20);
        ctx.globalAlpha = a;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(20, H / 2 - 40, BOARD_W - 40, 64);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.strokeRect(20, H / 2 - 40, BOARD_W - 40, 64);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 22px "Courier New", monospace';
        ctx.fillText(st.banner.text, BOARD_W / 2, H / 2 - 10);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 13px "Courier New", monospace';
        ctx.fillText(st.banner.sub, BOARD_W / 2, H / 2 + 12);
        ctx.textAlign = 'left';
        ctx.globalAlpha = 1;
      }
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
          <button className="touch-btn" onPointerDown={() => rotate(1)}>ROTATE</button>
          <button className="touch-btn" onPointerDown={() => move(1, 0)}>RIGHT</button>
        </div>
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={holdPiece}>HOLD</button>
          <button className="touch-btn" onPointerDown={() => move(0, 1)}>DOWN</button>
          <button className="touch-btn" onPointerDown={hardDrop}>DROP</button>
        </div>
      </div>
    </div>
  );
}
