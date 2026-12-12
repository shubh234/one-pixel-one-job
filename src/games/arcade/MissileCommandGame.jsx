import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { ParticleFX } from '../../utils/canvasFX';

const W = 560;
const H = 380;

export function MissileCommandGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    cities: [90, 200, 360, 470].map((x) => ({ x, alive: true })),
    incoming: [],
    interceptors: [],
    explosions: [],
    score: 0,
    level: 1,
    tick: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 4, level: 1 });
  }, [setHudInfo]);

  const launch = (tx, ty) => {
    if (paused || stateRef.current.ended) return;
    const sx = W / 2;
    const sy = H - 24;
    const dist = Math.hypot(tx - sx, ty - sy) || 1;
    stateRef.current.interceptors.push({
      x: sx,
      y: sy,
      tx,
      ty,
      vx: ((tx - sx) / dist) * 8,
      vy: ((ty - sy) / dist) * 8,
    });
    sound.play('shoot');
  };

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
        const spawnEvery = Math.max(30, 85 - st.level * 8);
        if (st.tick % spawnEvery === 0) {
          const aliveCities = st.cities.filter((c) => c.alive);
          const target = aliveCities.length
            ? aliveCities[Math.floor(Math.random() * aliveCities.length)].x
            : W / 2;
          const sx = Math.random() * W;
          const dist = Math.hypot(target - sx, H - 20);
          const spd = 1.1 + st.level * 0.2;
          st.incoming.push({
            sx,
            sy: 0,
            x: sx,
            y: 0,
            vx: ((target - sx) / dist) * spd,
            vy: ((H - 20) / dist) * spd,
          });
        }

        // Update interceptors
        st.interceptors = st.interceptors.filter((m) => {
          m.x += m.vx;
          m.y += m.vy;
          if (Math.hypot(m.tx - m.x, m.ty - m.y) < 10) {
            st.explosions.push({ x: m.tx, y: m.ty, r: 4, max: 38, grow: true });
            sound.play('collect');
            return false;
          }
          return m.y > 0;
        });

        // Update explosions
        st.explosions = st.explosions.filter((ex) => {
          ex.r += ex.grow ? 2.2 : -1.5;
          if (ex.r >= ex.max) ex.grow = false;
          return ex.r > 0;
        });

        // Update incoming missiles
        st.incoming = st.incoming.filter((m) => {
          m.x += m.vx;
          m.y += m.vy;
          if (st.explosions.some((ex) => Math.hypot(ex.x - m.x, ex.y - m.y) < ex.r + 4)) {
            st.score += 25;
            setScore(st.score);
            st.fx.burst(m.x, m.y, '#fde047', 10);
            st.fx.popup(m.x, m.y, '+25', '#38bdf8');
            const lvl = Math.floor(st.score / 200) + 1;
            if (lvl !== st.level) {
              st.level = lvl;
              setHudInfo({ lives: st.cities.filter((c) => c.alive).length, level: st.level });
              sound.play('levelUp');
            }
            return false;
          }
          if (m.y >= H - 22) {
            st.explosions.push({ x: m.x, y: H - 22, r: 4, max: 24, grow: true });
            st.cities.forEach((c) => {
              if (c.alive && Math.abs(c.x - m.x) < 30) {
                c.alive = false;
                st.fx.triggerShake(8);
                st.fx.burst(c.x, H - 24, '#ef4444', 18);
                sound.play('hit');
              }
            });
            const rem = st.cities.filter((c) => c.alive).length;
            setHudInfo({ lives: rem, level: st.level });
            if (rem === 0) {
              st.ended = true;
              onGameOver(st.score, 'All cities were destroyed!');
            }
            return false;
          }
          return true;
        });
      }

      // Draw
      ctx.save();
      st.fx.applyShake(ctx);
      ctx.fillStyle = '#090910';
      ctx.fillRect(0, 0, W, H);

      // Ground & Battery
      ctx.fillStyle = '#78350f';
      ctx.fillRect(0, H - 18, W, 18);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(W / 2 - 14, H - 28, 28, 12);

      // Cities
      st.cities.forEach((c) => {
        if (!c.alive) return;
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(c.x - 16, H - 30, 10, 12);
        ctx.fillRect(c.x - 4, H - 38, 10, 20);
        ctx.fillRect(c.x + 8, H - 28, 10, 10);
      });

      // Incoming trails
      st.incoming.forEach((m) => {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(m.sx, m.sy);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.fillRect(m.x - 2, m.y - 2, 4, 4);
      });

      // Interceptors
      ctx.fillStyle = '#67e8f9';
      st.interceptors.forEach((m) => ctx.fillRect(m.x - 2, m.y - 2, 4, 4));

      // Explosions
      st.explosions.forEach((ex) => {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.72)';
        ctx.beginPath();
        ctx.arc(ex.x, ex.y, ex.r, 0, Math.PI * 2);
        ctx.fill();
      });
      st.fx.updateAndDraw(ctx, 1);
      ctx.restore();
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paused, onGameOver, setScore, setHudInfo]);

  const handleClick = (e) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const y = ((e.clientY - rect.top) / rect.height) * H;
    launch(x, Math.min(H - 40, y));
  };

  return (
    <div className="game-wrap">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="game-canvas"
        onClick={handleClick}
      />
      <div className="game-status-bar">Click or Tap anywhere in the sky to intercept warheads</div>
    </div>
  );
}
