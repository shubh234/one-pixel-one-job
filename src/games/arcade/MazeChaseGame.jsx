import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

// 1 = wall, 0 = dot, 2 = power pellet, 3 = empty/pen, 4 = pen gate
const BASE_MAP = [
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,2,0,0,0,0,0,0,1,0,0,0,0,0,0,2,1],
  [1,0,1,1,0,1,1,0,1,0,1,1,0,1,1,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,1,1,0,1,0,1,1,1,0,1,0,1,1,0,1],
  [1,0,0,0,0,1,0,0,1,0,0,1,0,0,0,0,1],
  [1,1,1,1,0,1,1,3,4,3,1,1,0,1,1,1,1],
  [3,3,3,3,0,0,3,3,3,3,3,0,0,3,3,3,3],
  [1,1,1,1,0,1,1,1,1,1,1,1,0,1,1,1,1],
  [1,0,0,0,0,0,0,0,3,0,0,0,0,0,0,0,1],
  [1,0,1,1,0,1,1,0,1,0,1,1,0,1,1,0,1],
  [1,2,0,1,0,0,0,0,0,0,0,0,0,1,0,2,1],
  [1,1,0,1,0,1,0,1,1,1,0,1,0,1,0,1,1],
  [1,0,0,0,0,1,0,0,1,0,0,1,0,0,0,0,1],
  [1,0,1,1,1,1,1,0,1,0,1,1,1,1,1,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

const ROWS = BASE_MAP.length;
const COLS = BASE_MAP[0].length;
const TILE = 28;
const W = COLS * TILE;
const H = ROWS * TILE;
const GHOST_COLORS = ['#ef4444', '#f472b6', '#38bdf8', '#fb923c'];

function isWall(map, tx, ty, allowGate = false) {
  if (ty === 7 && (tx < 0 || tx >= COLS)) return false; // warp tunnel
  if (ty < 0 || ty >= ROWS || tx < 0 || tx >= COLS) return true;
  const v = map[ty][tx];
  return v === 1 || (!allowGate && v === 4);
}

function makeGhosts() {
  return [
    { x: 8 * TILE + TILE / 2, y: 5 * TILE + TILE / 2, dx: 1, dy: 0, color: GHOST_COLORS[0], mode: 'chase', eaten: false },
    { x: 7 * TILE + TILE / 2, y: 7 * TILE + TILE / 2, dx: 0, dy: -1, color: GHOST_COLORS[1], mode: 'ambush', eaten: false },
    { x: 8 * TILE + TILE / 2, y: 7 * TILE + TILE / 2, dx: 0, dy: -1, color: GHOST_COLORS[2], mode: 'flank', eaten: false },
    { x: 9 * TILE + TILE / 2, y: 7 * TILE + TILE / 2, dx: 0, dy: -1, color: GHOST_COLORS[3], mode: 'wander', eaten: false },
  ];
}

export function MazeChaseGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    map: BASE_MAP.map((r) => [...r]),
    p: { x: 8 * TILE + TILE / 2, y: 9 * TILE + TILE / 2, dx: 0, dy: 0, nextDx: 0, nextDy: 0 },
    ghosts: makeGhosts(),
    cherry: { active: false, x: 8 * TILE + TILE / 2, y: 9 * TILE + TILE / 2, timer: 0 },
    popups: [],
    lives: 3,
    level: 1,
    score: 0,
    frightened: 0,
    ghostCombo: 1,
    mouth: 0,
    readyTimer: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  const steer = (dx, dy) => {
    stateRef.current.p.nextDx = dx;
    stateRef.current.p.nextDy = dy;
  };

  useEffect(() => {
    setHudInfo({ lives: 3, level: 1 });
  }, [setHudInfo]);

  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      const m = {
        ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
        ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
        ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
        ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
      };
      if (m[e.key]) {
        e.preventDefault();
        steer(m[e.key][0], m[e.key][1]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const moveActor = (actor, speed, allowGate, chooseNextDir) => {
      // Instant 180-degree reversal mid-corridor for player
      if (actor === stateRef.current.p && (actor.nextDx !== 0 || actor.nextDy !== 0)) {
        if (actor.nextDx === -actor.dx && actor.nextDy === -actor.dy) {
          actor.dx = actor.nextDx;
          actor.dy = actor.nextDy;
        }
      }

      let remaining = speed;
      while (remaining > 0.01) {
        const tx = Math.floor(actor.x / TILE);
        const ty = Math.floor(actor.y / TILE);
        const cx = tx * TILE + TILE / 2;
        const cy = ty * TILE + TILE / 2;
        const distCenter = Math.hypot(actor.x - cx, actor.y - cy);
        const atCenter = distCenter < 0.9;

        if (atCenter && (!actor.turnedHere || (actor.dx === 0 && actor.dy === 0))) {
          actor.x = cx;
          actor.y = cy;
          actor.turnedHere = true;
          chooseNextDir(tx, ty);
          if (actor.dx === 0 && actor.dy === 0) break;
          if (isWall(stateRef.current.map, tx + actor.dx, ty + actor.dy, allowGate)) {
            actor.dx = 0;
            actor.dy = 0;
            break;
          }
        } else if (!atCenter) {
          actor.turnedHere = false;
        }

        if (actor.dx === 0 && actor.dy === 0) break;
        const step = Math.min(remaining, 0.85);
        actor.x += actor.dx * step;
        actor.y += actor.dy * step;
        remaining -= step;

        // Horizontal warp tunnel
        if (actor.x < -TILE / 2) actor.x = W + TILE / 2;
        if (actor.x > W + TILE / 2) actor.x = -TILE / 2;
      }
    };

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        if (st.readyTimer > 0) {
          st.readyTimer -= dt;
        } else {
          st.mouth += 0.24 * dt;
          if (st.frightened > 0) st.frightened = Math.max(0, st.frightened - dt);

          const pSpeed = (2.15 + Math.min(0.45, (st.level - 1) * 0.08)) * dt;
          moveActor(st.p, pSpeed, false, (tx, ty) => {
            if ((st.p.nextDx !== 0 || st.p.nextDy !== 0) && !isWall(st.map, tx + st.p.nextDx, ty + st.p.nextDy, false)) {
              st.p.dx = st.p.nextDx;
              st.p.dy = st.p.nextDy;
            }
          });

          // Eat dots & power pellets
          const ptx = Math.floor(st.p.x / TILE);
          const pty = Math.floor(st.p.y / TILE);
          if (pty >= 0 && pty < ROWS && ptx >= 0 && ptx < COLS) {
            const cell = st.map[pty][ptx];
            if (cell === 0 || cell === 2) {
              st.map[pty][ptx] = 3;
              const pts = cell === 2 ? 50 : 10;
              st.score += pts;
              setScore(st.score);
              if (cell === 2) {
                st.frightened = 360;
                st.ghostCombo = 1;
                st.fx.burst(st.p.x, st.p.y, '#60a5fa', 12);
                sound.play('powerUp');
              } else {
                sound.play('collect');
              }

              // Spawn cherry mid-level
              const dotsLeft = st.map.flat().filter((v) => v === 0 || v === 2).length;
              if (dotsLeft === 65 && !st.cherry.active) {
                st.cherry = { active: true, x: 8 * TILE + TILE / 2, y: 9 * TILE + TILE / 2, timer: 420 };
              }
              if (dotsLeft === 0) {
                st.level += 1;
                st.map = BASE_MAP.map((r) => [...r]);
                st.p = { x: 8 * TILE + TILE / 2, y: 9 * TILE + TILE / 2, dx: 0, dy: 0, nextDx: 0, nextDy: 0 };
                st.ghosts = makeGhosts();
                st.frightened = 0;
                st.readyTimer = 55;
                st.score += 300;
                setScore(st.score);
                setHudInfo({ lives: st.lives, level: st.level });
                sound.play('levelUp');
              }
            }
          }

          // Cherry bonus
          if (st.cherry.active) {
            st.cherry.timer -= dt;
            if (Math.hypot(st.p.x - st.cherry.x, st.p.y - st.cherry.y) < 16) {
              st.cherry.active = false;
              st.score += 200;
              setScore(st.score);
              st.popups.push({ x: st.cherry.x, y: st.cherry.y - 10, text: '+200', life: 36 });
              sound.play('score');
            } else if (st.cherry.timer <= 0) {
              st.cherry.active = false;
            }
          }

          // Ghosts movement & AI
          const gBase = 1.65 + Math.min(0.6, (st.level - 1) * 0.12);
          for (const g of st.ghosts) {
            const gSpeed = (g.eaten ? 3.4 : st.frightened > 0 ? 1.15 : gBase) * dt;
            moveActor(g, gSpeed, true, (tx, ty) => {
              const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
              let opts = dirs.filter(([dx, dy]) =>
                !(dx === -g.dx && dy === -g.dy) && !isWall(st.map, tx + dx, ty + dy, true)
              );
              if (opts.length === 0) {
                opts = dirs.filter(([dx, dy]) => !isWall(st.map, tx + dx, ty + dy, true));
              }
              if (opts.length === 0) return;

              if (g.eaten && tx === 8 && ty === 7) {
                g.eaten = false;
              }

              // Target tile
              let targetX = Math.floor(st.p.x / TILE);
              let targetY = Math.floor(st.p.y / TILE);
              if (g.eaten) {
                targetX = 8;
                targetY = 7;
              } else if (g.mode === 'ambush') {
                targetX += st.p.dx * 4;
                targetY += st.p.dy * 4;
              } else if (g.mode === 'flank') {
                targetX -= st.p.dx * 2;
                targetY -= st.p.dy * 2;
              } else if (g.mode === 'wander' && Math.hypot(tx - targetX, ty - targetY) < 5) {
                targetX = 1;
                targetY = ROWS - 2;
              }

              if (st.frightened > 0 && !g.eaten) {
                const pick = opts[Math.floor(Math.random() * opts.length)];
                g.dx = pick[0];
                g.dy = pick[1];
              } else {
                opts.sort((a, b) => {
                  const da = Math.hypot((tx + a[0]) - targetX, (ty + a[1]) - targetY);
                  const db = Math.hypot((tx + b[0]) - targetX, (ty + b[1]) - targetY);
                  return da - db;
                });
                const pick = (Math.random() < 0.14 && opts.length > 1) ? opts[1] : opts[0];
                g.dx = pick[0];
                g.dy = pick[1];
              }
            });

            // Ghost collision
            if (!g.eaten && Math.hypot(st.p.x - g.x, st.p.y - g.y) < 18) {
              if (st.frightened > 0) {
                g.eaten = true;
                const bonus = 200 * st.ghostCombo;
                st.ghostCombo = Math.min(8, st.ghostCombo * 2);
                st.score += bonus;
                setScore(st.score);
                st.fx.burst(g.x, g.y, '#38bdf8', 14);
                st.popups.push({ x: g.x, y: g.y - 10, text: `+${bonus}`, life: 36 });
                sound.play('score');
              } else {
                st.lives -= 1;
                setHudInfo({ lives: st.lives, level: st.level });
                st.fx.burst(st.p.x, st.p.y, '#facc15', 18);
                sound.play('hit');
                if (st.lives <= 0) {
                  st.ended = true;
                  onGameOver(st.score, 'Caught by the ghosts!');
                  return;
                }
                st.p = { x: 8 * TILE + TILE / 2, y: 9 * TILE + TILE / 2, dx: 0, dy: 0, nextDx: 0, nextDy: 0 };
                st.ghosts = makeGhosts();
                st.readyTimer = 50;
                break;
              }
            }
          }
        }
      }

      // Draw maze backdrop
      ctx.fillStyle = '#040814';
      ctx.fillRect(0, 0, W, H);

      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const v = st.map[y][x];
          const px = x * TILE;
          const py = y * TILE;
          if (v === 1) {
            ctx.fillStyle = '#172554';
            ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
            ctx.strokeStyle = '#3b82f6';
            ctx.lineWidth = 2;
            ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
          } else if (v === 4) {
            ctx.fillStyle = '#f472b6';
            ctx.fillRect(px, py + TILE / 2 - 2, TILE, 4);
          } else if (v === 0) {
            ctx.fillStyle = '#fde68a';
            ctx.fillRect(px + TILE / 2 - 2, py + TILE / 2 - 2, 4, 4);
          } else if (v === 2) {
            const pulse = 5 + Math.sin(st.mouth * 1.4) * 1.5;
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(px + TILE / 2, py + TILE / 2, pulse, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Cherry bonus
      if (st.cherry.active) {
        const cx = st.cherry.x;
        const cy = st.cherry.y;
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 4, cy + 2);
        ctx.lineTo(cx, cy - 7);
        ctx.lineTo(cx + 5, cy + 3);
        ctx.stroke();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(cx - 4, cy + 4, 5, 0, Math.PI * 2);
        ctx.arc(cx + 5, cy + 5, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pac-Man
      const ang = st.p.dx === -1 ? Math.PI : st.p.dy === -1 ? -Math.PI / 2 : st.p.dy === 1 ? Math.PI / 2 : 0;
      const open = (st.p.dx === 0 && st.p.dy === 0) ? 0.28 : 0.1 + Math.abs(Math.sin(st.mouth)) * 0.52;
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(st.p.x, st.p.y);
      ctx.arc(st.p.x, st.p.y, 11, ang + open, ang + Math.PI * 2 - open);
      ctx.closePath();
      ctx.fill();

      // Ghosts
      for (const g of st.ghosts) {
        const gx = g.x;
        const gy = g.y;
        if (!g.eaten) {
          const scaredFlash = st.frightened > 0 && st.frightened < 90 && Math.floor(st.frightened / 10) % 2 === 0;
          ctx.fillStyle = st.frightened > 0 ? (scaredFlash ? '#f8fafc' : '#2563eb') : g.color;
          ctx.beginPath();
          ctx.arc(gx, gy - 2, 10, Math.PI, 0);
          ctx.lineTo(gx + 10, gy + 10);
          ctx.lineTo(gx + 5, gy + 6);
          ctx.lineTo(gx, gy + 10);
          ctx.lineTo(gx - 5, gy + 6);
          ctx.lineTo(gx - 10, gy + 10);
          ctx.closePath();
          ctx.fill();
        }
        // Eyes
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(gx - 6, gy - 6, 5, 5);
        ctx.fillRect(gx + 1, gy - 6, 5, 5);
        ctx.fillStyle = st.frightened > 0 && !g.eaten ? '#ef4444' : '#0f172a';
        ctx.fillRect(gx - 5 + g.dx * 2, gy - 5 + g.dy * 2, 3, 3);
        ctx.fillRect(gx + 2 + g.dx * 2, gy - 5 + g.dy * 2, 3, 3);
      }

      if (st.readyTimer > 0) {
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 16px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('READY!', W / 2, 9 * TILE + 20);
        ctx.textAlign = 'left';
      }

      st.fx.updateAndDraw(ctx, dt);
      st.popups = st.popups.filter((pop) => {
        pop.y -= 0.6 * dt;
        pop.life -= dt;
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 12px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.textAlign = 'left';
        return pop.life > 0;
      });
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <button className="touch-btn" onPointerDown={() => steer(0, -1)}>UP</button>
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => steer(-1, 0)}>LEFT</button>
          <button className="touch-btn" onPointerDown={() => steer(0, 1)}>DOWN</button>
          <button className="touch-btn" onPointerDown={() => steer(1, 0)}>RIGHT</button>
        </div>
      </div>
    </div>
  );
}
