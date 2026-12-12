import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';

export function GuessTheNumberGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [target, setTarget] = useState(() => 1 + Math.floor(Math.random() * 100));
  const [guess, setGuess] = useState('');
  const [triesLeft, setTriesLeft] = useState(7);
  const [low, setLow] = useState(1);
  const [high, setHigh] = useState(100);
  const [hint, setHint] = useState('PICK A NUMBER FROM 1 TO 100');

  useEffect(() => {
    setHudInfo({ lives: triesLeft, livesLabel: 'TRIES', level: 1 });
  }, [triesLeft, setHudInfo]);

  const submit = (e) => {
    e.preventDefault();
    if (paused) return;
    const n = parseInt(guess, 10);
    if (Number.isNaN(n) || n < 1 || n > 100) return;
    setGuess('');

    if (n === target) {
      const ns = score + triesLeft * 40 + 100;
      setScore(ns);
      sound.play('levelUp');
      setTarget(1 + Math.floor(Math.random() * 100));
      setTriesLeft(7);
      setLow(1);
      setHigh(100);
      setHint('CRACKED IT! NEW CODE READY (1–100)');
      return;
    }

    const nl = triesLeft - 1;
    setTriesLeft(nl);
    sound.play('hit');
    if (nl <= 0) {
      onGameOver(score, `Out of tries! Secret number was ${target}.`);
      return;
    }
    if (n < target) {
      setLow(Math.max(low, n + 1));
      setHint(`${n} IS TOO LOW! TRY HIGHER`);
    } else {
      setHigh(Math.min(high, n - 1));
      setHint(`${n} IS TOO HIGH! TRY LOWER`);
    }
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(420px, 100%)', padding: 18 }}>
      <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 13, color: '#facc15', textAlign: 'center' }}>
        {hint}
      </div>
      <div style={{ width: '100%', background: '#1e293b', height: 18, borderRadius: 9, overflow: 'hidden', position: 'relative' }}>
        <div style={{ position: 'absolute', left: `${low - 1}%`, width: `${Math.max(2, high - low + 1)}%`, height: '100%', background: '#38bdf8' }} />
      </div>
      <div style={{ fontFamily: 'var(--mono-font)', fontSize: 12, color: '#94a3b8' }}>
        RANGE: {low} – {high} · TRIES LEFT: {triesLeft}
      </div>
      <form onSubmit={submit} style={{ display: 'flex', gap: 8, width: '100%' }}>
        <input
          type="number"
          min={1}
          max={100}
          value={guess}
          onChange={(e) => setGuess(e.target.value)}
          placeholder="1-100"
          style={{ flex: 1, padding: '10px', fontSize: 16, fontWeight: 700, textAlign: 'center', background: '#1e293b', color: '#fff', border: '2px solid #38bdf8', borderRadius: 6 }}
        />
        <button type="submit" className="pixel-btn primary-btn">GUESS</button>
      </form>
    </div>
  );
}
