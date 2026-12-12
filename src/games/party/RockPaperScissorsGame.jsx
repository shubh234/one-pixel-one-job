import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';
import { useKeyDown } from '../../utils/useKeyDown';

const CHOICES = [
  { id: 'ROCK', label: 'ROCK', beats: 'SCISSORS', color: '#94a3b8' },
  { id: 'PAPER', label: 'PAPER', beats: 'ROCK', color: '#38bdf8' },
  { id: 'SCISSORS', label: 'SCISSORS', beats: 'PAPER', color: '#f43f5e' },
];

export function RockPaperScissorsGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [round, setRound] = useState(1);
  const [lives, setLives] = useState(3);

  useKeyDown((e) => {
    // 1 / 2 / 3 (or R / S) — P is reserved for Pause
    const i = { 1: 0, 2: 1, 3: 2, r: 0, s: 2 }[e.key.toLowerCase()];
    if (i !== undefined) { e.preventDefault(); throwMove(CHOICES[i]); }
  });
  const [result, setResult] = useState('CHOOSE YOUR MOVE!');
  const [lastPair, setLastPair] = useState({ p: '?', c: '?' });

  useEffect(() => {
    setHudInfo({ lives, level: `RND ${round}` });
  }, [lives, round, setHudInfo]);

  const throwMove = (choice) => {
    if (paused) return;
    const cpu = CHOICES[Math.floor(Math.random() * 3)];
    setLastPair({ p: choice.label, c: cpu.label });
    setRound((r) => r + 1);

    if (choice.id === cpu.id) {
      setResult('DRAW! THROW AGAIN');
      sound.play('click');
    } else if (choice.beats === cpu.id) {
      const ns = score + 50;
      setScore(ns);
      setResult(`YOU WIN! +50 (${choice.label} beats ${cpu.label})`);
      sound.play('score');
    } else {
      const nl = lives - 1;
      setLives(nl);
      setResult(`CPU WINS! (${cpu.label} beats ${choice.label})`);
      sound.play('hit');
      if (nl <= 0) {
        onGameOver(score, `Best-of-3 lives complete! Final score: ${score}`);
      }
    }
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(420px, 100%)', padding: 18 }}>
      <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 13, color: '#facc15', textAlign: 'center' }}>
        {result}
      </div>
      <div style={{ display: 'flex', gap: 24, alignItems: 'center', fontFamily: 'var(--pixel-font)', fontSize: 16 }}>
        <span style={{ color: '#38bdf8' }}>YOU: {lastPair.p}</span>
        <span style={{ color: '#94a3b8' }}>VS</span>
        <span style={{ color: '#ef4444' }}>CPU: {lastPair.c}</span>
      </div>
      <div style={{ display: 'flex', gap: 10, width: '100%' }}>
        {CHOICES.map((c) => (
          <button
            key={c.id}
            onClick={() => throwMove(c)}
            className="pixel-btn"
            style={{ flex: 1, padding: '14px 6px', background: c.color, color: '#0f172a', fontWeight: 800 }}
          >
            {c.label}
          </button>
        ))}
      </div>
    </div>
  );
}
