import React, { useState } from 'react';
import { sound } from '../../utils/sound';

function initCheckers() {
  const b = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) b[r][c] = { p: 2, king: false };
        else if (r > 4) b[r][c] = { p: 1, king: false };
      }
    }
  }
  return b;
}

function getMoves(b, r, c) {
  const piece = b[r][c];
  if (!piece) return [];
  const dirs = piece.king
    ? [[-1,-1],[-1,1],[1,-1],[1,1]]
    : piece.p === 1
    ? [[-1,-1],[-1,1]]
    : [[1,-1],[1,1]];

  const moves = [];
  dirs.forEach(([dr, dc]) => {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      if (!b[nr][nc]) {
        moves.push({ tr: nr, tc: nc, cap: null });
      } else if (b[nr][nc].p !== piece.p) {
        const jr = nr + dr;
        const jc = nc + dc;
        if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8 && !b[jr][jc]) {
          moves.push({ tr: jr, tc: jc, cap: [nr, nc] });
        }
      }
    }
  });
  return moves;
}

export function CheckersGame({ score, setScore, paused, onGameOver }) {
  const [board, setBoard] = useState(() => initCheckers());
  const [sel, setSel] = useState(null);

  const applyMove = (b, r, c, mv) => {
    const next = b.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
    const piece = next[r][c];
    next[r][c] = null;
    if (mv.cap) next[mv.cap[0]][mv.cap[1]] = null;
    if ((piece.p === 1 && mv.tr === 0) || (piece.p === 2 && mv.tr === 7)) piece.king = true;
    next[mv.tr][mv.tc] = piece;
    return next;
  };

  const clickSquare = (r, c) => {
    if (paused) return;
    if (sel) {
      const legal = getMoves(board, sel[0], sel[1]).find((m) => m.tr === r && m.tc === c);
      if (legal) {
        const afterPlayer = applyMove(board, sel[0], sel[1], legal);
        let ns = score + (legal.cap ? 50 : 10);
        setScore(ns);
        setSel(null);
        sound.play(legal.cap ? 'score' : 'move');

        const cpuPieces = afterPlayer.flat().filter((x) => x && x.p === 2).length;
        if (cpuPieces === 0) {
          setBoard(afterPlayer);
          onGameOver(ns + 200, 'Captured all opponent checkers!', 'CHECKERS WIN!');
          return;
        }

        // CPU turn
        const cpuMoves = [];
        for (let cr = 0; cr < 8; cr++) {
          for (let cc = 0; cc < 8; cc++) {
            if (afterPlayer[cr][cc]?.p === 2) {
              getMoves(afterPlayer, cr, cc).forEach((m) => cpuMoves.push({ r: cr, c: cc, m }));
            }
          }
        }
        if (!cpuMoves.length) {
          setBoard(afterPlayer);
          onGameOver(ns + 200, 'CPU has no legal moves left!', 'CHECKERS WIN!');
          return;
        }
        const capMove = cpuMoves.find((x) => x.m.cap);
        const pick = capMove || cpuMoves[Math.floor(Math.random() * cpuMoves.length)];
        const afterCpu = applyMove(afterPlayer, pick.r, pick.c, pick.m);
        setBoard(afterCpu);

        const pPieces = afterCpu.flat().filter((x) => x && x.p === 1).length;
        if (pPieces === 0) {
          onGameOver(ns, 'All your checkers were captured!');
        }
        return;
      }
    }

    if (board[r][c]?.p === 1) {
      setSel([r, c]);
      sound.play('click');
    } else {
      setSel(null);
    }
  };

  const highlights = sel ? getMoves(board, sel[0], sel[1]) : [];

  return (
    <div className="board-panel">
      <div style={{ fontFamily: 'var(--mono-font)', fontSize: 12 }}>
        You are Red · Click piece then highlighted square
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(8, minmax(34px, 42px))',
          border: '3px solid #24221d',
        }}
      >
        {board.map((row, r) =>
          row.map((cell, c) => {
            const dark = (r + c) % 2 === 1;
            const isSel = sel && sel[0] === r && sel[1] === c;
            const isHint = highlights.some((m) => m.tr === r && m.tc === c);
            return (
              <button
                key={`${r}-${c}`}
                onClick={() => clickSquare(r, c)}
                style={{
                  aspectRatio: '1',
                  border: isSel ? '2px solid #facc15' : 0,
                  background: isHint ? '#86efac' : dark ? '#334155' : '#f1f5f9',
                  display: 'grid',
                  placeItems: 'center',
                  padding: 0,
                }}
              >
                {cell && (
                  <span
                    style={{
                      width: '72%',
                      height: '72%',
                      borderRadius: '50%',
                      background: cell.p === 1 ? '#ef4444' : '#1e293b',
                      border: cell.king ? '3px solid #facc15' : '2px solid #fff',
                    }}
                  />
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
