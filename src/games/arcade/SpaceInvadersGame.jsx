import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { diffMult } from '../../utils/difficulty';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { drawSprite, PALETTE, SPRITES } from '../../utils/pixelDraw';
import { ParticleFX } from '../../utils/canvasFX';

const W = 520;
const H = 440;

function makeAliens(wave) {
  const aliens = [];
  const rows = 5;
  const cols = 10;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      aliens.push({
        x: 48 + c * 40,
        y: 56 + r * 30,
        w: 24,
        h: 18,
        row: r,
        alive: true,
        pts: r === 0 ? 30 : r <= 2 ? 20 : 10,
      });
    }
  }
  return aliens;
}

function makeShields() {
  // 4 bunkers, each composed of 6x4 destructible 8x6 pixel blocks
  const shields = [];
  const xs = [64, 174, 286, 396];
  for (const bx of xs) {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 6; c++) {
        if (r === 3 && (c === 2 || c === 3)) continue; // arch cutout
        shields.push({ x: bx + c * 8, y: 344 + r * 6, w: 8, h: 6, hp: 2 });
      }
    }
  }
  return shields;
}

export function SpaceInvadersGame({ setScore, paused, onGameOver, setHudInfo, difficulty = 'normal' }) {
  const dm = diffMult(difficulty);
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    px: W / 2 - 14,
    bullets: [],
    enemyBullets: [],
    aliens: makeAliens(1),
    shields: makeShields(),
    ufo: null,
    ufoTimer: 360,
    dir: 1,
    animFrame: 0,
    stepTimer: 0,
    shotCooldown: 0,
    enemyFireTimer: 0,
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
    if (paused || st.ended || st.shotCooldown > 0) return;
    if (st.bullets.length >= 2) return;
    st.bullets.push({ x: st.px + 13, y: H - 46 });
    st.shotCooldown = 14;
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
    const up = (e) => {
      keysRef.current[e.key] = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const drawInvader = (a, frame) => {
      const colors = ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#38bdf8'];
      ctx.fillStyle = colors[a.row % colors.length];
      const x = a.x;
      const y = a.y;
      if (a.row === 0) {
        // Squid
        ctx.fillRect(x + 8, y, 8, 4);
        ctx.fillRect(x + 4, y + 4, 16, 6);
        ctx.fillRect(x + 2, y + 10, 20, 4);
        ctx.fillRect(x + (frame ? 2 : 5), y + 14, 4, 4);
        ctx.fillRect(x + (frame ? 18 : 15), y + 14, 4, 4);
      } else {
        // Crab / Octopus
        ctx.fillRect(x + 4, y, 16, 4);
        ctx.fillRect(x + 2, y + 4, 20, 8);
        ctx.fillRect(x + (frame ? 0 : 3), y + 12, 4, 5);
        ctx.fillRect(x + (frame ? 20 : 17), y + 12, 4, 5);
        ctx.fillRect(x + 9, y + 12, 6, 4);
      }
      // Eyes
      ctx.fillStyle = '#090d16';
      ctx.fillRect(x + 6, y + 6, 3, 3);
      ctx.fillRect(x + 15, y + 6, 3, 3);
    };

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        if (st.shotCooldown > 0) st.shotCooldown -= dt;
        const left = keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft;
        const right = keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight;
        if (left) st.px = Math.max(12, st.px - 4.4 * dt);
        if (right) st.px = Math.min(W - 40, st.px + 4.4 * dt);

        // Mystery UFO
        st.ufoTimer -= dt;
        if (!st.ufo && st.ufoTimer <= 0) {
          const fromLeft = Math.random() < 0.5;
          st.ufo = { x: fromLeft ? -36 : W + 36, y: 24, vx: fromLeft ? 2.2 : -2.2 };
          st.ufoTimer = 500 + Math.random() * 250;
        }
        if (st.ufo) {
          st.ufo.x += st.ufo.vx * dt;
          if (st.ufo.x < -50 || st.ufo.x > W + 50) st.ufo = null;
        }

        // Player bullets
        st.bullets = st.bullets.filter((b) => {
          b.y -= 7.6 * dt;

          // Shield hit
          for (const sh of st.shields) {
            if (sh.hp > 0 && b.x >= sh.x && b.x <= sh.x + sh.w && b.y >= sh.y && b.y <= sh.y + sh.h) {
              sh.hp -= 1;
              return false;
            }
          }

          // UFO hit
          if (st.ufo && b.x >= st.ufo.x && b.x <= st.ufo.x + 34 && b.y >= st.ufo.y && b.y <= st.ufo.y + 16) {
            st.score += 150;
            setScore(st.score);
            st.fx.burst(st.ufo.x + 17, st.ufo.y + 8, '#ef4444', 18);
            st.ufo = null;
            sound.play('score');
            return false;
          }

          // Alien hit
          for (const a of st.aliens) {
            if (a.alive && b.x >= a.x && b.x <= a.x + a.w && b.y >= a.y && b.y <= a.y + a.h) {
              a.alive = false;
              st.score += a.pts;
              setScore(st.score);
              st.fx.burst(a.x + a.w / 2, a.y + a.h / 2, '#4ade80', 10);
              sound.play('score');
              return false;
            }
          }
          return b.y > -10;
        });

        const alive = st.aliens.filter((a) => a.alive);
        if (alive.length === 0) {
          st.wave += 1;
          st.aliens = makeAliens(st.wave);
          st.enemyBullets = [];
          setHudInfo({ lives: st.lives, level: st.wave });
          sound.play('levelUp');
        } else {
          // March tempo speeds up as fewer aliens remain
          const marchDelay = Math.max(3, (Math.floor((alive.length / 50) * 26) - st.wave * 1.5) / dm);
          st.stepTimer += dt;
          if (st.stepTimer >= marchDelay) {
            st.stepTimer = 0;
            st.animFrame = 1 - st.animFrame;
            const stepX = st.dir * (8 + st.wave * 0.8);
            const hitEdge = alive.some((a) => a.x + stepX < 10 || a.x + a.w + stepX > W - 10);
            if (hitEdge) {
              st.dir *= -1;
              alive.forEach((a) => { a.y += 14; });
            } else {
              alive.forEach((a) => { a.x += stepX; });
            }

            if (alive.some((a) => a.y + a.h >= 344)) {
              st.ended = true;
              sound.play('hit');
              onGameOver(st.score, 'The invaders breached your defense bunkers!');
              return;
            }
          }

          // Enemy fire
          st.enemyFireTimer += dt;
          if (st.enemyFireTimer >= Math.max(22, 54 - st.wave * 4)) {
            st.enemyFireTimer = 0;
            const shooter = alive[Math.floor(Math.random() * alive.length)];
            st.enemyBullets.push({ x: shooter.x + shooter.w / 2, y: shooter.y + shooter.h });
          }
        }

        // Enemy bullets
        st.enemyBullets = st.enemyBullets.filter((b) => {
          b.y += (3.2 + st.wave * 0.25) * dt;
          for (const sh of st.shields) {
            if (sh.hp > 0 && b.x >= sh.x && b.x <= sh.x + sh.w && b.y >= sh.y && b.y <= sh.y + sh.h) {
              sh.hp -= 1;
              return false;
            }
          }
          if (b.x >= st.px && b.x <= st.px + 28 && b.y >= H - 40 && b.y <= H - 22) {
            st.lives -= 1;
            setHudInfo({ lives: st.lives, level: st.wave });
            st.fx.burst(st.px + 14, H - 30, '#38bdf8', 16);
            sound.play('hit');
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, 'Your cannon was destroyed by alien plasma!');
            }
            return false;
          }
          return b.y < H + 10;
        });
      }

      // Draw
      ctx.fillStyle = '#050814';
      ctx.fillRect(0, 0, W, H);
      // Starfield
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (let i = 0; i < 40; i++) {
        ctx.fillRect((i * 79) % W, (i * 53) % H, 2, 2);
      }

      // Shields
      for (const sh of st.shields) {
        if (sh.hp <= 0) continue;
        ctx.fillStyle = sh.hp === 2 ? '#22c55e' : '#15803d';
        ctx.fillRect(sh.x, sh.y, sh.w - 1, sh.h - 1);
      }

      // UFO
      if (st.ufo) {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(st.ufo.x + 8, st.ufo.y, 18, 6);
        ctx.fillRect(st.ufo.x + 2, st.ufo.y + 6, 30, 6);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(st.ufo.x + 8, st.ufo.y + 8, 4, 3);
        ctx.fillRect(st.ufo.x + 16, st.ufo.y + 8, 4, 3);
        ctx.fillRect(st.ufo.x + 24, st.ufo.y + 8, 4, 3);
      }

      // Aliens
      for (const a of st.aliens) {
        if (a.alive) drawInvader(a, st.animFrame);
      }

      // Player laser cannon (crisp & unmistakably visible)
      drawSprite(
        ctx,
        SPRITES.ship,
        { C: PALETTE.cyan, R: PALETTE.red, W: PALETTE.white },
        st.px + 14,
        H - 30,
        3
      );
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(st.px + 4, H - 18, 20, 4);

      // Bullets
      ctx.fillStyle = '#fde047';
      st.bullets.forEach((b) => ctx.fillRect(b.x - 1.5, b.y, 3, 11));
      ctx.fillStyle = '#f43f5e';
      st.enemyBullets.forEach((b) => ctx.fillRect(b.x - 2, b.y, 4, 10));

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
          <button className="touch-btn wide" onPointerDown={fire}>FIRE</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>RIGHT</button>
        </div>
      </div>
    </div>
  );
}
