import React, { useState } from 'react';
import { sound } from '../../utils/sound';
import { useKeyDown } from '../../utils/useKeyDown';

const ROWS = 6;
const COLS = 7;

function checkWin(b, player) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (c + 3 < COLS && [0,1,2,3].every((k) => b[r][c + k] === player)) return true;
      if (r + 3 < ROWS && [0,1,2,3].every((k) => b[r + k][c] === player)) return true;
      if (r + 3 < ROWS && c + 3 < COLS && [0,1,2,3].every((k) => b[r + k][c + k] === player)) return true;
      if (r - 3 >= 0 && c + 3 < COLS && [0,1,2,3].every((k) => b[r - k][c + k] === player)) return true;
    }
  }
  return false;
}

function dropInCol(b, col, player) {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (b[r][col] === 0) {
      const next = b.map((row) => [...row]);
      next[r][col] = player;
      return next;
    }
  }
  return null;
}

// ---- CPU: depth-limited negamax with alpha-beta and a classic 4-window heuristic ----
const ORDER = [3, 2, 4, 1, 5, 0, 6];

function scoreWindow(w, p) {
  const o = p === 2 ? 1 : 2;
  const mine = w.filter((v) => v === p).length;
  const theirs = w.filter((v) => v === o).length;
  const empty = 4 - mine - theirs;
  if (mine === 4) return 1000;
  if (mine === 3 && empty === 1) return 6;
  if (mine === 2 && empty === 2) return 2;
  if (theirs === 3 && empty === 1) return -8;
  return 0;
}

function evaluate(b, p) {
  let sc = 0;
  for (let r = 0; r < ROWS; r++) if (b[r][3] === p) sc += 3; // centre control
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (c + 3 < COLS) sc += scoreWindow([0, 1, 2, 3].map((k) => b[r][c + k]), p);
      if (r + 3 < ROWS) sc += scoreWindow([0, 1, 2, 3].map((k) => b[r + k][c]), p);
      if (r + 3 < ROWS && c + 3 < COLS) sc += scoreWindow([0, 1, 2, 3].map((k) => b[r + k][c + k]), p);
      if (r - 3 >= 0 && c + 3 < COLS) sc += scoreWindow([0, 1, 2, 3].map((k) => b[r - k][c + k]), p);
    }
  }
  return sc;
}

function negamax(b, depth, alpha, beta, p) {
  const o = p === 2 ? 1 : 2;
  if (checkWin(b, o)) return { score: -100000 - depth };
  const moves = ORDER.filter((c) => b[0][c] === 0);
  if (!moves.length) return { score: 0 };
  if (depth === 0) return { score: evaluate(b, p) - evaluate(b, o) };
  let best = { score: -Infinity, col: moves[0] };
  for (const c of moves) {
    const child = dropInCol(b, c, p);
    const res = -negamax(child, depth - 1, -beta, -alpha, o).score;
    if (res > best.score) best = { score: res, col: c };
    alpha = Math.max(alpha, res);
    if (alpha >= beta) break;
  }
  return best;
}

const DEPTH = { easy: 1, normal: 4, hard: 6 };

export function ConnectFourGame({ score, setScore, paused, onGameOver, difficulty = 'normal' }) {
  const [board, setBoard] = useState(() => Array.from({ length: ROWS }, () => Array(COLS).fill(0)));

  useKeyDown((e) => {
    if (/^[1-7]$/.test(e.key)) { e.preventDefault(); drop(Number(e.key) - 1); }
  });
  const [lastDrop, setLastDrop] = useState(null);
  const [over, setOver] = useState(false);
  const [msg, setMsg] = useState('Drop a red disc into any column');

  const findRow = (b, col) => {
    for (let r = ROWS - 1; r >= 0; r--) if (b[r][col] === 0) return r;
    return -1;
  };

  const drop = (col) => {
    if (paused || over) return;
    const afterPlayer = dropInCol(board, col, 1);
    if (!afterPlayer) return;
    sound.play('move');

    if (checkWin(afterPlayer, 1)) {
      setBoard(afterPlayer);
      setScore(score + 200);
      sound.play('score');
      setOver(true);
      setTimeout(() => onGameOver(score + 200, 'Connected 4 in a row!', 'YOU WIN!'), 500);
      return;
    }

    const validCols = Array.from({ length: COLS }, (_, c) => c).filter((c) => afterPlayer[0][c] === 0);
    if (!validCols.length) {
      setBoard(afterPlayer);
      setOver(true);
      setTimeout(() => onGameOver(score + 50, 'Board full — Draw!', 'DRAW!'), 450);
      return;
    }

    // CPU: look-ahead search (deeper on harder settings); Easy also makes the odd random move
    let cpuCol = negamax(afterPlayer, DEPTH[difficulty] || 4, -Infinity, Infinity, 2).col;
    if (difficulty === 'easy' && Math.random() < 0.35) {
      cpuCol = validCols[Math.floor(Math.random() * validCols.length)];
    }

    const afterCpu = dropInCol(afterPlayer, cpuCol, 2);
    const cpuRow = findRow(afterPlayer, cpuCol);
    setLastDrop(`${cpuRow},${cpuCol}`);
    setBoard(afterCpu);
    setScore(score + 10);

    if (checkWin(afterCpu, 2)) {
      setMsg('CPU connected 4!');
      setOver(true);
      setTimeout(() => onGameOver(score + 10, 'CPU lined up 4 yellow discs!'), 500);
    } else if (afterCpu[0].every((v) => v !== 0)) {
      setOver(true);
      setTimeout(() => onGameOver(score + 50, 'Draw game!', 'DRAW!'), 450);
    }
  };

  return (
    <div className="board-panel">
      <div style={{ fontFamily: 'var(--mono-font)', fontSize: 12 }}>{msg}</div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${COLS}, minmax(36px, 46px))`,
          gap: 6,
          padding: 10,
          background: '#2563eb',
          border: '3px solid #1e3a8a',
        }}
      >
        {board.map((row, r) =>
          row.map((v, c) => (
            <button
              key={`${r}-${c}`}
              onClick={() => drop(c)}
              className={v !== 0 && lastDrop === `${r},${c}` ? 'gem-tile pop' : 'gem-tile'}
              style={{
                aspectRatio: '1',
                borderRadius: '50%',
                border: '2px solid #1e3a8a',
                background: v === 1 ? 'radial-gradient(circle at 30% 30%, #fca5a5, #ef4444)' : v === 2 ? 'radial-gradient(circle at 30% 30%, #fef08a, #eab308)' : '#e2e8f0',
                boxShadow: v ? 'inset 0 -3px 0 rgba(0,0,0,0.25)' : 'inset 0 3px 0 rgba(0,0,0,0.18)',
                padding: 0,
              }}
              aria-label={`Column ${c + 1}`}
            />
          ))
        )}
      </div>
    </div>
  );
}
