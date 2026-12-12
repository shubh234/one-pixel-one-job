import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';

const PAD_COLORS = ['#ef4444', '#22c55e', '#38bdf8', '#facc15', '#a855f7', '#fb923c', '#ec4899', '#14b8a6', '#e2e8f0'];

export function MemorySequenceGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [seq, setSeq] = useState([Math.floor(Math.random() * 9)]);
  const [step, setStep] = useState(0);
  const [showing, setShowing] = useState(true);
  const [activePad, setActivePad] = useState(-1);

  useEffect(() => {
    setHudInfo({ level: seq.length });
  }, [seq.length, setHudInfo]);

  useEffect(() => {
    if (paused || !showing) return;
    let i = 0;
    const t = setInterval(() => {
      if (i < seq.length) {
        setActivePad(seq[i]);
        sound.play('click');
        setTimeout(() => setActivePad(-1), 260);
        i++;
      } else {
        clearInterval(t);
        setShowing(false);
      }
    }, 460);
    return () => clearInterval(t);
  }, [seq, showing, paused]);

  const press = (idx) => {
    if (paused || showing) return;
    setActivePad(idx);
    setTimeout(() => setActivePad(-1), 160);
    if (idx === seq[step]) {
      sound.play('collect');
      if (step + 1 === seq.length) {
        const ns = score + seq.length * 30;
        setScore(ns);
        sound.play('score');
        setStep(0);
        setSeq([...seq, Math.floor(Math.random() * 9)]);
        setShowing(true);
      } else {
        setStep(step + 1);
      }
    } else {
      sound.play('hit');
      onGameOver(score, `Reached sequence length ${seq.length}!`);
    }
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(360px, 100%)', padding: 16 }}>
      <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 12, color: showing ? '#facc15' : '#4ade80' }}>
        {showing ? `WATCH SEQUENCE (${seq.length})` : `YOUR TURN (${step}/${seq.length})`}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 74px)', gap: 8 }}>
        {PAD_COLORS.map((c, idx) => (
          <button
            key={idx}
            onClick={() => press(idx)}
            style={{
              width: 74,
              height: 74,
              background: c,
              opacity: activePad === idx ? 1 : 0.42,
              transform: activePad === idx ? 'scale(1.06)' : 'scale(1)',
              border: activePad === idx ? '3px solid #fff' : '2px solid #1e293b',
              borderRadius: 10,
              cursor: showing ? 'default' : 'pointer',
              transition: 'all 0.1s',
            }}
          />
        ))}
      </div>
    </div>
  );
}
