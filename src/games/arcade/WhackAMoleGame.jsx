import React, { useEffect, useRef, useState } from 'react';
import { sound } from '../../utils/sound';
import { PixelIcon } from '../../components/PixelArt';

export function WhackAMoleGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [holes, setHoles] = useState(Array(9).fill(null)); // null | 'mole' | 'gold' | 'bomb'
  const [timeLeft, setTimeLeft] = useState(40);
  const [combo, setCombo] = useState(0);
  const scoreRef = useRef(score);
  scoreRef.current = score;

  useEffect(() => {
    setHudInfo({ timer: timeLeft });
  }, [timeLeft, setHudInfo]);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          onGameOver(scoreRef.current, 'Time is up! Quick hands.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [paused, onGameOver]);

  useEffect(() => {
    if (paused) return;
    const spawn = setInterval(() => {
      const next = Array(9).fill(null);
      const count = Math.random() < 0.4 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const idx = Math.floor(Math.random() * 9);
        const r = Math.random();
        next[idx] = r < 0.16 ? 'bomb' : r < 0.34 ? 'gold' : 'mole';
      }
      setHoles(next);
    }, 780);
    return () => clearInterval(spawn);
  }, [paused]);

  const whack = (idx) => {
    if (paused) return;
    const kind = holes[idx];
    if (!kind) {
      setCombo(0);
      return;
    }
    setHoles((prev) => prev.map((v, i) => (i === idx ? null : v)));
    if (kind === 'bomb') {
      setCombo(0);
      setScore((s) => Math.max(0, s - 25));
      sound.play('hit');
    } else {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      const pts = (kind === 'gold' ? 30 : 10) + Math.min(20, nextCombo * 2);
      setScore((s) => s + pts);
      sound.play(kind === 'gold' ? 'score' : 'collect');
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      const num = Number(e.key);
      if (num >= 1 && num <= 9) whack(num - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="board-panel" style={{ background: '#fef3c7' }}>
      <div style={{ fontFamily: 'var(--mono-font)', fontSize: 12 }}>
        Combo: <strong>x{combo}</strong> · Avoid Red Bomb Moles!
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(84px, 108px))',
          gap: 12,
        }}
      >
        {holes.map((kind, i) => (
          <button
            key={i}
            onClick={() => whack(i)}
            style={{
              height: 92,
              border: '3px solid #451a03',
              background: '#78350f',
              boxShadow: 'inset 0 8px 0 #451a03',
              position: 'relative',
              display: 'grid',
              placeItems: 'center',
              color: '#fff',
              fontFamily: 'var(--pixel-font)',
            }}
          >
            {kind && (
              <div
                style={{
                  width: 58,
                  height: 58,
                  border: '2px solid #24221d',
                  borderRadius: 8,
                  background:
                    kind === 'gold' ? '#fef08a' : kind === 'bomb' ? '#fee2e2' : '#fde68a',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <PixelIcon art={kind === 'bomb' ? 'bomber' : kind === 'gold' ? 'coin-dozer' : 'whack-a-mole'} size={42} />
              </div>
            )}
            <span
              style={{
                position: 'absolute',
                bottom: 4,
                right: 6,
                fontSize: 9,
                opacity: 0.6,
              }}
            >
              {i + 1}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
