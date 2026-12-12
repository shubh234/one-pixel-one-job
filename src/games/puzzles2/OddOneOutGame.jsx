import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';

function makeGrid(lvl) {
  const size = lvl < 3 ? 3 : lvl < 6 ? 4 : 5;
  const hue = Math.floor(Math.random() * 360);
  const delta = Math.max(8, 36 - lvl * 3);
  const odd = Math.floor(Math.random() * (size * size));
  return { size, hue, delta, odd };
}

export function OddOneOutGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [lvl, setLvl] = useState(1);
  const [grid, setGrid] = useState(() => makeGrid(1));
  const [timeLeft, setTimeLeft] = useState(35);

  useEffect(() => {
    setHudInfo({ level: lvl });
  }, [lvl, setHudInfo]);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          onGameOver(score, `Spotted ${lvl - 1} odd tiles!`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [paused, score, lvl, onGameOver]);

  const pick = (i) => {
    if (paused) return;
    if (i === grid.odd) {
      const ns = score + 50 + lvl * 10;
      setScore(ns);
      sound.play('score');
      const nl = lvl + 1;
      setLvl(nl);
      setGrid(makeGrid(nl));
    } else {
      sound.play('hit');
      setTimeLeft((t) => Math.max(1, t - 3));
    }
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(380px, 100%)', padding: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', fontFamily: 'var(--mono-font)', fontSize: 12 }}>
        <span style={{ color: '#facc15' }}>FIND THE ODD TILE</span>
        <span style={{ color: '#38bdf8' }}>TIME: {timeLeft}s</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${grid.size}, 52px)`, gap: 6 }}>
        {Array.from({ length: grid.size * grid.size }, (_, i) => (
          <button
            key={i}
            onClick={() => pick(i)}
            style={{
              width: 52,
              height: 52,
              borderRadius: 8,
              border: '2px solid #1e293b',
              background: i === grid.odd
                ? `hsl(${grid.hue}, 78%, ${50 + grid.delta * 0.45}%)`
                : `hsl(${grid.hue}, 78%, 50%)`,
              cursor: 'pointer',
            }}
          />
        ))}
      </div>
    </div>
  );
}
