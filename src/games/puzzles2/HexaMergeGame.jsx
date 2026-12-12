import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';

const COLORS = { 2: '#38bdf8', 4: '#22c55e', 8: '#facc15', 16: '#f97316', 32: '#ef4444', 64: '#a855f7', 128: '#ec4899' };

function makeBoard() {
  return Array.from({ length: 16 }, () => (Math.random() < 0.7 ? 2 : 4));
}

export function HexaMergeGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [cells, setCells] = useState(() => makeBoard());
  const [sel, setSel] = useState(null);

  useEffect(() => {
    setHudInfo({ level: Math.max(...cells) });
  }, [cells, setHudInfo]);

  const tap = (i) => {
    if (paused) return;
    if (sel === null) {
      setSel(i);
      sound.play('click');
      return;
    }
    if (sel === i) { setSel(null); return; }

    if (cells[sel] === cells[i]) {
      const next = [...cells];
      const merged = next[i] * 2;
      next[i] = merged;
      next[sel] = Math.random() < 0.75 ? 2 : 4;
      setCells(next);
      setSel(null);
      const ns = score + merged * 5;
      setScore(ns);
      sound.play('score');
      if (merged >= 256) {
        sound.play('levelUp');
        onGameOver(ns + 500, 'Merged up to 256!', 'HEXA CHAMPION!');
      }
    } else {
      setSel(i);
      sound.play('click');
    }
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(360px, 100%)', padding: 16 }}>
      <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 12, color: '#facc15' }}>
        TAP TWO MATCHING TILES TO MERGE
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 62px)', gap: 8 }}>
        {cells.map((v, i) => (
          <button
            key={i}
            onClick={() => tap(i)}
            style={{
              width: 62,
              height: 62,
              background: COLORS[v] || '#f8fafc',
              color: '#0f172a',
              border: sel === i ? '3px solid #fff' : '2px solid #1e293b',
              borderRadius: 12,
              fontFamily: 'var(--pixel-font)',
              fontSize: 18,
              cursor: 'pointer',
            }}
          >
            {v}
          </button>
        ))}
      </div>
    </div>
  );
}
