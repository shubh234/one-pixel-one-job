import React, { useState, useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { useKeyDown } from '../../utils/useKeyDown';

export function ReactionTestGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [phase, setPhase] = useState('wait'); // 'wait' | 'go' | 'result'
  const [round, setRound] = useState(1);
  const [ms, setMs] = useState(null);
  const goTimeRef = useRef(0);

  useKeyDown((e) => {
    if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) tap(); }
  });

  useEffect(() => {
    setHudInfo({ level: `RND ${round}/5` });
  }, [round, setHudInfo]);

  useEffect(() => {
    if (paused || phase !== 'wait') return;
    const delay = 1100 + Math.random() * 1800;
    const t = setTimeout(() => {
      goTimeRef.current = performance.now();
      setPhase('go');
      sound.play('collect');
    }, delay);
    return () => clearTimeout(t);
  }, [phase, round, paused]);

  const tap = () => {
    if (paused) return;
    if (phase === 'wait') {
      sound.play('hit');
      setMs('TOO SOON!');
      setPhase('result');
    } else if (phase === 'go') {
      const diff = Math.round(performance.now() - goTimeRef.current);
      const pts = Math.max(20, 400 - diff);
      const ns = score + pts;
      setScore(ns);
      setMs(`${diff} ms (+${pts})`);
      sound.play('score');
      setPhase('result');
      if (round >= 5) {
        setTimeout(() => onGameOver(ns, `5-round reaction test complete: ${ns} pts!`, 'LIGHTNING FAST!'), 650);
      }
    } else {
      setRound((r) => r + 1);
      setPhase('wait');
    }
  };

  const bg = phase === 'go' ? '#16a34a' : phase === 'wait' ? '#dc2626' : '#1e3a8a';

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(420px, 100%)', padding: 18 }}>
      <button
        onClick={tap}
        style={{
          width: '100%',
          height: 220,
          background: bg,
          border: '3px solid #facc15',
          borderRadius: 12,
          color: '#fff',
          fontFamily: 'var(--pixel-font)',
          fontSize: 18,
          cursor: 'pointer',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        {phase === 'wait' && 'WAIT FOR GREEN...'}
        {phase === 'go' && 'TAP NOW!!'}
        {phase === 'result' && `${ms} · TAP FOR NEXT`}
      </button>
    </div>
  );
}
