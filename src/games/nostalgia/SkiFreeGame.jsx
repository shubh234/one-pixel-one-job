import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 440;
const H = 460;

export function SkiFreeGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    px: W / 2,
    dir: 0, // -1 left, 0 straight, 1 right
    air: 0,
    obstacles: [],
    yeti: { active: false, x: W / 2, y: -40 },
    spawnT: 18,
    dist: 0,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: '0m' });
  }, [setHudInfo]);

  useEffect(() => {
    const down = (e) => { keysRef.current[e.key] = true; };
    const up = (e) => { keysRef.current[e.key] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      const speed = Math.min(6.4, 3.3 + st.dist / 600);
      if (!paused) {
        st.dir = 0;
        if (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft) { st.px -= 3.8 * dt; st.dir = -1; }
        if (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight) { st.px += 3.8 * dt; st.dir = 1; }
        st.px = Math.max(20, Math.min(W - 20, st.px));

        if (st.air > 0) st.air = Math.max(0, st.air - dt);
        st.dist += speed * 0.35 * dt;
        st.score = Math.floor(st.dist);
        setScore(st.score);
        setHudInfo({ level: `${st.score}m` });

        if (st.dist > 350 && !st.yeti.active) {
          st.yeti = { active: true, x: st.px, y: -24 };
          sound.play('powerUp');
        }
        if (st.yeti.active) {
          st.yeti.x += Math.sign(st.px - st.yeti.x) * 2.1 * dt;
          st.yeti.y += 0.45 * dt;
          if (Math.hypot(st.yeti.x - st.px, st.yeti.y - 120) < 20 && st.air <= 0) {
            st.ended = true;
            st.fx.burst(st.px, 120, '#ef4444', 20);
            sound.play('hit');
            onGameOver(st.score, `Caught by the Yeti at ${st.score}m!`);
            return;
          }
          if (st.yeti.y > H + 30) st.yeti.y = -40;
        }

        st.spawnT -= dt;
        if (st.spawnT <= 0) {
          st.spawnT = 16 + Math.random() * 14;
          const r = Math.random();
          st.obstacles.push({
            x: 24 + Math.random() * (W - 48),
            y: H + 20,
            type: r < 0.2 ? 'ramp' : r < 0.4 ? 'rock' : 'tree',
          });
        }

        st.obstacles = st.obstacles.filter((o) => {
          o.y -= speed * dt;
          if (Math.abs(o.x - st.px) < 16 && Math.abs(o.y - 120) < 16) {
            if (o.type === 'ramp') {
              st.air = 28;
              st.dist += 50;
              st.fx.burst(st.px, 120, '#facc15', 12);
              sound.play('jump');
              return false;
            } else if (st.air <= 0) {
              st.ended = true;
              st.fx.burst(st.px, 120, '#ef4444', 18);
              sound.play('hit');
              onGameOver(st.score, `Crashed into a ${o.type} at ${st.score}m!`);
            }
          }
          return o.y > -30;
        });
      }

      // Snowy Mountain
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, W, H);

      st.obstacles.forEach((o) => {
        if (o.type === 'tree') {
          ctx.fillStyle = '#15803d';
          ctx.beginPath(); ctx.moveTo(o.x, o.y - 18); ctx.lineTo(o.x + 12, o.y + 8); ctx.lineTo(o.x - 12, o.y + 8); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#78350f';
          ctx.fillRect(o.x - 2, o.y + 8, 4, 6);
        } else if (o.type === 'rock') {
          ctx.fillStyle = '#64748b';
          ctx.beginPath(); ctx.arc(o.x, o.y, 10, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(o.x - 16, o.y - 5, 32, 10);
        }
      });

      if (st.yeti.active) {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(st.yeti.x - 12, st.yeti.y - 16, 24, 30);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(st.yeti.x - 6, st.yeti.y - 10, 4, 4);
        ctx.fillRect(st.yeti.x + 2, st.yeti.y - 10, 4, 4);
      }

      // Skier
      const sy = 120 - Math.sin((st.air / 28) * Math.PI) * 18;
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(st.px - 6, sy - 8, 12, 14);
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(st.px - 8 + st.dir * 3, sy + 6, 4, 10);
      ctx.fillRect(st.px + 4 + st.dir * 3, sy + 6, 4, 10);

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  const setTouch = (k, v) => { keysRef.current[k] = v; };

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn wide" onPointerDown={() => setTouch('touchLeft', true)} onPointerUp={() => setTouch('touchLeft', false)} onPointerLeave={() => setTouch('touchLeft', false)}>SKI LEFT</button>
          <button className="touch-btn wide" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>SKI RIGHT</button>
        </div>
      </div>
    </div>
  );
}
