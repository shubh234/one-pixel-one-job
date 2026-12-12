import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';

function makeNumbers(lvl) {
  const count = Math.min(9, 4 + lvl);
  const nums = new Set();
  while (nums.size < count) nums.add(1 + Math.floor(Math.random() * 99));
  return Array.from(nums);
}

export function QuickSortGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [lvl, setLvl] = useState(1);
  const [nums, setNums] = useState(() => makeNumbers(1));
  const [picked, setPicked] = useState([]);
  const [timeLeft, setTimeLeft] = useState(40);

  const sorted = [...nums].sort((a, b) => a - b);

  useEffect(() => {
    setHudInfo({ level: lvl });
  }, [lvl, setHudInfo]);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          onGameOver(score, `Sorted up to Level ${lvl}!`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [paused, score, lvl, onGameOver]);

  const pick = (n) => {
    if (paused || picked.includes(n)) return;
    const expected = sorted[picked.length];
    if (n === expected) {
      const next = [...picked, n];
      setPicked(next);
      sound.play('collect');
      if (next.length === nums.length) {
        const ns = score + 100 + lvl * 20;
        setScore(ns);
        sound.play('levelUp');
        const nl = lvl + 1;
        setLvl(nl);
        setNums(makeNumbers(nl));
        setPicked([]);
      }
    } else {
      sound.play('hit');
      setPicked([]);
    }
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(400px, 100%)', padding: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', fontFamily: 'var(--mono-font)', fontSize: 12 }}>
        <span style={{ color: '#facc15' }}>TAP LOWEST → HIGHEST</span>
        <span style={{ color: '#38bdf8' }}>TIME: {timeLeft}s</span>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', margin: '12px 0' }}>
        {nums.map((n) => {
          const done = picked.includes(n);
          return (
            <button
              key={n}
              onClick={() => pick(n)}
              disabled={done}
              className="pixel-btn sm-btn"
              style={{
                width: 60,
                height: 54,
                fontSize: 18,
                background: done ? '#15803d' : '#38bdf8',
                color: '#0f172a',
                opacity: done ? 0.4 : 1,
              }}
            >
              {n}
            </button>
          );
        })}
      </div>
    </div>
  );
}
