import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { drawSkyBackdrop, ParticleFX } from '../../utils/canvasFX';
import { drawSprite, SPRITES, PALETTE } from '../../utils/pixelDraw';

const W = 560;
const H = 340;
const GROUND = 282;

export function MetalCommandoGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    p: { x: 90, y: GROUND - 30, vy: 0, onGround: true, invuln: 0 },
    bullets: [],
    enemies: [],
    crates: [],
    spawnT: 25,
    shotCd: 0,
    lives: 3,
    wave: 1,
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
    st.bullets.push({ x: st.p.x + 20, y: st.p.y + 12, vx: 8.5, vy: 0 });
    st.shotCd = 9;
    sound.play('shoot');
  };

  const jump = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    if (st.p.onGround) {
      st.p.vy = -9.4;
      st.p.onGround = false;
      sound.play('jump');
    }
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if (e.code === 'Space' && !paused) { e.preventDefault(); fire(); }
      if ((e.key === 'ArrowUp' || e.key === 'w') && !paused) { e.preventDefault(); jump(); }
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
        if (st.p.invuln > 0) st.p.invuln -= dt;

        const p = st.p;
        if (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft) p.x = Math.max(20, p.x - 3.6 * dt);
        if (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight) p.x = Math.min(W - 60, p.x + 3.6 * dt);
        p.vy += 0.46 * dt;
        p.y += p.vy * dt;
        if (p.y >= GROUND - 30) { p.y = GROUND - 30; p.vy = 0; p.onGround = true; }

        st.spawnT -= dt;
        if (st.spawnT <= 0) {
          st.spawnT = Math.max(24, 58 - st.wave * 5);
          const tank = Math.random() < 0.25;
          st.enemies.push({
            x: W + 24,
            y: GROUND - (tank ? 34 : 28),
            w: tank ? 40 : 22,
            h: tank ? 34 : 28,
            hp: tank ? 3 : 1,
            vx: tank ? -1.4 : -2.2 - st.wave * 0.15,
            tank,
          });
        }

        st.bullets = st.bullets.filter((b) => {
          b.x += b.vx * dt;
          for (const e of st.enemies) {
            if (e.hp > 0 && b.x >= e.x && b.x <= e.x + e.w && b.y >= e.y && b.y <= e.y + e.h) {
              e.hp -= 1;
              st.fx.burst(b.x, b.y, '#facc15', 8);
              if (e.hp <= 0) {
                st.score += e.tank ? 200 : 75;
                setScore(st.score);
                st.wave = Math.floor(st.score / 500) + 1;
                setHudInfo({ lives: st.lives, level: st.wave });
                st.fx.burst(e.x + e.w / 2, e.y + e.h / 2, '#ef4444', 18);
                sound.play('score');
              } else {
                sound.play('click');
              }
              return false;
            }
          }
          return b.x < W + 20;
        });

        st.enemies = st.enemies.filter((e) => {
          if (e.hp <= 0) return false;
          e.x += e.vx * dt;
          if (p.invuln <= 0 && p.x + 18 > e.x && p.x < e.x + e.w && p.y + 28 > e.y) {
            st.lives -= 1;
            p.invuln = 75;
            setHudInfo({ lives: st.lives, level: st.wave });
            st.fx.burst(p.x + 10, p.y + 14, '#ef4444', 16);
            sound.play('hit');
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, 'Overrun by enemy armor!');
            }
          }
          return e.x > -50;
        });
      }

      drawSkyBackdrop(ctx, W, GROUND, '#7c2d12', '#f97316');
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, GROUND, W, 6);

      // Enemies & Tanks
      st.enemies.forEach((e) => {
        if (e.tank) {
          ctx.fillStyle = '#3f6212';
          ctx.fillRect(e.x, e.y + 10, e.w, e.h - 14);
          ctx.fillRect(e.x + 8, e.y, 24, 12);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(e.x - 10, e.y + 4, 18, 5);
          ctx.fillRect(e.x + 2, e.y + e.h - 6, e.w - 4, 6);
          ctx.fillStyle = '#64748b';
          for (let wx = e.x + 5; wx < e.x + e.w - 5; wx += 9) ctx.fillRect(wx, e.y + e.h - 5, 5, 4);
        } else {
          drawSprite(ctx, SPRITES.ninja, { ...PALETTE, K: '#14532d', R: '#84cc16' }, e.x + 11, e.y + 14, 2.3, true);
        }
      });

      // Commando Hero
      if (Math.floor(st.p.invuln / 4) % 2 === 0) {
        drawSprite(ctx, SPRITES.hero, PALETTE, st.p.x + 10, st.p.y + 15, 2.5);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(st.p.x + 14, st.p.y + 13, 16, 5);
      }

      ctx.fillStyle = '#fde047';
      st.bullets.forEach((b) => ctx.fillRect(b.x, b.y, 10, 4));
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
          <button className="touch-btn" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>RIGHT</button>
          <button className="touch-btn" onPointerDown={jump}>JUMP</button>
          <button className="touch-btn wide" onPointerDown={fire}>FIRE</button>
        </div>
      </div>
    </div>
  );
}
