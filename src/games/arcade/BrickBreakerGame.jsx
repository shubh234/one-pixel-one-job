import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 500;
const H = 420;
const ROW_COLORS = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
const POWER_TYPES = [
  { id: 'WIDE', color: '#38bdf8', label: 'W' },
  { id: 'MULTI', color: '#facc15', label: 'M' },
  { id: 'LASER', color: '#ef4444', label: 'L' },
  { id: 'SLOW', color: '#22c55e', label: 'S' },
];

function buildBricks(level) {
  const bricks = [];
  const rows = Math.min(6, 4 + Math.floor(level / 2));
  const cols = 9;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (level % 2 === 0 && (r + c) % 5 === 0) continue; // checkered pattern on even levels
      const armored = (r === 0 && level >= 2) || (r === 1 && level >= 4);
      bricks.push({
        x: 19 + c * 52,
        y: 44 + r * 22,
        w: 46,
        h: 16,
        hp: armored ? 2 : 1,
        maxHp: armored ? 2 : 1,
        color: armored ? '#cbd5e1' : ROW_COLORS[r % ROW_COLORS.length],
      });
    }
  }
  return bricks;
}

export function BrickBreakerGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    px: W / 2 - 48,
    pw: 96,
    balls: [{ x: W / 2, y: H - 54, vx: 3.4, vy: -3.9, trail: [] }],
    bricks: buildBricks(1),
    powers: [],
    lasers: [],
    laserTimer: 0,
    wideTimer: 0,
    shotCd: 0,
    combo: 0,
    lives: 3,
    level: 1,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 3, level: 1 });
  }, [setHudInfo]);

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if (e.code === 'Space' && !paused) {
        const st = stateRef.current;
        if (st.laserTimer > 0 && st.shotCd <= 0) {
          st.lasers.push({ x: st.px + 6, y: H - 30 }, { x: st.px + st.pw - 6, y: H - 30 });
          st.shotCd = 16;
          sound.play('shoot');
        }
      }
    };
    const up = (e) => { keysRef.current[e.key] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [paused]);

  const onPointerMove = (e) => {
    if (paused || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const st = stateRef.current;
    st.px = Math.max(0, Math.min(W - st.pw, x - st.pw / 2));
  };

  useEffect(() => {
    window.addEventListener('pointermove', onPointerMove);
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const hitBrick = (st, b) => {
      b.hp -= 1;
      st.combo += 1;
      const pts = (b.maxHp > 1 ? 25 : 15) + Math.min(25, st.combo * 2);
      st.score += pts;
      setScore(st.score);
      st.fx.burst(b.x + b.w / 2, b.y + b.h / 2, b.color, 10);
      sound.play(b.hp <= 0 ? 'score' : 'click');
      if (b.hp <= 0 && Math.random() < 0.22) {
        const p = POWER_TYPES[Math.floor(Math.random() * POWER_TYPES.length)];
        st.powers.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, ...p });
      }
    };

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        if (st.shotCd > 0) st.shotCd -= dt;
        if (st.wideTimer > 0) {
          st.wideTimer -= dt;
          if (st.wideTimer <= 0) { st.px += (st.pw - 96) / 2; st.pw = 96; }
        }
        if (st.laserTimer > 0) {
          st.laserTimer -= dt;
          // Auto-fire twin lasers while the LASER power-up is active (Space still fires instantly)
          if (st.shotCd <= 0) {
            st.lasers.push({ x: st.px + 6, y: H - 30 }, { x: st.px + st.pw - 6, y: H - 30 });
            st.shotCd = 24;
            sound.play('shoot');
          }
        }

        // Keep balls from settling into a near-horizontal loop
        st.balls.forEach((ball) => {
          const sp = Math.hypot(ball.vx, ball.vy);
          if (sp > 0 && Math.abs(ball.vy) < sp * 0.32) {
            ball.vy = Math.sign(ball.vy || -1) * sp * 0.32;
            ball.vx = Math.sign(ball.vx || 1) * Math.sqrt(Math.max(0, sp * sp - ball.vy * ball.vy));
          }
          if (sp > 0 && sp < 3) { ball.vx *= 3 / sp; ball.vy *= 3 / sp; }
        });

        const left = keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft;
        const right = keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight;
        if (left) st.px = Math.max(0, st.px - 6.4 * dt);
        if (right) st.px = Math.min(W - st.pw, st.px + 6.4 * dt);

        // Lasers
        st.lasers = st.lasers.filter((l) => {
          l.y -= 7.5 * dt;
          for (const b of st.bricks) {
            if (b.hp > 0 && l.x >= b.x && l.x <= b.x + b.w && l.y >= b.y && l.y <= b.y + b.h) {
              hitBrick(st, b);
              return false;
            }
          }
          return l.y > -10;
        });

        // Power-up capsules
        st.powers = st.powers.filter((p) => {
          p.y += 2.1 * dt;
          if (p.y + 10 >= H - 28 && p.y - 10 <= H - 14 && p.x >= st.px && p.x <= st.px + st.pw) {
            sound.play('powerUp');
            if (p.id === 'WIDE') {
              if (st.pw !== 136) st.px = Math.max(0, Math.min(W - 136, st.px - 20));
              st.pw = 136;
              st.wideTimer = 480;
            } else if (p.id === 'LASER') {
              st.laserTimer = 420;
            } else if (p.id === 'SLOW') {
              st.balls.forEach((ball) => { ball.vx *= 0.78; ball.vy *= 0.78; });
            } else if (p.id === 'MULTI' && st.balls.length < 4) {
              const b0 = st.balls[0];
              if (b0) {
                st.balls.push(
                  { x: b0.x, y: b0.y, vx: -Math.abs(b0.vx) - 0.8, vy: -Math.abs(b0.vy), trail: [] },
                  { x: b0.x, y: b0.y, vx: Math.abs(b0.vx) + 0.8, vy: -Math.abs(b0.vy), trail: [] }
                );
              }
            }
            return false;
          }
          return p.y < H + 20;
        });

        // Balls
        st.balls = st.balls.filter((ball) => {
          ball.trail.push({ x: ball.x, y: ball.y });
          if (ball.trail.length > 6) ball.trail.shift();

          ball.x += ball.vx * dt;
          ball.y += ball.vy * dt;

          if (ball.x - 7 < 0) { ball.x = 7; ball.vx = Math.abs(ball.vx); sound.play('click'); }
          if (ball.x + 7 > W) { ball.x = W - 7; ball.vx = -Math.abs(ball.vx); sound.play('click'); }
          if (ball.y - 7 < 0) { ball.y = 7; ball.vy = Math.abs(ball.vy); sound.play('click'); }

          // Paddle bounce
          if (ball.vy > 0 && ball.y + 7 >= H - 28 && ball.y - 7 <= H - 14 && ball.x >= st.px - 4 && ball.x <= st.px + st.pw + 4) {
            const hit = (ball.x - (st.px + st.pw / 2)) / (st.pw / 2);
            const speed = Math.min(6.4, Math.hypot(ball.vx, ball.vy) * 1.015);
            const angle = hit * 1.15;
            ball.vx = Math.sin(angle) * speed;
            ball.vy = -Math.cos(angle) * speed;
            ball.y = H - 35;
            st.combo = 0;
            sound.play('jump');
          }

          // Brick collisions
          for (const b of st.bricks) {
            if (b.hp <= 0) continue;
            if (ball.x + 7 > b.x && ball.x - 7 < b.x + b.w && ball.y + 7 > b.y && ball.y - 7 < b.y + b.h) {
              // Resolve along the axis of least penetration, push the ball out of the brick and
              // only reflect if it is moving into that face (prevents double-flips / tunnelling rows).
              const penL = ball.x + 7 - b.x;
              const penR = b.x + b.w - (ball.x - 7);
              const penT = ball.y + 7 - b.y;
              const penB = b.y + b.h - (ball.y - 7);
              const overlapX = Math.min(penL, penR);
              const overlapY = Math.min(penT, penB);
              if (overlapX < overlapY) {
                if (penL < penR) { ball.x = b.x - 7; ball.vx = -Math.abs(ball.vx); }
                else { ball.x = b.x + b.w + 7; ball.vx = Math.abs(ball.vx); }
              } else if (penT < penB) {
                ball.y = b.y - 7; ball.vy = -Math.abs(ball.vy);
              } else {
                ball.y = b.y + b.h + 7; ball.vy = Math.abs(ball.vy);
              }
              hitBrick(st, b);
              break;
            }
          }

          return ball.y <= H + 12;
        });

        if (st.balls.length === 0) {
          st.lives -= 1;
          setHudInfo({ lives: st.lives, level: st.level });
          sound.play('hit');
          if (st.lives <= 0) {
            st.ended = true;
            onGameOver(st.score, 'All balls lost!');
            return;
          }
          st.pw = 96;
          st.wideTimer = 0;
          st.laserTimer = 0;
          st.balls = [{ x: st.px + st.pw / 2, y: H - 54, vx: 3.4, vy: -3.9, trail: [] }];
        }

        if (st.bricks.every((b) => b.hp <= 0)) {
          st.level += 1;
          st.score += 200;
          setScore(st.score);
          setHudInfo({ lives: st.lives, level: st.level });
          st.bricks = buildBricks(st.level);
          st.balls = [{ x: st.px + st.pw / 2, y: H - 54, vx: 3.6 + st.level * 0.2, vy: -(4.0 + st.level * 0.2), trail: [] }];
          sound.play('levelUp');
        }
      }

      // Draw
      ctx.fillStyle = '#090d1a';
      ctx.fillRect(0, 0, W, H);

      // Bricks
      for (const b of st.bricks) {
        if (b.hp <= 0) continue;
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, 4);
        if (b.hp === 2) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
        }
      }

      // Power-ups
      for (const p of st.powers) {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - 13, p.y - 8, 26, 16);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p.x - 13, p.y - 8, 26, 16);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 11px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(p.label, p.x, p.y + 4);
        ctx.textAlign = 'left';
      }

      // Lasers
      ctx.fillStyle = '#ef4444';
      st.lasers.forEach((l) => ctx.fillRect(l.x - 2, l.y, 4, 12));

      // Paddle
      ctx.fillStyle = st.laserTimer > 0 ? '#ef4444' : '#38bdf8';
      ctx.fillRect(st.px, H - 28, st.pw, 13);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(st.px + 6, H - 26, st.pw - 12, 4);

      // Balls + trails
      for (const ball of st.balls) {
        ball.trail.forEach((t, i) => {
          ctx.fillStyle = `rgba(250, 204, 21, ${(i + 1) * 0.08})`;
          ctx.beginPath();
          ctx.arc(t.x, t.y, 5, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  const setTouch = (k, v) => { keysRef.current[k] = v; };

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerMove={onPointerMove} />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => setTouch('touchLeft', true)} onPointerUp={() => setTouch('touchLeft', false)} onPointerLeave={() => setTouch('touchLeft', false)}>LEFT</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>RIGHT</button>
        </div>
      </div>
    </div>
  );
}
