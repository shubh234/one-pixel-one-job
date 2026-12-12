import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 600;
const H = 260;
const GROUND = 210;

export function DinoNoInternetGame({ setScore, paused, onGameOver, bestScore }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    y: GROUND,
    vy: 0,
    ducking: false,
    obstacles: [],
    clouds: [{ x: 140, y: 55 }, { x: 360, y: 40 }, { x: 520, y: 70 }],
    dist: 0,
    timer: 0,
    leg: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  const jump = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    if (st.y >= GROUND - 1) {
      st.vy = -9.8;
      sound.play('jump');
    }
  };

  useEffect(() => {
    const down = (e) => {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') {
        e.preventDefault();
        jump();
      }
      if (e.key === 'ArrowDown' || e.key === 's') stateRef.current.ducking = true;
    };
    const up = (e) => {
      if (e.key === 'ArrowDown' || e.key === 's') stateRef.current.ducking = false;
    };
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

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        st.timer += dt;
        st.leg += dt * 0.25;
        const speed = Math.min(8.8, 3.8 + st.dist / 650);
        st.dist += speed * 0.22 * dt;
        const pts = Math.floor(st.dist);
        setScore(pts);

        st.y += st.vy * dt;
        st.vy += 0.48 * dt;
        if (st.y > GROUND) { st.y = GROUND; st.vy = 0; }

        st.clouds.forEach((c) => {
          c.x -= 0.7 * dt;
          if (c.x < -50) c.x = W + 30;
        });

        if (st.timer >= 68) {
          st.timer = 0;
          const ptero = pts > 120 && Math.random() < 0.32;
          st.obstacles.push({
            x: W + 20,
            y: ptero ? GROUND - 42 : GROUND - 30,
            w: ptero ? 28 : 16 + Math.floor(Math.random() * 14),
            h: ptero ? 18 : 30,
            ptero,
          });
        }

        const dinoH = st.ducking ? 20 : 38;
        const dinoW = st.ducking ? 34 : 24;
        st.obstacles = st.obstacles.filter((o) => {
          o.x -= speed * dt;
          if (
            62 + dinoW - 6 > o.x &&
            62 + 4 < o.x + o.w &&
            st.y - dinoH + 4 < o.y + o.h &&
            st.y - 2 > o.y
          ) {
            st.ended = true;
            st.fx.burst(74, st.y - 18, fg, 16);
            sound.play('hit');
            onGameOver(pts, 'No Internet! You bumped into a desert obstacle.');
            return false;
          }
          return o.x > -40;
        });
      }

      const night = Math.floor(st.dist / 300) % 2 === 1;
      const bg = night ? '#18181b' : '#f7f7f7';
      const fg = night ? '#e4e4e7' : '#535353';

      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Clouds
      ctx.fillStyle = night ? '#3f3f46' : '#d4d4d8';
      st.clouds.forEach((c) => ctx.fillRect(c.x, c.y, 38, 10));

      // Horizon line
      ctx.fillStyle = fg;
      ctx.fillRect(0, GROUND, W, 2);

      // HI score display
      ctx.font = 'bold 12px DM Mono, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`HI ${String(bestScore).padStart(5, '0')}  ${String(Math.floor(st.dist)).padStart(5, '0')}`, W - 16, 26);

      // Obstacles (Cacti / Pterodactyls)
      ctx.fillStyle = fg;
      st.obstacles.forEach((o) => {
        if (o.ptero) {
          ctx.fillRect(o.x, o.y + 6, o.w, 8);
          ctx.fillRect(o.x + 8, o.y, 10, 18);
        } else {
          ctx.fillRect(o.x + 4, o.y, o.w - 8, o.h);
          ctx.fillRect(o.x, o.y + 8, 5, 12);
          ctx.fillRect(o.x + o.w - 5, o.y + 10, 5, 10);
        }
      });

      // Pixel T-Rex Dino
      ctx.fillStyle = fg;
      if (st.ducking) {
        ctx.fillRect(62, st.y - 20, 34, 14);
        ctx.fillRect(88, st.y - 24, 12, 10);
      } else {
        // Head + body + legs
        ctx.fillRect(72, st.y - 38, 18, 14);
        ctx.fillStyle = bg;
        ctx.fillRect(76, st.y - 35, 3, 3);
        ctx.fillStyle = fg;
        ctx.fillRect(64, st.y - 26, 18, 18);
        const l1 = Math.floor(st.leg) % 2 === 0 ? 8 : 4;
        const l2 = Math.floor(st.leg) % 2 === 0 ? 4 : 8;
        ctx.fillRect(66, st.y - 8, 4, l1);
        ctx.fillRect(74, st.y - 8, 4, l2);
      }
      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, bestScore]);

  return (
    <div className="game-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onClick={jump} />
      <div className="touch-controls">
        <button className="touch-btn action" onClick={jump}>JUMP (SPACE / ↑)</button>
        <button
          className="touch-btn"
          onTouchStart={() => (stateRef.current.ducking = true)}
          onTouchEnd={() => (stateRef.current.ducking = false)}
          onMouseDown={() => (stateRef.current.ducking = true)}
          onMouseUp={() => (stateRef.current.ducking = false)}
        >
          DUCK (↓)
        </button>
      </div>
    </div>
  );
}
