import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';
import { useKeyDown } from '../../utils/useKeyDown';

const QUADS = [
  { id: 0, color: '#22c55e', label: 'GREEN' },
  { id: 1, color: '#ef4444', label: 'RED' },
  { id: 2, color: '#facc15', label: 'YELLOW' },
  { id: 3, color: '#38bdf8', label: 'BLUE' },
];

export function SimonSaysGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [seq, setSeq] = useState([Math.floor(Math.random() * 4)]);

  useKeyDown((e) => {
    const id = { q: 0, w: 1, a: 2, s: 3, 1: 0, 2: 1, 3: 2, 4: 3 }[e.key.toLowerCase()];
    if (id !== undefined) { e.preventDefault(); hit(id); }
  });
  const [step, setStep] = useState(0);
  const [lit, setLit] = useState(-1);
  const [showing, setShowing] = useState(true);

  useEffect(() => {
    setHudInfo({ level: seq.length });
  }, [seq.length, setHudInfo]);

  useEffect(() => {
    if (paused || !showing) return;
    let i = 0;
    const t = setInterval(() => {
      if (i < seq.length) {
        setLit(seq[i]);
        sound.play('click');
        setTimeout(() => setLit(-1), 280);
        i++;
      } else {
        clearInterval(t);
        setShowing(false);
      }
    }, 480);
    return () => clearInterval(t);
  }, [seq, showing, paused]);

  const hit = (id) => {
    if (paused || showing) return;
    setLit(id);
    setTimeout(() => setLit(-1), 160);
    if (id === seq[step]) {
      sound.play('collect');
      if (step + 1 === seq.length) {
        setScore(score + seq.length * 35);
        sound.play('score');
        setStep(0);
        setSeq([...seq, Math.floor(Math.random() * 4)]);
        setShowing(true);
      } else {
        setStep(step + 1);
      }
    } else {
      sound.play('hit');
      onGameOver(score, `Simon Says ended at Round ${seq.length}!`);
    }
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(360px, 100%)', padding: 18 }}>
      <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 12, color: showing ? '#facc15' : '#4ade80' }}>
        {showing ? 'SIMON SAYS: WATCH' : `REPEAT (${step}/${seq.length})`}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, width: 220 }}>
        {QUADS.map((q) => (
          <button
            key={q.id}
            onClick={() => hit(q.id)}
            style={{
              height: 100,
              background: q.color,
              opacity: lit === q.id ? 1 : 0.45,
              border: lit === q.id ? '3px solid #fff' : '2px solid #0f172a',
              borderRadius: 14,
              cursor: showing ? 'default' : 'pointer',
            }}
          />
        ))}
      </div>
    </div>
  );
}
