import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';

const PEGS = [
  { id: 'R', hex: '#ef4444' },
  { id: 'G', hex: '#22c55e' },
  { id: 'B', hex: '#38bdf8' },
  { id: 'Y', hex: '#facc15' },
  { id: 'P', hex: '#a855f7' },
];

function makeSecret() {
  return Array.from({ length: 4 }, () => PEGS[Math.floor(Math.random() * PEGS.length)].id);
}

export function MastermindCodeGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [secret, setSecret] = useState(() => makeSecret());
  const [guess, setGuess] = useState(['R', 'G', 'B', 'Y']);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    setHudInfo({ lives: 8 - history.length, livesLabel: 'TRIES', level: 1 });
  }, [history.length, setHudInfo]);

  const cyclePeg = (i) => {
    if (paused) return;
    const idx = PEGS.findIndex((p) => p.id === guess[i]);
    const next = [...guess];
    next[i] = PEGS[(idx + 1) % PEGS.length].id;
    setGuess(next);
    sound.play('click');
  };

  const checkGuess = () => {
    if (paused) return;
    let exact = 0;
    let partial = 0;
    const sUsed = Array(4).fill(false);
    const gUsed = Array(4).fill(false);

    for (let i = 0; i < 4; i++) {
      if (guess[i] === secret[i]) { exact++; sUsed[i] = true; gUsed[i] = true; }
    }
    for (let i = 0; i < 4; i++) {
      if (gUsed[i]) continue;
      for (let j = 0; j < 4; j++) {
        if (!sUsed[j] && guess[i] === secret[j]) { partial++; sUsed[j] = true; break; }
      }
    }

    const nextHist = [{ guess: [...guess], exact, partial }, ...history];
    setHistory(nextHist);

    if (exact === 4) {
      const ns = score + (9 - nextHist.length) * 50;
      setScore(ns);
      sound.play('levelUp');
      setSecret(makeSecret());
      setHistory([]);
    } else {
      sound.play('click');
      if (nextHist.length >= 8) {
        sound.play('hit');
        onGameOver(score, `Code was ${secret.join('-')}!`);
      }
    }
  };

  const hexOf = (id) => PEGS.find((p) => p.id === id)?.hex || '#fff';

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(380px, 100%)', padding: 16 }}>
      <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 11, color: '#facc15' }}>
        TAP PEGS TO CYCLE · {8 - history.length} TRIES LEFT
      </div>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        {guess.map((g, i) => (
          <button
            key={i}
            onClick={() => cyclePeg(i)}
            style={{ width: 42, height: 42, borderRadius: '50%', background: hexOf(g), border: '3px solid #fff', cursor: 'pointer' }}
          />
        ))}
        <button className="pixel-btn primary-btn sm-btn" onClick={checkGuess}>CHECK</button>
      </div>
      <div style={{ display: 'grid', gap: 6, width: '100%', maxHeight: 190, overflowY: 'auto' }}>
        {history.map((h, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#1e293b', padding: '6px 10px', borderRadius: 6 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              {h.guess.map((g, j) => (
                <span key={j} style={{ width: 18, height: 18, borderRadius: '50%', background: hexOf(g), display: 'inline-block' }} />
              ))}
            </div>
            <span style={{ fontFamily: 'var(--mono-font)', fontSize: 11, color: '#4ade80' }}>
              ★{h.exact} · ○{h.partial}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
