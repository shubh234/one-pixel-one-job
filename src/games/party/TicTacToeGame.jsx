import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function checkWin(b) {
  for (const [a, c, d] of LINES) {
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return { winner: b[a], line: [a, c, d] };
  }
  return null;
}

export function TicTacToeGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [board, setBoard] = useState(Array(9).fill(null));
  const [round, setRound] = useState(1);
  const [wins, setWins] = useState(0);

  useEffect(() => {
    setHudInfo({ level: `RND ${round}` });
  }, [round, setHudInfo]);

  const cpuPick = (b) => {
    const empty = b.map((v, i) => (v ? -1 : i)).filter((i) => i !== -1);
    for (const mark of ['O', 'X']) {
      for (const i of empty) {
        const test = [...b];
        test[i] = mark;
        if (checkWin(test)) return i;
      }
    }
    if (b[4] === null) return 4;
    return empty[Math.floor(Math.random() * empty.length)];
  };

  const play = (idx) => {
    if (paused || board[idx] || checkWin(board)) return;
    const next = [...board];
    next[idx] = 'X';
    sound.play('click');

    const w1 = checkWin(next);
    if (w1) {
      setBoard(next);
      const ns = score + 100;
      setScore(ns);
      setWins((w) => w + 1);
      sound.play('score');
      setTimeout(() => {
        setRound((r) => r + 1);
        setBoard(Array(9).fill(null));
      }, 650);
      return;
    }

    if (next.every(Boolean)) {
      setBoard(next);
      setTimeout(() => {
        setRound((r) => r + 1);
        setBoard(Array(9).fill(null));
      }, 650);
      return;
    }

    const cpuIdx = cpuPick(next);
    next[cpuIdx] = 'O';
    setBoard(next);

    const w2 = checkWin(next);
    if (w2) {
      sound.play('hit');
      setTimeout(() => onGameOver(score, `CPU won round ${round}! Total wins: ${wins}`), 550);
    } else if (next.every(Boolean)) {
      setTimeout(() => {
        setRound((r) => r + 1);
        setBoard(Array(9).fill(null));
      }, 650);
    }
  };

  const winInfo = checkWin(board);

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(340px, 100%)', padding: 18 }}>
      <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 12, color: '#facc15' }}>
        YOU (X) VS CPU (O) · WINS: {wins}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 80px)', gap: 8 }}>
        {board.map((v, i) => {
          const isWin = winInfo?.line.includes(i);
          return (
            <button
              key={i}
              onClick={() => play(i)}
              style={{
                width: 80,
                height: 80,
                background: isWin ? '#15803d' : '#1e293b',
                border: '2px solid #38bdf8',
                borderRadius: 8,
                fontFamily: 'var(--pixel-font)',
                fontSize: 28,
                color: v === 'X' ? '#38bdf8' : '#ef4444',
                cursor: 'pointer',
              }}
            >
              {v || ''}
            </button>
          );
        })}
      </div>
    </div>
  );
}
