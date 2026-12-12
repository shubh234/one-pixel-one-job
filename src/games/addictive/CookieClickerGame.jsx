import React, { useState, useEffect } from 'react';
import { sound } from '../../utils/sound';

export function CookieClickerGame({ score, setScore, paused, setHudInfo }) {
  const [cookies, setCookies] = useState(0);
  const [perClick, setPerClick] = useState(1);
  const [cps, setCps] = useState(0);
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    setHudInfo({ level: `${cps}/s` });
  }, [cps, setHudInfo]);

  useEffect(() => {
    if (paused || cps === 0) return;
    const t = setInterval(() => {
      setCookies((c) => c + cps);
      setScore((s) => s + cps);
    }, 1000);
    return () => clearInterval(t);
  }, [paused, cps, setScore]);

  const clickCookie = () => {
    if (paused) return;
    setCookies((c) => c + perClick);
    setScore(score + perClick);
    setPulse(true);
    setTimeout(() => setPulse(false), 90);
    sound.play('collect');
  };

  const buy = (cost, addClick, addCps) => {
    if (paused || cookies < cost) return;
    setCookies((c) => c - cost);
    setPerClick((p) => p + addClick);
    setCps((c) => c + addCps);
    sound.play('powerUp');
  };

  return (
    <div className="board-panel" style={{ background: '#0f172a', color: '#fff', width: 'min(400px, 100%)', padding: 18 }}>
      <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 18, color: '#facc15' }}>
        {cookies.toLocaleString()} COOKIES
      </div>
      <div style={{ fontFamily: 'var(--mono-font)', fontSize: 12, color: '#38bdf8' }}>
        +{perClick}/click · +{cps}/sec
      </div>

      <button
        onClick={clickCookie}
        style={{
          width: 128,
          height: 128,
          borderRadius: '50%',
          background: '#d97706',
          border: '4px solid #78350f',
          boxShadow: '0 6px 0 #451a03',
          transform: pulse ? 'scale(0.92)' : 'scale(1)',
          transition: 'transform 0.08s',
          position: 'relative',
          cursor: 'pointer',
          margin: '8px 0',
        }}
        aria-label="Bake Cookie"
      >
        <span style={{ position: 'absolute', top: 28, left: 32, width: 12, height: 12, borderRadius: '50%', background: '#451a03' }} />
        <span style={{ position: 'absolute', top: 44, right: 28, width: 14, height: 14, borderRadius: '50%', background: '#451a03' }} />
        <span style={{ position: 'absolute', bottom: 32, left: 46, width: 12, height: 12, borderRadius: '50%', background: '#451a03' }} />
        <span style={{ position: 'absolute', bottom: 48, right: 44, width: 10, height: 10, borderRadius: '50%', background: '#451a03' }} />
      </button>

      <div style={{ display: 'grid', gap: 6, width: '100%' }}>
        <button className="pixel-btn sm-btn primary-btn" disabled={cookies < 20} onClick={() => buy(20, 1, 0)}>
          GLOVES (+1/CLICK) · 20
        </button>
        <button className="pixel-btn sm-btn" disabled={cookies < 50} onClick={() => buy(50, 0, 2)}>
          AUTO OVEN (+2/SEC) · 50
        </button>
        <button className="pixel-btn sm-btn" disabled={cookies < 150} onClick={() => buy(150, 0, 8)}>
          COOKIE FACTORY (+8/SEC) · 150
        </button>
      </div>
    </div>
  );
}
