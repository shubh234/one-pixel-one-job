import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';
import { useKeyDown } from '../../utils/useKeyDown';
import { useCountdown } from '../../utils/useCountdown';

const PAL = [
  { name: 'RED', hex: '#ef4444' },
  { name: 'BLUE', hex: '#38bdf8' },
  { name: 'GREEN', hex: '#22c55e' },
  { name: 'YELLOW', hex: '#facc15' },
];

function makeRound() {
  const word = PAL[Math.floor(Math.random() * PAL.length)];
  const ink = PAL[Math.floor(Math.random() * PAL.length)];
  const match = Math.random() < 0.5 ? word : ink;
  return { word: word.name, ink: match.hex, isMatch: word.name === match.name };
}

export function ColorMatchGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [round, setRound] = useState(() => makeRound());
  const [streak, setStreak] = useState(0);

  useKeyDown((e) => {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'y' || k === '1') { e.preventDefault(); answer(true); }
    else if (k === 'arrowright' || k === 'n' || k === '2') { e.preventDefault(); answer(false); }
  });
  const [timeLeft, setTimeLeft] = useCountdown(35, paused, () => onGameOver(score, `Color Match complete! Best streak: ${streak}`));

  useEffect(() => {
    setHudInfo({ level: Math.floor(streak / 4) + 1 });
  }, [streak, setHudInfo]);


  const answer = (yes) => {
    if (paused) return;
    if (yes === round.isMatch) {
      const ns = streak + 1;
      setStreak(ns);
      setScore(score + 25 + ns * 5);
      sound.play('score');
    } else {
      setStreak(0);
      sound.play('hit');
    }
    setRound(makeRound());
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(400px, 100%)', padding: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', fontFamily: 'var(--mono-font)', fontSize: 12 }}>
        <span style={{ color: '#facc15' }}>DOES WORD = INK COLOR?</span>
        <span style={{ color: '#38bdf8' }}>{timeLeft}s</span>
      </div>
      <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 36, color: round.ink, margin: '20px 0' }}>
        {round.word}
      </div>
      <div style={{ display: 'flex', gap: 12, width: '100%' }}>
        <button className="pixel-btn primary-btn" style={{ flex: 1, padding: 14 }} onClick={() => answer(true)}>MATCH</button>
        <button className="pixel-btn danger-btn" style={{ flex: 1, padding: 14 }} onClick={() => answer(false)}>NO MATCH</button>
      </div>
    </div>
  );
}
