import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { drawClouds, drawRollingHills, drawSkyBackdrop, ParticleFX } from '../../utils/canvasFX';

const W = 560;
const H = 340;
const GROUND = 278;

export function SpeedHedgehogGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    p: { x: 96, y: GROUND - 24, vy: 0, onGround: true, invuln: 0, spin: 0 },
    rings: 0,
    scroll: 0,
    items: [],
    spawnT: 25,
    level: 1,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 0, level: 1 });
  }, [setHudInfo]);

  const jump = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    if (st.p.onGround) {
      st.p.vy = -9.8;
      st.p.onGround = false;
      sound.play('jump');
    }
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if ((e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') && !paused) {
        e.preventDefault();
        jump();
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

      const boost = keysRef.current.ArrowRight || keysRef.current.d ? 1.35 : 1;
      const speed = Math.min(7.8, (4.3 + st.score / 500) * boost);

      if (!paused) {
        const p = st.p;
        if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
        p.spin += 0.38 * dt;
        st.scroll += speed * dt;

        p.vy += 0.45 * dt;
        p.y += p.vy * dt;
        if (p.y >= GROUND - 24) {
          p.y = GROUND - 24;
          p.vy = 0;
          p.onGround = true;
        }

        st.spawnT -= dt;
        if (st.spawnT <= 0) {
          st.spawnT = 26 + Math.random() * 24;
          const r = Math.random();
          if (r < 0.52) {
            for (let i = 0; i < 3; i++) {
              st.items.push({ x: W + 20 + i * 28, y: GROUND - (r < 0.25 ? 76 : 24), type: 'ring' });
            }
          } else if (r < 0.7) {
            st.items.push({ x: W + 20, y: GROUND - 18, type: 'spring' });
          } else {
            st.items.push({ x: W + 20, y: GROUND - 22, type: 'bot' });
          }
        }

        st.items = st.items.filter((it) => {
          it.x -= speed * dt;
          if (Math.hypot(p.x - it.x, p.y + 10 - it.y) < 24) {
            if (it.type === 'ring') {
              st.rings += 1;
              st.score += 25;
              setScore(st.score);
              setHudInfo({ lives: st.rings, level: Math.floor(st.score / 300) + 1 });
              st.fx.burst(it.x, it.y, '#facc15', 10);
              sound.play('collect');
              return false;
            }
            if (it.type === 'spring') {
              p.vy = -12.6;
              p.onGround = false;
              st.score += 40;
              setScore(st.score);
              st.fx.burst(it.x, it.y, '#ef4444', 12);
              sound.play('powerUp');
              return false;
            }
            if (it.type === 'bot') {
              if (!p.onGround && p.vy > 0) {
                p.vy = -8.5;
                st.score += 100;
                setScore(st.score);
                st.fx.burst(it.x, it.y, '#38bdf8', 16);
                sound.play('score');
                return false;
              }
              if (p.invuln <= 0) {
                if (st.rings > 0) {
                  st.rings = 0;
                  p.invuln = 80;
                  setHudInfo({ lives: 0, level: Math.floor(st.score / 300) + 1 });
                  st.fx.burst(p.x, p.y, '#facc15', 24);
                  sound.play('hit');
                } else {
                  st.ended = true;
                  sound.play('gameOver');
                  onGameOver(st.score, 'Hit a Motobug with 0 rings!');
                }
              }
            }
          }
          return it.x > -40;
        });

        st.score += 0.15 * dt;
        setScore(Math.floor(st.score));
      }

      // Green Hill Zone sky, clouds, hills & checkered earth
      drawSkyBackdrop(ctx, W, GROUND, '#0284c7', '#7dd3fc');
      drawClouds(ctx, W, st.scroll * 0.25);
      drawRollingHills(ctx, W, GROUND, st.scroll * 0.45, '#22c55e', '#15803d');

      for (let x = -((st.scroll) % 32); x < W; x += 32) {
        ctx.fillStyle = (Math.floor((x + st.scroll) / 32) % 2 === 0) ? '#92400e' : '#b45309';
        ctx.fillRect(x, GROUND, 32, H - GROUND);
      }
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(0, GROUND, W, 10);

      // Items
      st.items.forEach((it) => {
        if (it.type === 'ring') {
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(it.x, it.y, 9, 0, Math.PI * 2); ctx.stroke();
        } else if (it.type === 'spring') {
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(it.x - 14, it.y, 28, 10);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(it.x - 10, it.y + 10, 20, 8);
        } else {
          ctx.fillStyle = '#ef4444';
          ctx.beginPath(); ctx.arc(it.x, it.y, 13, Math.PI, 0); ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(it.x - 12, it.y, 24, 8);
        }
      });

      // Sonic-style Hedgehog
      if (Math.floor(st.p.invuln / 4) % 2 === 0) {
        const px = st.p.x;
        const py = st.p.y;
        if (!st.p.onGround) {
          // Spin dash ball!
          ctx.save();
          ctx.translate(px, py + 8);
          ctx.rotate(st.p.spin);
          ctx.fillStyle = '#2563eb';
          ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#60a5fa';
          ctx.fillRect(-10, -4, 20, 4);
          ctx.restore();
        } else {
          ctx.fillStyle = '#2563eb';
          ctx.beginPath(); ctx.arc(px, py + 4, 13, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fed7aa';
          ctx.fillRect(px + 2, py + 2, 10, 8);
          ctx.fillStyle = '#ef4444'; // red speed shoes
          ctx.fillRect(px - 8, py + 17, 10, 6);
          ctx.fillRect(px + 2, py + 17, 10, 6);
        }
      }

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={jump} />
      <div className="touch-pad">
        <button className="touch-btn wide" onPointerDown={jump}>SPIN JUMP (SPACE)</button>
      </div>
    </div>
  );
}
