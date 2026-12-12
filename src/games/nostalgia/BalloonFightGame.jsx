import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 540;
const H = 360;

function spawnEnemies(wave) {
  return Array.from({ length: 2 + wave }, (_, i) => ({
    x: 110 + i * 95,
    y: 70 + (i % 2) * 55,
    vx: (i % 2 === 0 ? 1.2 : -1.2) * (1 + wave * 0.1),
    vy: 0,
    alive: true,
    color: ['#a855f7', '#ec4899', '#22c55e', '#f97316'][i % 4],
  }));
}

export function BalloonFightGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    p: { x: 120, y: 240, vx: 0, vy: 0, balloons: 2, dir: 1 },
    enemies: spawnEnemies(1),
    wave: 1,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 2, level: 1 });
  }, [setHudInfo]);

  const flap = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    st.p.vy = -4.8;
    sound.play('jump');
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if ((e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') && !paused) {
        e.preventDefault();
        flap();
      }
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

      const p = st.p;
      if (!paused) {
        if (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft) { p.vx = Math.max(-3.5, p.vx - 0.25 * dt); p.dir = -1; }
        if (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight) { p.vx = Math.min(3.5, p.vx + 0.25 * dt); p.dir = 1; }
        p.vx *= Math.pow(0.96, dt);
        p.vy = Math.min(5.5, p.vy + 0.16 * dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (p.x < 0) p.x = W;
        if (p.x > W) p.x = 0;
        if (p.y < 32) { p.y = 32; p.vy = 1; }

        // Island platforms
        if (p.y + 12 >= 274 && p.y <= 286 && p.vy > 0 && ((p.x > 60 && p.x < 180) || (p.x > 360 && p.x < 480))) {
          p.y = 262;
          p.vy = 0;
        }

        if (p.y > H - 24) {
          st.ended = true;
          sound.play('hit');
          onGameOver(st.score, 'Fell into the ocean!');
          return;
        }

        st.enemies.forEach((e) => {
          if (!e.alive) return;
          e.x += e.vx * dt;
          e.y += Math.sin(e.x * 0.03) * 0.8 * dt;
          if (e.x < 20 || e.x > W - 20) e.vx *= -1;

          // Balloon pop check!
          if (Math.hypot(p.x - e.x, p.y - (e.y - 16)) < 22 && p.y < e.y) {
            e.alive = false;
            p.vy = -4.2;
            st.score += 100;
            setScore(st.score);
            st.fx.burst(e.x, e.y - 16, e.color, 16);
            sound.play('score');
          } else if (Math.hypot(p.x - e.x, (p.y - 16) - e.y) < 20) {
            p.balloons -= 1;
            e.vx *= -1;
            p.vy = 2;
            setHudInfo({ lives: p.balloons, level: st.wave });
            st.fx.burst(p.x, p.y - 16, '#ef4444', 12);
            sound.play('hit');
            if (p.balloons <= 0) {
              st.ended = true;
              onGameOver(st.score, 'Both balloons popped!');
            }
          }
        });

        if (st.enemies.every((e) => !e.alive)) {
          st.wave += 1;
          st.enemies = spawnEnemies(st.wave);
          setHudInfo({ lives: p.balloons, level: st.wave });
          sound.play('levelUp');
        }
      }

      // Night sky + ocean + twin islands
      ctx.fillStyle = '#090d24';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(0, H - 26, W, 26);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(60, 274, 120, 14);
      ctx.fillRect(360, 274, 120, 14);

      const drawRider = (x, y, balloons, shirt, balloonColor) => {
        for (let i = 0; i < balloons; i++) {
          const bx = x + (balloons === 2 ? (i === 0 ? -7 : 7) : 0);
          ctx.strokeStyle = '#e2e8f0';
          ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(bx, y - 16); ctx.stroke();
          ctx.fillStyle = balloonColor;
          ctx.beginPath(); ctx.arc(bx, y - 22, 8, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = shirt;
        ctx.fillRect(x - 6, y - 6, 12, 12);
        ctx.fillStyle = '#fed7aa';
        ctx.fillRect(x - 4, y - 12, 8, 6);
      };

      st.enemies.forEach((e) => { if (e.alive) drawRider(e.x, e.y, 1, '#334155', e.color); });
      drawRider(p.x, p.y, p.balloons, '#38bdf8', '#ef4444');
      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  const setTouch = (k, v) => { keysRef.current[k] = v; };

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={flap} />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => setTouch('touchLeft', true)} onPointerUp={() => setTouch('touchLeft', false)} onPointerLeave={() => setTouch('touchLeft', false)}>LEFT</button>
          <button className="touch-btn wide" onPointerDown={flap}>FLAP</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>RIGHT</button>
        </div>
      </div>
    </div>
  );
}
