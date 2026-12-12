import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 440;
const H = 440;

function makeWave(wave) {
  const segs = Array.from({ length: 10 + wave * 2 }, (_, i) => ({
    x: 40 + i * 20,
    y: 28,
    vx: 2.2 + wave * 0.25,
    alive: true,
  }));
  const shrooms = Array.from({ length: 18 }, () => ({
    x: 30 + Math.floor(Math.random() * 18) * 20,
    y: 70 + Math.floor(Math.random() * 13) * 20,
    hp: 3,
  }));
  return { segs, shrooms };
}

export function CentipedeGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    px: W / 2,
    py: H - 32,
    bullets: [],
    shotCd: 0,
    ...makeWave(1),
    wave: 1,
    lives: 3,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 3, level: 1 });
  }, [setHudInfo]);

  const fire = () => {
    const st = stateRef.current;
    if (paused || st.ended || st.shotCd > 0) return;
    st.bullets.push({ x: st.px, y: st.py - 12 });
    st.shotCd = 9;
    sound.play('shoot');
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if (e.code === 'Space' && !paused) { e.preventDefault(); fire(); }
    };
    const up = (e) => { keysRef.current[e.key] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        if (st.shotCd > 0) st.shotCd -= dt;
        if (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft) st.px = Math.max(16, st.px - 4.4 * dt);
        if (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight) st.px = Math.min(W - 16, st.px + 4.4 * dt);
        if (keysRef.current.ArrowUp || keysRef.current.w) st.py = Math.max(H - 110, st.py - 3.2 * dt);
        if (keysRef.current.ArrowDown || keysRef.current.s) st.py = Math.min(H - 18, st.py + 3.2 * dt);

        st.bullets = st.bullets.filter((b) => {
          b.y -= 8.5 * dt;
          for (const m of st.shrooms) {
            if (m.hp > 0 && Math.hypot(b.x - m.x, b.y - m.y) < 12) {
              m.hp -= 1;
              st.score += 5;
              setScore(st.score);
              sound.play('click');
              return false;
            }
          }
          for (const s of st.segs) {
            if (s.alive && Math.hypot(b.x - s.x, b.y - s.y) < 12) {
              s.alive = false;
              st.shrooms.push({ x: s.x, y: s.y, hp: 3 });
              st.score += 50;
              setScore(st.score);
              st.fx.burst(s.x, s.y, '#4ade80', 12);
              sound.play('score');
              return false;
            }
          }
          return b.y > -10;
        });

        st.segs.forEach((s) => {
          if (!s.alive) return;
          s.x += s.vx * dt;
          const hitShroom = st.shrooms.some((m) => m.hp > 0 && Math.hypot(s.x - m.x, s.y - m.y) < 15);
          if (s.x < 14 || s.x > W - 14 || hitShroom) {
            s.vx *= -1;
            s.y += 20;
          }
          if (Math.hypot(s.x - st.px, s.y - st.py) < 16 || s.y > H - 10) {
            st.lives -= 1;
            setHudInfo({ lives: st.lives, level: st.wave });
            sound.play('hit');
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, 'The centipede swarm reached your blaster!');
              return;
            }
            const reset = makeWave(st.wave);
            st.segs = reset.segs;
          }
        });

        if (st.segs.every((s) => !s.alive)) {
          st.wave += 1;
          const next = makeWave(st.wave);
          st.segs = next.segs;
          st.shrooms = next.shrooms;
          setHudInfo({ lives: st.lives, level: st.wave });
          sound.play('levelUp');
        }
      }

      ctx.fillStyle = '#050814';
      ctx.fillRect(0, 0, W, H);

      st.shrooms.forEach((m) => {
        if (m.hp <= 0) return;
        ctx.fillStyle = m.hp === 3 ? '#f43f5e' : m.hp === 2 ? '#fb923c' : '#fde047';
        ctx.beginPath(); ctx.arc(m.x, m.y, 8, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(m.x - 3, m.y, 6, 6);
      });

      st.segs.forEach((s, i) => {
        if (!s.alive) return;
        ctx.fillStyle = i === 0 ? '#ef4444' : '#22c55e';
        ctx.beginPath(); ctx.arc(s.x, s.y, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(s.x - 3, s.y - 3, 2, 2);
        ctx.fillRect(s.x + 1, s.y - 3, 2, 2);
      });

      // Blaster
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(st.px, st.py - 12); ctx.lineTo(st.px + 11, st.py + 10); ctx.lineTo(st.px - 11, st.py + 10);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = '#fde047';
      st.bullets.forEach((b) => ctx.fillRect(b.x - 1.5, b.y, 3, 10));
      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  const setTouch = (k, v) => { keysRef.current[k] = v; };

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => setTouch('touchLeft', true)} onPointerUp={() => setTouch('touchLeft', false)} onPointerLeave={() => setTouch('touchLeft', false)}>LEFT</button>
          <button className="touch-btn wide" onPointerDown={fire}>FIRE</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>RIGHT</button>
        </div>
      </div>
    </div>
  );
}
