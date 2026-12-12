import React, { useState } from 'react';
import { sound } from '../../utils/sound';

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

export function ConnectFourGame({ score, setScore, paused, onGameOver }) {
  const [board, setBoard] = useState(() => Array.from({ length: ROWS }, () => Array(COLS).fill(0)));
  const [lastDrop, setLastDrop] = useState(null);
  const [msg, setMsg] = useState('Drop a red disc into any column');

  const findRow = (b, col) => {
    for (let r = ROWS - 1; r >= 0; r--) if (b[r][col] === 0) return r;
    return -1;
  };

  const drop = (col) => {
    if (paused) return;
    const afterPlayer = dropInCol(board, col, 1);
    if (!afterPlayer) return;
    sound.play('move');

    if (checkWin(afterPlayer, 1)) {
      setBoard(afterPlayer);
      setScore(score + 200);
      sound.play('score');
      setTimeout(() => onGameOver(score + 200, 'Connected 4 in a row!', 'YOU WIN!'), 500);
      return;
    }

    const validCols = Array.from({ length: COLS }, (_, c) => c).filter((c) => afterPlayer[0][c] === 0);
    if (!validCols.length) {
      setBoard(afterPlayer);
      setTimeout(() => onGameOver(score + 50, 'Board full — Draw!', 'DRAW!'), 450);
      return;
    }

    // CPU AI: win if possible, else block player, else center/random
    let cpuCol = validCols.find((c) => checkWin(dropInCol(afterPlayer, c, 2), 2));
    if (cpuCol === undefined) cpuCol = validCols.find((c) => checkWin(dropInCol(afterPlayer, c, 1), 1));
    if (cpuCol === undefined && validCols.includes(3)) cpuCol = 3;
    if (cpuCol === undefined) cpuCol = validCols[Math.floor(Math.random() * validCols.length)];

    const afterCpu = dropInCol(afterPlayer, cpuCol, 2);
    const cpuRow = findRow(afterPlayer, cpuCol);
    setLastDrop(`${cpuRow},${cpuCol}`);
    setBoard(afterCpu);
    setScore(score + 10);

    if (checkWin(afterCpu, 2)) {
      setMsg('CPU connected 4!');
      setTimeout(() => onGameOver(score + 10, 'CPU lined up 4 yellow discs!'), 500);
    } else if (afterCpu[0].every((v) => v !== 0)) {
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
