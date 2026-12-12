import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';

const SYMBOLS = ['★', '♦', '♠', '♣', '▲', '●', '✿', '⚡'];

function makeDeck() {
  return [...SYMBOLS, ...SYMBOLS]
    .map((sym, i) => ({ id: i, sym, matched: false }))
    .sort(() => Math.random() - 0.5);
}

export function MemoryMatchGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [cards, setCards] = useState(() => makeDeck());
  const [flipped, setFlipped] = useState([]);
  const [moves, setMoves] = useState(0);

  useEffect(() => {
    setHudInfo({ level: `MOVES ${moves}` });
  }, [moves, setHudInfo]);

  const flip = (idx) => {
    if (paused || flipped.length >= 2 || flipped.includes(idx) || cards[idx].matched) return;
    const next = [...flipped, idx];
    setFlipped(next);
    sound.play('click');

    if (next.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = next;
      if (cards[a].sym === cards[b].sym) {
        const updated = cards.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c));
        setCards(updated);
        setFlipped([]);
        const ns = score + 80;
        setScore(ns);
        sound.play('score');
        if (updated.every((c) => c.matched)) {
          sound.play('levelUp');
          onGameOver(ns + Math.max(0, 300 - moves * 10), `Matched all 8 pairs in ${moves + 1} moves!`, 'MEMORY MASTER!');
        }
      } else {
        setTimeout(() => setFlipped([]), 550);
      }
    }
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(360px, 100%)', padding: 16 }}>
      <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 12, color: '#facc15' }}>
        MOVES: {moves} · PAIRS: {cards.filter((c) => c.matched).length / 2}/8
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 64px)', gap: 8 }}>
        {cards.map((c, idx) => {
          const open = c.matched || flipped.includes(idx);
          return (
            <button
              key={c.id}
              onClick={() => flip(idx)}
              style={{
                width: 64,
                height: 70,
                borderRadius: 8,
                border: c.matched ? '2px solid #22c55e' : '2px solid #38bdf8',
                background: open ? '#f8fafc' : '#1e3a8a',
                color: open ? '#0f172a' : '#93c5fd',
                fontSize: 26,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {open ? c.sym : '?'}
            </button>
          );
        })}
      </div>
    </div>
  );
}
