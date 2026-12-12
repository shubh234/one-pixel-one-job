import React, { useEffect, useRef, useState } from 'react';
import { sound } from '../../utils/sound';
import { PixelPal } from '../../components/PixelArt';

export function TamagotchiPetGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [hunger, setHunger] = useState(85);
  const [happy, setHappy] = useState(85);
  const [clean, setClean] = useState(85);
  const [age, setAge] = useState(0);
  const [mood, setMood] = useState('HAPPY!');
  const scoreRef = useRef(score);
  scoreRef.current = score;

  useEffect(() => {
    setHudInfo({ level: `AGE ${age}` });
  }, [age, setHudInfo]);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setHunger((h) => Math.max(0, h - 4));
      setHappy((h) => Math.max(0, h - 3));
      setClean((c) => Math.max(0, c - 2));
      setAge((a) => a + 1);
      setScore((s) => s + 10);
    }, 1500);
    return () => clearInterval(t);
  }, [paused, setScore]);

  useEffect(() => {
    if (hunger <= 0 || happy <= 0 || clean <= 0) {
      sound.play('hit');
      onGameOver(scoreRef.current, `Your cyber pet ran away at Age ${age}!`);
    } else if (hunger < 30 || happy < 30 || clean < 30) {
      setMood('NEEDS CARE!');
    } else {
      setMood('HAPPY!');
    }
  }, [hunger, happy, clean, age, onGameOver]);

  const care = (type) => {
    if (paused) return;
    if (type === 'feed') setHunger((v) => Math.min(100, v + 25));
    if (type === 'play') setHappy((v) => Math.min(100, v + 25));
    if (type === 'clean') setClean((v) => Math.min(100, v + 30));
    setScore(score + 20);
    sound.play('collect');
  };

  const Bar = ({ label, val, color }) => (
    <div style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontFamily: 'var(--mono-font)' }}>
        <span>{label}</span>
        <span>{val}%</span>
      </div>
      <div style={{ width: '100%', height: 10, background: '#1e293b', borderRadius: 5, overflow: 'hidden' }}>
        <div style={{ width: `${val}%`, height: '100%', background: val < 30 ? '#ef4444' : color }} />
      </div>
    </div>
  );

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(340px, 100%)', padding: 18 }}>
      <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 12, color: mood === 'HAPPY!' ? '#4ade80' : '#ef4444' }}>
        AGE: {age} · {mood}
      </div>
      <div
        id="tama-screen"
        style={{
          width: 170,
          height: 120,
          background: '#9bbc0f',
          border: '4px solid #334155',
          borderRadius: 10,
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <PixelPal pal="boing" size={58} />
      </div>
      <div style={{ width: '100%', display: 'grid', gap: 8 }}>
        <Bar label="HUNGER" val={hunger} color="#facc15" />
        <Bar label="HAPPY" val={happy} color="#38bdf8" />
        <Bar label="CLEAN" val={clean} color="#22c55e" />
      </div>
      <div style={{ display: 'flex', gap: 8, width: '100%' }}>
        <button className="pixel-btn sm-btn primary-btn" style={{ flex: 1 }} onClick={() => care('feed')}>FEED</button>
        <button className="pixel-btn sm-btn" style={{ flex: 1 }} onClick={() => care('play')}>PLAY</button>
        <button className="pixel-btn sm-btn" style={{ flex: 1 }} onClick={() => care('clean')}>CLEAN</button>
      </div>
    </div>
  );
}
