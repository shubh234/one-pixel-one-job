import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 540;
const H = 320;

export function SpaceImpactGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    px: 64,
    py: H / 2,
    bullets: [],
    enemies: [],
    ebullets: [],
    boss: null,
    shotCd: 0,
    spawnT: 20,
    kills: 0,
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
    st.bullets.push({ x: st.px + 20, y: st.py });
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
        const spd = 4.2 * dt;
        if (keysRef.current.ArrowUp || keysRef.current.w || keysRef.current.touchUp) st.py = Math.max(20, st.py - spd);
        if (keysRef.current.ArrowDown || keysRef.current.s || keysRef.current.touchDown) st.py = Math.min(H - 20, st.py + spd);
        if (keysRef.current.ArrowLeft || keysRef.current.a) st.px = Math.max(20, st.px - spd);
        if (keysRef.current.ArrowRight || keysRef.current.d) st.px = Math.min(W * 0.6, st.px + spd);

        if (!st.boss) {
          st.spawnT -= dt;
          if (st.spawnT <= 0) {
            st.spawnT = Math.max(20, 45 - st.wave * 4);
            st.enemies.push({ x: W + 20, y: 34 + Math.random() * (H - 68), vx: -(2.4 + st.wave * 0.25), hp: 1 });
          }
        } else {
          st.boss.y += st.boss.vy * dt;
          if (st.boss.y < 54 || st.boss.y > H - 54) st.boss.vy *= -1;
          st.boss.fireT -= dt;
          if (st.boss.fireT <= 0) {
            st.boss.fireT = 42;
            st.ebullets.push({ x: st.boss.x - 24, y: st.boss.y, vx: -4.2 });
          }
        }

        st.bullets = st.bullets.filter((b) => {
          b.x += 9.5 * dt;
          if (st.boss && b.x >= st.boss.x - 26 && b.x <= st.boss.x + 26 && Math.abs(b.y - st.boss.y) < 34) {
            st.boss.hp -= 1;
            st.fx.burst(b.x, b.y, '#facc15', 8);
            sound.play('click');
            if (st.boss.hp <= 0) {
              st.score += 500;
              setScore(st.score);
              st.fx.burst(st.boss.x, st.boss.y, '#ef4444', 28);
              st.boss = null;
              st.wave += 1;
              st.kills = 0;
              setHudInfo({ lives: st.lives, level: st.wave });
              sound.play('levelUp');
            }
            return false;
          }
          for (const e of st.enemies) {
            if (e.hp > 0 && Math.abs(b.x - e.x) < 16 && Math.abs(b.y - e.y) < 16) {
              e.hp = 0;
              st.kills += 1;
              st.score += 50;
              setScore(st.score);
              st.fx.burst(e.x, e.y, '#4ade80', 12);
              sound.play('score');
              if (st.kills >= 10 && !st.boss) {
                st.boss = { x: W - 64, y: H / 2, vy: 1.8, hp: 10 + st.wave * 4, fireT: 40 };
              }
              return false;
            }
          }
          return b.x < W + 16;
        });

        st.enemies = st.enemies.filter((e) => {
          if (e.hp <= 0) return false;
          e.x += e.vx * dt;
          if (Math.abs(e.x - st.px) < 20 && Math.abs(e.y - st.py) < 18) {
            e.hp = 0;
            st.lives -= 1;
            setHudInfo({ lives: st.lives, level: st.wave });
            st.fx.burst(st.px, st.py, '#ef4444', 18);
            sound.play('hit');
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, 'Your starfighter was destroyed!');
            }
          }
          return e.x > -24;
        });

        st.ebullets = st.ebullets.filter((eb) => {
          eb.x += eb.vx * dt;
          if (Math.abs(eb.x - st.px) < 16 && Math.abs(eb.y - st.py) < 14) {
            st.lives -= 1;
            setHudInfo({ lives: st.lives, level: st.wave });
            sound.play('hit');
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, 'Hit by boss plasma!');
            }
            return false;
          }
          return eb.x > -10;
        });
      }

      ctx.fillStyle = '#050814';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (let i = 0; i < 36; i++) ctx.fillRect((i * 83) % W, (i * 53) % H, 2, 2);

      // Boss
      if (st.boss) {
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(st.boss.x - 26, st.boss.y - 30, 52, 60);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(st.boss.x - 16, st.boss.y - 10, 14, 20);
      }

      // Alien fighters
      st.enemies.forEach((e) => {
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(e.x - 12, e.y - 8, 24, 16);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(e.x - 8, e.y - 4, 6, 8);
      });

      // Player Starfighter
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(st.px + 18, st.py); ctx.lineTo(st.px - 14, st.py - 11); ctx.lineTo(st.px - 10, st.py + 11);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = '#fde047';
      st.bullets.forEach((b) => ctx.fillRect(b.x, b.y - 2, 10, 4));
      ctx.fillStyle = '#f43f5e';
      st.ebullets.forEach((eb) => ctx.fillRect(eb.x, eb.y - 2, 8, 4));
      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  const setTouch = (k, v) => { keysRef.current[k] = v; };

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => setTouch('touchUp', true)} onPointerUp={() => setTouch('touchUp', false)} onPointerLeave={() => setTouch('touchUp', false)}>UP</button>
          <button className="touch-btn wide" onPointerDown={fire}>LASER (SPACE)</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchDown', true)} onPointerUp={() => setTouch('touchDown', false)} onPointerLeave={() => setTouch('touchDown', false)}>DOWN</button>
        </div>
      </div>
    </div>
  );
}
