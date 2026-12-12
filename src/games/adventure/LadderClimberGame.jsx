import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { drawSprite, PALETTE, SPRITES } from '../../utils/pixelDraw';
import { ParticleFX } from '../../utils/canvasFX';

const W = 460;
const H = 400;

const FLOORS = [360, 280, 200, 120, 55];
const LADDERS = [
  { x: 370, top: 280, bot: 360 },
  { x: 90, top: 200, bot: 280 },
  { x: 360, top: 120, bot: 200 },
  { x: 220, top: 55, bot: 120 },
];

export function LadderClimberGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    player: { x: 60, y: 336, vy: 0, onFloor: true, climbing: false },
    barrels: [],
    lives: 3,
    score: 0,
    tick: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 3 });
  }, [setHudInfo]);

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if (e.code === 'Space' && !paused) {
        e.preventDefault();
        const p = stateRef.current.player;
        if (p.onFloor && !p.climbing) {
          p.vy = -8.5;
          p.onFloor = false;
          sound.play('jump');
        }
      }
    };
    const up = (e) => { keysRef.current[e.key] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf;

    const loop = () => {
      raf = requestAnimationFrame(loop);
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        st.tick += 1;
        const p = st.player;

        if (keysRef.current.ArrowLeft || keysRef.current.a) p.x -= 3.2;
        if (keysRef.current.ArrowRight || keysRef.current.d) p.x += 3.2;
        p.x = Math.max(20, Math.min(W - 36, p.x));

        const lad = LADDERS.find((l) => Math.abs(p.x + 10 - l.x) < 18 && p.y + 24 >= l.top && p.y + 24 <= l.bot + 8);
        if (lad && (keysRef.current.ArrowUp || keysRef.current.w || keysRef.current.ArrowDown || keysRef.current.s)) {
          p.climbing = true;
          p.vy = 0;
          if (keysRef.current.ArrowUp || keysRef.current.w) p.y -= 2.6;
          if (keysRef.current.ArrowDown || keysRef.current.s) p.y += 2.6;
          p.y = Math.max(lad.top - 24, Math.min(lad.bot - 24, p.y));
        } else {
          p.climbing = false;
          p.vy += 0.45;
          p.y += p.vy;
          p.onFloor = false;
          FLOORS.forEach((fy) => {
            if (p.y + 24 >= fy && p.y + 24 <= fy + 14 && p.vy >= 0) {
              p.y = fy - 24;
              p.vy = 0;
              p.onFloor = true;
            }
          });
        }

        if (st.tick % 95 === 0) {
          st.barrels.push({ x: 80, y: 108, floorIdx: 3, dir: 1 });
        }

        st.barrels = st.barrels.filter((b) => {
          b.x += b.dir * 2.6;
          if (b.x > W - 26 || b.x < 26) {
            b.dir = -b.dir;
            if (b.floorIdx > 0) {
              b.floorIdx -= 1;
              b.y = FLOORS[b.floorIdx] - 12;
            } else {
              return false;
            }
          }
          if (Math.hypot(b.x - (p.x + 10), b.y - (p.y + 12)) < 18) {
            st.lives -= 1;
            setHudInfo({ lives: st.lives });
            st.fx.burst(p.x + 10, p.y + 12, '#ef4444', 16);
            st.fx.triggerShake(7);
            sound.play('hit');
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, 'Hit by a rolling barrel!');
            } else {
              p.x = 60; p.y = 336; p.vy = 0;
            }
            return false;
          }
          return true;
        });

        if (p.y <= FLOORS[4] - 20 && Math.abs(p.x - 220) < 40) {
          st.score += 500;
          setScore(st.score);
          st.ended = true;
          onGameOver(st.score, 'Climbed to the top girder!', 'RESCUED!');
          return;
        }
      }

      ctx.fillStyle = '#18181b';
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = '#e11d48';
      FLOORS.forEach((fy) => ctx.fillRect(20, fy, W - 40, 10));

      ctx.fillStyle = '#facc15';
      LADDERS.forEach((l) => {
        ctx.fillRect(l.x - 8, l.top, 4, l.bot - l.top);
        ctx.fillRect(l.x + 4, l.top, 4, l.bot - l.top);
      });

      // Goal crown
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(212, FLOORS[4] - 24, 18, 22);

      // Barrels
      ctx.fillStyle = '#b45309';
      st.barrels.forEach((b) => {
        ctx.beginPath(); ctx.arc(b.x, b.y, 10, 0, Math.PI * 2); ctx.fill();
      });

      // Player
      drawSprite(ctx, SPRITES.hero, PALETTE, st.player.x + 10, st.player.y + 12, 3);
      st.fx.updateAndDraw(ctx, 1);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-controls">
        <button className="touch-btn" onTouchStart={() => (keysRef.current.ArrowLeft = true)} onTouchEnd={() => (keysRef.current.ArrowLeft = false)} onMouseDown={() => (keysRef.current.ArrowLeft = true)} onMouseUp={() => (keysRef.current.ArrowLeft = false)}>◀</button>
        <button className="touch-btn" onTouchStart={() => (keysRef.current.ArrowUp = true)} onTouchEnd={() => (keysRef.current.ArrowUp = false)} onMouseDown={() => (keysRef.current.ArrowUp = true)} onMouseUp={() => (keysRef.current.ArrowUp = false)}>▲</button>
        <button className="touch-btn action" onClick={() => { const p = stateRef.current.player; if (p.onFloor) { p.vy = -8.5; p.onFloor = false; sound.play('jump'); } }}>JUMP</button>
        <button className="touch-btn" onTouchStart={() => (keysRef.current.ArrowRight = true)} onTouchEnd={() => (keysRef.current.ArrowRight = false)} onMouseDown={() => (keysRef.current.ArrowRight = true)} onMouseUp={() => (keysRef.current.ArrowRight = false)}>▶</button>
      </div>
    </div>
  );
}
