import React, { useState } from 'react';
import { sound } from '../../utils/sound';

const SIZE = 8;
const SHAPES = [
  { cells: [[0, 0], [0, 1], [1, 0], [1, 1]], color: '#facc15' },
  { cells: [[0, 0], [0, 1], [0, 2]], color: '#38bdf8' },
  { cells: [[0, 0], [1, 0], [2, 0]], color: '#22c55e' },
  { cells: [[0, 0], [0, 1], [1, 1]], color: '#f43f5e' },
  { cells: [[0, 0]], color: '#a855f7' },
  { cells: [[0, 0], [0, 1]], color: '#fb923c' },
];

const randPiece = () => SHAPES[Math.floor(Math.random() * SHAPES.length)];

export function BrickDropper1010Game({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [board, setBoard] = useState(() => Array.from({ length: SIZE }, () => Array(SIZE).fill(null)));
  const [tray, setTray] = useState(() => [randPiece(), randPiece(), randPiece()]);
  const [sel, setSel] = useState(0);

  const canPlace = (b, piece, r0, c0) =>
    piece.cells.every(([dr, dc]) => {
      const r = r0 + dr;
      const c = c0 + dc;
      return r >= 0 && r < SIZE && c >= 0 && c < SIZE && !b[r][c];
    });

  const placeAt = (r0, c0) => {
    const piece = tray[sel];
    if (paused || !piece || !canPlace(board, piece, r0, c0)) return;

    const next = board.map((r) => [...r]);
    piece.cells.forEach(([dr, dc]) => {
      next[r0 + dr][c0 + dc] = piece.color;
    });

    // Clear full rows & columns simultaneously
    const fullRows = [];
    const fullCols = [];
    for (let r = 0; r < SIZE; r++) if (next[r].every(Boolean)) fullRows.push(r);
    for (let c = 0; c < SIZE; c++) if (next.every((row) => row[c])) fullCols.push(c);

    fullRows.forEach((r) => next[r].fill(null));
    fullCols.forEach((c) => next.forEach((row) => { row[c] = null; }));

    const cleared = fullRows.length + fullCols.length;
    const pts = piece.cells.length * 10 + cleared * 100;
    const ns = score + pts;
    setScore(ns);
    setHudInfo?.({ level: Math.floor(ns / 400) + 1 });
    sound.play(cleared > 0 ? 'score' : 'click');

    const nextTray = tray.map((p, i) => (i === sel ? null : p));
    const finalTray = nextTray.every((p) => p === null) ? [randPiece(), randPiece(), randPiece()] : nextTray;
    const nextSel = finalTray.findIndex(Boolean);

    setBoard(next);
    setTray(finalTray);
    setSel(nextSel === -1 ? 0 : nextSel);

    // Check if any remaining piece fits anywhere
    const anyFits = finalTray.some(
      (p) => p && Array.from({ length: SIZE }, (_, r) => r).some((r) => Array.from({ length: SIZE }, (_, c) => c).some((c) => canPlace(next, p, r, c)))
    );
    if (!anyFits) {
      sound.play('hit');
      onGameOver(ns, 'No space left on the 8×8 board!');
    }
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', minWidth: 330 }}>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${SIZE}, 34px)`, gap: 3 }}>
        {board.map((row, r) =>
          row.map((cell, c) => (
            <button
              key={`${r}-${c}`}
              onClick={() => placeAt(r, c)}
              style={{
                width: 34,
                height: 34,
                background: cell || '#1e293b',
                border: '1px solid #334155',
                borderRadius: 4,
                cursor: 'pointer',
              }}
            />
          ))
        )}
      </div>

      <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
        {tray.map((p, i) => (
          <button
            key={i}
            onClick={() => p && setSel(i)}
            disabled={!p}
            style={{
              minWidth: 74,
              minHeight: 58,
              background: sel === i && p ? '#1e3a8a' : '#1e293b',
              border: sel === i && p ? '2px solid #facc15' : '1.5px solid #475569',
              borderRadius: 6,
              display: 'grid',
              placeItems: 'center',
              padding: 6,
              cursor: p ? 'pointer' : 'default',
              opacity: p ? 1 : 0.25,
            }}
          >
            {p && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 12px)', gap: 2 }}>
                {[0, 1, 2].map((r) =>
                  [0, 1, 2].map((c) => {
                    const on = p.cells.some(([dr, dc]) => dr === r && dc === c);
                    return <span key={`${r}-${c}`} style={{ width: 12, height: 12, background: on ? p.color : 'transparent', borderRadius: 2 }} />;
                  })
                )}
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
