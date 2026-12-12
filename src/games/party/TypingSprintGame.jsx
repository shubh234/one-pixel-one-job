import React, { useState, useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';

const PROMPTS = [
  'INSERT COIN TO CONTINUE',
  'HIGH SCORE CHAMPION',
  'PIXEL PERFECT TIMING',
  'RETRO ARCADE LEGENDS',
  'PRESS START BUTTON',
  'COMBO MULTIPLIER READY',
];

export function TypingSprintGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [timeLeft, setTimeLeft] = useState(40);
  const inputRef = useRef(null);

  const target = PROMPTS[idx];

  useEffect(() => {
    setHudInfo({ level: idx + 1 });
  }, [idx, setHudInfo]);

  useEffect(() => {
    if (!paused) inputRef.current?.focus();
  }, [paused]);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          onGameOver(score, `Typed ${idx} arcade phrases in 40s!`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [paused, score, idx, onGameOver]);

  const onChange = (e) => {
    if (paused) return;
    const v = e.target.value.toUpperCase();
    setTyped(v);
    if (v === target) {
      const ns = score + 100;
      setScore(ns);
      sound.play('score');
      setIdx((i) => (i + 1) % PROMPTS.length);
      setTyped('');
    }
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(480px, 100%)', padding: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', fontFamily: 'var(--mono-font)', fontSize: 12 }}>
        <span style={{ color: '#facc15' }}>PHRASE {idx + 1}</span>
        <span style={{ color: timeLeft <= 10 ? '#ef4444' : '#38bdf8' }}>TIME: {timeLeft}s</span>
      </div>

      <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 17, letterSpacing: 1, margin: '14px 0', textAlign: 'center' }}>
        {target.split('').map((ch, i) => (
          <span key={i} style={{ color: i < typed.length ? (typed[i] === ch ? '#4ade80' : '#ef4444') : '#94a3b8' }}>
            {ch}
          </span>
        ))}
      </div>

      <input
        ref={inputRef}
        value={typed}
        onChange={onChange}
        placeholder="TYPE HERE..."
        style={{
          width: '100%',
          padding: '12px 14px',
          fontFamily: 'var(--mono-font)',
          fontSize: 16,
          fontWeight: 700,
          background: '#1e293b',
          color: '#facc15',
          border: '2px solid #38bdf8',
          borderRadius: 6,
          textAlign: 'center',
        }}
      />
    </div>
  );
}
