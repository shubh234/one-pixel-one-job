import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 560;
const H = 400;

function spawnAsteroids(count, level) {
  const list = [];
  for (let i = 0; i < count; i++) {
    let x, y;
    do {
      x = Math.random() * W;
      y = Math.random() * H;
    } while (Math.hypot(x - W / 2, y - H / 2) < 95);
    const ang = Math.random() * Math.PI * 2;
    const spd = 0.65 + Math.random() * 0.75 + level * 0.12;
    list.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: 28 });
  }
  return list;
}

export function AsteroidsGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    ship: { x: W / 2, y: H / 2, vx: 0, vy: 0, angle: -Math.PI / 2, invuln: 90 },
    bullets: [],
    rocks: spawnAsteroids(5, 1),
    lives: 3,
    level: 1,
    score: 0,
    lastShot: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 3, level: 1 });
  }, [setHudInfo]);

  const shoot = () => {
    const st = stateRef.current;
    const now = performance.now();
    if (now - st.lastShot < 200) return;
    st.lastShot = now;
    st.bullets.push({
      x: st.ship.x + Math.cos(st.ship.angle) * 14,
      y: st.ship.y + Math.sin(st.ship.angle) * 14,
      vx: Math.cos(st.ship.angle) * 7.5,
      vy: Math.sin(st.ship.angle) * 7.5,
      life: 52,
    });
    sound.play('shoot');
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if (e.code === 'Space' && !paused) {
        e.preventDefault();
        shoot();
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
    const wrap = (obj) => {
      if (obj.x < 0) obj.x += W;
      if (obj.x > W) obj.x -= W;
      if (obj.y < 0) obj.y += H;
      if (obj.y > H) obj.y -= H;
    };

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        const sh = st.ship;
        if (sh.invuln > 0) sh.invuln = Math.max(0, sh.invuln - dt);
        if (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.A) sh.angle -= 0.065 * dt;
        if (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.D) sh.angle += 0.065 * dt;
        if (keysRef.current.ArrowUp || keysRef.current.w || keysRef.current.W) {
          sh.vx += Math.cos(sh.angle) * 0.14 * dt;
          sh.vy += Math.sin(sh.angle) * 0.14 * dt;
        }
        sh.vx *= 0.99;
        sh.vy *= 0.99;
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        wrap(sh);

        const nextRocks = [];
        st.rocks.forEach((r) => {
          r.x += r.vx * dt;
          r.y += r.vy * dt;
          wrap(r);
        });

        st.bullets = st.bullets
          .map((b) => ({ ...b, x: b.x + b.vx, y: b.y + b.vy, life: b.life - 1 }))
          .filter((b) => {
            wrap(b);
            if (b.life <= 0) return false;
            const hitIdx = st.rocks.findIndex((r) => Math.hypot(r.x - b.x, r.y - b.y) < r.r);
            if (hitIdx !== -1) {
              const hit = st.rocks[hitIdx];
              st.rocks.splice(hitIdx, 1);
              const pts = hit.r > 20 ? 20 : hit.r > 12 ? 35 : 50;
              st.score += pts;
              setScore(st.score);
              st.fx.burst(hit.x, hit.y, '#a5b4fc', 12);
              st.fx.popup(hit.x, hit.y, `+${pts}`, '#fde047');
              sound.play('collect');
              if (hit.r > 14) {
                for (let k = 0; k < 2; k++) {
                  const a = Math.random() * Math.PI * 2;
                  nextRocks.push({
                    x: hit.x,
                    y: hit.y,
                    vx: Math.cos(a) * 2.2,
                    vy: Math.sin(a) * 2.2,
                    r: hit.r * 0.58,
                  });
                }
              }
              return false;
            }
            return true;
          });
        st.rocks.push(...nextRocks);

        // Ship collision
        if (sh.invuln === 0) {
          for (const r of st.rocks) {
            if (Math.hypot(r.x - sh.x, r.y - sh.y) < r.r + 10) {
              st.lives -= 1;
              setHudInfo({ lives: st.lives, level: st.level });
              st.fx.burst(sh.x, sh.y, '#ef4444', 20);
              st.fx.triggerShake(8);
              sound.play('hit');
              if (st.lives <= 0) {
                st.ended = true;
                onGameOver(st.score, 'Your ship was shattered in the asteroid belt!');
                return;
              }
              sh.x = W / 2;
              sh.y = H / 2;
              sh.vx = 0;
              sh.vy = 0;
              sh.invuln = 110;
              break;
            }
          }
        }

        if (st.rocks.length === 0) {
          st.level += 1;
          setHudInfo({ lives: st.lives, level: st.level });
          st.rocks = spawnAsteroids(4 + st.level, st.level);
          sound.play('levelUp');
        }
      }

      // Draw
      ctx.save();
      st.fx.applyShake(ctx);
      ctx.fillStyle = '#0b0c18';
      ctx.fillRect(0, 0, W, H);

      // Rocks
      ctx.strokeStyle = '#a5b4fc';
      ctx.lineWidth = 2;
      st.rocks.forEach((r) => {
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Bullets
      ctx.fillStyle = '#fde047';
      st.bullets.forEach((b) => ctx.fillRect(b.x - 2, b.y - 2, 4, 4));

      // Ship
      const sh = st.ship;
      if (sh.invuln % 10 < 6) {
        ctx.save();
        ctx.translate(sh.x, sh.y);
        ctx.rotate(sh.angle);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-10, -9);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-10, 9);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
      st.fx.updateAndDraw(ctx, dt);
      ctx.restore();
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-controls">
        <button className="touch-btn" onClick={() => { stateRef.current.ship.angle -= 0.45; }}>↺</button>
        <button
          className="touch-btn"
          onClick={() => {
            const sh = stateRef.current.ship;
            sh.vx += Math.cos(sh.angle) * 1.4;
            sh.vy += Math.sin(sh.angle) * 1.4;
          }}
        >
          THRUST
        </button>
        <button className="touch-btn action" onClick={shoot}>FIRE</button>
        <button className="touch-btn" onClick={() => { stateRef.current.ship.angle += 0.45; }}>↻</button>
      </div>
    </div>
  );
}
