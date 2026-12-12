import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';

function makeProblem(lvl) {
  const ops = lvl > 2 ? ['+', '-', '×'] : ['+', '-'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  const max = 8 + lvl * 5;
  let a = 2 + Math.floor(Math.random() * max);
  let b = 2 + Math.floor(Math.random() * max);
  if (op === '-' && b > a) [a, b] = [b, a];
  const ans = op === '+' ? a + b : op === '-' ? a - b : a * b;
  const choices = new Set([ans]);
  while (choices.size < 4) {
    choices.add(ans + (Math.floor(Math.random() * 11) - 5 || 2));
  }
  return {
    q: `${a} ${op} ${b} = ?`,
    ans,
    opts: Array.from(choices).sort(() => Math.random() - 0.5),
  };
}

export function MathSprintGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [timeLeft, setTimeLeft] = useState(45);
  const [streak, setStreak] = useState(0);
  const [prob, setProb] = useState(() => makeProblem(1));

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          onGameOver(score, `Time up! Best streak: ${streak}`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [paused, score, streak, onGameOver]);

  const answer = (val) => {
    if (paused) return;
    if (val === prob.ans) {
      const ns = streak + 1;
      const pts = 25 + Math.min(50, ns * 5);
      const nextScore = score + pts;
      setStreak(ns);
      setScore(nextScore);
      setHudInfo({ level: Math.floor(ns / 5) + 1 });
      sound.play('score');
      setProb(makeProblem(Math.floor(ns / 5) + 1));
    } else {
      setStreak(0);
      sound.play('hit');
      setProb(makeProblem(1));
    }
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(420px, 100%)', padding: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', fontFamily: 'var(--mono-font)', fontSize: 12 }}>
        <span style={{ color: '#facc15' }}>STREAK: {streak}x</span>
        <span style={{ color: timeLeft <= 10 ? '#ef4444' : '#38bdf8' }}>TIME: {timeLeft}s</span>
      </div>
      <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 28, color: '#4ade80', margin: '18px 0' }}>
        {prob.q}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, width: '100%' }}>
        {prob.opts.map((o) => (
          <button
            key={o}
            className="pixel-btn primary-btn"
            style={{ fontSize: 18, padding: '14px 8px' }}
            onClick={() => answer(o)}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
