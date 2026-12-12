import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';

const WORDS = [
  { word: 'ARCADE', hint: 'Where retro coins go' },
  { word: 'PIXEL', hint: 'Tiny building block of retro art' },
  { word: 'TETRIS', hint: 'Classic falling block puzzle' },
  { word: 'PACMAN', hint: 'Yellow dot-chomping legend' },
  { word: 'JOYSTICK', hint: 'Arcade cabinet controller' },
  { word: 'SOLITAIRE', hint: 'Classic 52-card patience game' },
  { word: 'CRICKET', hint: 'Bat, ball, and 3 stumps' },
  { word: 'FOOTBALL', hint: 'Goals, passes, and red cards' },
];
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export function HangmanArcadeGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * WORDS.length));
  const [guessed, setGuessed] = useState([]);
  const [wrong, setWrong] = useState(0);

  const item = WORDS[idx];

  useEffect(() => {
    setHudInfo({ lives: 6 - wrong, level: 1 });
  }, [wrong, setHudInfo]);

  const pick = (ch) => {
    if (paused || guessed.includes(ch)) return;
    const nextGuessed = [...guessed, ch];
    setGuessed(nextGuessed);

    if (item.word.includes(ch)) {
      sound.play('collect');
      const solved = item.word.split('').every((l) => nextGuessed.includes(l));
      if (solved) {
        const ns = score + 150 + (6 - wrong) * 20;
        setScore(ns);
        sound.play('levelUp');
        setTimeout(() => {
          setIdx((i) => (i + 1) % WORDS.length);
          setGuessed([]);
          setWrong(0);
        }, 550);
      }
    } else {
      const nw = wrong + 1;
      setWrong(nw);
      sound.play('hit');
      if (nw >= 6) {
        onGameOver(score, `The word was ${item.word}!`);
      }
    }
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(480px, 100%)', padding: 16 }}>
      <svg width="160" height="125" viewBox="0 0 160 125">
        <line x1="20" y1="115" x2="110" y2="115" stroke="#94a3b8" strokeWidth="4" />
        <line x1="45" y1="115" x2="45" y2="12" stroke="#94a3b8" strokeWidth="4" />
        <line x1="45" y1="12" x2="110" y2="12" stroke="#94a3b8" strokeWidth="4" />
        <line x1="110" y1="12" x2="110" y2="28" stroke="#facc15" strokeWidth="3" />
        {wrong >= 1 && <circle cx="110" cy="40" r="12" stroke="#38bdf8" strokeWidth="3" fill="none" />}
        {wrong >= 2 && <line x1="110" y1="52" x2="110" y2="82" stroke="#38bdf8" strokeWidth="3" />}
        {wrong >= 3 && <line x1="110" y1="60" x2="92" y2="74" stroke="#38bdf8" strokeWidth="3" />}
        {wrong >= 4 && <line x1="110" y1="60" x2="128" y2="74" stroke="#38bdf8" strokeWidth="3" />}
        {wrong >= 5 && <line x1="110" y1="82" x2="94" y2="104" stroke="#38bdf8" strokeWidth="3" />}
        {wrong >= 6 && <line x1="110" y1="82" x2="126" y2="104" stroke="#ef4444" strokeWidth="3" />}
      </svg>

      <div style={{ fontFamily: 'var(--mono-font)', fontSize: 12, color: '#facc15' }}>
        HINT: {item.hint}
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', margin: '8px 0' }}>
        {item.word.split('').map((l, i) => (
          <span
            key={i}
            style={{
              width: 28,
              height: 36,
              borderBottom: '3px solid #38bdf8',
              display: 'grid',
              placeItems: 'center',
              fontFamily: 'var(--pixel-font)',
              fontSize: 18,
              color: guessed.includes(l) ? '#4ade80' : '#475569',
            }}
          >
            {guessed.includes(l) ? l : ''}
          </span>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 5, width: '100%' }}>
        {LETTERS.map((ch) => {
          const used = guessed.includes(ch);
          const good = used && item.word.includes(ch);
          return (
            <button
              key={ch}
              onClick={() => pick(ch)}
              disabled={used}
              style={{
                padding: '7px 0',
                background: !used ? '#1e293b' : good ? '#15803d' : '#7f1d1d',
                border: '1.5px solid #475569',
                color: '#fff',
                fontFamily: 'var(--mono-font)',
                fontWeight: 700,
                fontSize: 12,
                borderRadius: 4,
                cursor: used ? 'default' : 'pointer',
                opacity: used ? 0.65 : 1,
              }}
            >
              {ch}
            </button>
          );
        })}
      </div>
    </div>
  );
}
