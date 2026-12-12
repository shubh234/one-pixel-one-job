import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { drawSprite, PALETTE, SPRITES } from '../../utils/pixelDraw';
import { ParticleFX } from '../../utils/canvasFX';

const W = 480;
const H = 420;

export function GalagaGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    px: W / 2,
    bullets: [],
    eBullets: [],
    enemies: [],
    stars: Array.from({ length: 35 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: 1 + Math.random() * 2 })),
    lives: 3,
    level: 1,
    score: 0,
    lastShot: 0,
    spawnTimer: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 3, level: 1 });
  }, [setHudInfo]);

  const fire = () => {
    const st = stateRef.current;
    const now = performance.now();
    if (now - st.lastShot < 180) return;
    st.lastShot = now;
    st.bullets.push({ x: st.px - 7, y: H - 44 }, { x: st.px + 7, y: H - 44 });
    sound.play('shoot');
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if (e.code === 'Space' && !paused) {
        e.preventDefault();
        fire();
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
        if (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.A) st.px -= 6;
        if (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.D) st.px += 6;
        st.px = Math.max(20, Math.min(W - 20, st.px));

        st.stars.forEach((s) => {
          s.y += s.s;
          if (s.y > H) { s.y = 0; s.x = Math.random() * W; }
        });

        st.spawnTimer += 1;
        const rate = Math.max(25, 65 - st.level * 5);
        if (st.spawnTimer % rate === 0) {
          st.enemies.push({
            x: 30 + Math.random() * (W - 60),
            y: -20,
            vx: (Math.random() - 0.5) * 3,
            vy: 2 + Math.random() * 1.4 + st.level * 0.2,
            phase: Math.random() * Math.PI * 2,
          });
        }

        st.enemies = st.enemies.filter((e) => {
          e.phase += 0.08;
          e.x += Math.sin(e.phase) * 2.2 + e.vx * 0.4;
          e.y += e.vy;
          if (Math.random() < 0.012) {
            st.eBullets.push({ x: e.x, y: e.y + 12 });
          }
          if (Math.abs(e.x - st.px) < 20 && Math.abs(e.y - (H - 32)) < 20) {
            st.lives -= 1;
            setHudInfo({ lives: st.lives, level: st.level });
            sound.play('hit');
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, 'Your starfighter was overwhelmed!');
            }
            return false;
          }
          return e.y < H + 24;
        });

        st.bullets = st.bullets
          .map((b) => ({ ...b, y: b.y - 9 }))
          .filter((b) => {
            if (b.y < 0) return false;
            const idx = st.enemies.findIndex((e) => Math.hypot(e.x - b.x, e.y - b.y) < 18);
            if (idx !== -1) {
              const e = st.enemies[idx];
              st.enemies.splice(idx, 1);
              st.score += 25;
              setScore(st.score);
              st.fx.burst(e.x, e.y, '#ec4899', 12);
              st.fx.popup(e.x, e.y, '+25', '#fde047');
              sound.play('collect');
              const lvl = Math.floor(st.score / 250) + 1;
              if (lvl !== st.level) {
                st.level = lvl;
                setHudInfo({ lives: st.lives, level: st.level });
                sound.play('levelUp');
              }
              return false;
            }
            return true;
          });

        st.eBullets = st.eBullets
          .map((b) => ({ ...b, y: b.y + 5 }))
          .filter((b) => {
            if (b.y > H) return false;
            if (Math.hypot(b.x - st.px, b.y - (H - 32)) < 16) {
              st.lives -= 1;
              setHudInfo({ lives: st.lives, level: st.level });
              st.fx.burst(st.px, H - 32, '#ef4444', 18);
              st.fx.triggerShake(7);
              sound.play('hit');
              if (st.lives <= 0) {
                st.ended = true;
                onGameOver(st.score, 'Hit by alien plasma!');
              }
              return false;
            }
            return true;
          });
      }

      ctx.fillStyle = '#070812';
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = '#64748b';
      st.stars.forEach((s) => ctx.fillRect(s.x, s.y, 2, 2));

      // Enemies
      st.enemies.forEach((e) => {
        drawSprite(ctx, SPRITES.alien, { ...PALETTE, G: '#ec4899' }, e.x, e.y, 3);
      });

      // Player
      drawSprite(ctx, SPRITES.ship, PALETTE, st.px, H - 30, 4);

      ctx.fillStyle = '#fde047';
      st.bullets.forEach((b) => ctx.fillRect(b.x - 1.5, b.y, 3, 10));
      ctx.fillStyle = '#fb7185';
      st.eBullets.forEach((b) => ctx.fillRect(b.x - 2, b.y, 4, 8));
      st.fx.updateAndDraw(ctx, 1);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-controls">
        <button className="touch-btn" onClick={() => { stateRef.current.px = Math.max(20, stateRef.current.px - 28); }}>◀</button>
        <button className="touch-btn action" onClick={fire}>TWIN LASER</button>
        <button className="touch-btn" onClick={() => { stateRef.current.px = Math.min(W - 20, stateRef.current.px + 28); }}>▶</button>
      </div>
    </div>
  );
}
