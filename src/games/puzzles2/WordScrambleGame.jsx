import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';

const WORDS = ['ARCADE', 'JOYSTICK', 'PIXEL', 'TETRIS', 'PACMAN', 'PINBALL', 'GALAGA', 'CRICKET', 'SOLITAIRE', 'BOWLING'];

function scramble(word) {
  const arr = word.split('');
  do {
    arr.sort(() => Math.random() - 0.5);
  } while (arr.join('') === word);
  return arr;
}

export function WordScrambleGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [idx, setIdx] = useState(0);
  const [letters, setLetters] = useState(() => scramble(WORDS[0]));
  const [picked, setPicked] = useState([]);
  const [timeLeft, setTimeLeft] = useState(60);

  const target = WORDS[idx];

  useEffect(() => {
    setHudInfo({ level: idx + 1 });
  }, [idx, setHudInfo]);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          onGameOver(score, `Solved ${idx} scrambled words!`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [paused, score, idx, onGameOver]);

  const pickTile = (i) => {
    if (paused || picked.includes(i)) return;
    const next = [...picked, i];
    setPicked(next);
    sound.play('click');

    if (next.length === target.length) {
      const attempt = next.map((k) => letters[k]).join('');
      if (attempt === target) {
        const ns = score + 100;
        setScore(ns);
        sound.play('score');
        const nextIdx = (idx + 1) % WORDS.length;
        setIdx(nextIdx);
        setLetters(scramble(WORDS[nextIdx]));
        setPicked([]);
      } else {
        sound.play('hit');
        setTimeout(() => setPicked([]), 280);
      }
    }
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(440px, 100%)', padding: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', fontFamily: 'var(--mono-font)', fontSize: 12 }}>
        <span style={{ color: '#facc15' }}>WORD {idx + 1}</span>
        <span style={{ color: '#38bdf8' }}>TIME: {timeLeft}s</span>
      </div>

      <div style={{ display: 'flex', gap: 6, margin: '14px 0', minHeight: 42 }}>
        {target.split('').map((_, i) => (
          <div
            key={i}
            style={{
              width: 34,
              height: 40,
              borderBottom: '3px solid #38bdf8',
              display: 'grid',
              placeItems: 'center',
              fontFamily: 'var(--pixel-font)',
              fontSize: 18,
              color: '#4ade80',
            }}
          >
            {picked[i] !== undefined ? letters[picked[i]] : ''}
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
        {letters.map((ch, i) => (
          <button
            key={i}
            onClick={() => pickTile(i)}
            disabled={picked.includes(i)}
            className="pixel-btn sm-btn"
            style={{
              width: 38,
              height: 40,
              background: picked.includes(i) ? '#1e293b' : '#facc15',
              color: '#0f172a',
              opacity: picked.includes(i) ? 0.35 : 1,
            }}
          >
            {ch}
          </button>
        ))}
      </div>

      <button className="pixel-btn sm-btn" onClick={() => setPicked([])} style={{ marginTop: 10 }}>
        CLEAR
      </button>
    </div>
  );
}
