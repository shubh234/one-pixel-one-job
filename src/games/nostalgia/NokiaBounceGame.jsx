import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { drawSkyBackdrop, ParticleFX } from '../../utils/canvasFX';

const W = 560;
const H = 336;
const TILE = 28;
const ROWS = 12;

// Tile legend:
// '#' = red brick, 'B' = blue bouncy rubber block, '^' = floor spike, 'v' = ceiling spike
// 'O' = gold ring (vertical), '-' = gold ring (horizontal), 'C' = checkpoint diamond
// '+' = inflater pump (big ball), 'm' = deflater pump (small ball), '~' = water pool
// 'E' = exit gate, 'S' = ball spawn, 'M' = moving spike enemy
const LEVELS = [
  [
    '##############################################',
    '#............................................#',
    '#..S.......O.........C.........O.............#',
    '#.........###.......###.......###......O.....#',
    '#...###................................###...#',
    '#........^...^...........B...........^.......#',
    '#....O..#######....O....###....O....###...E..#',
    '#...###...........###.........###........###.#',
    '#..........^^^...........+..............^^^..#',
    '#..BBB....#####....m....###....B....m..#####.#',
    '#.................~~~..........B.............#',
    '##############################################',
  ],
  [
    '##################################################',
    '#................................................#',
    '#..S....O.....+.......C.........O.......m........#',
    '#......###...###.....###.......###.....###...O...#',
    '#...................v...v...................###..#',
    '#...B.......M...............M.......B............#',
    '#..###....#####...O.......#####....###....O...E..#',
    '#................###.....................###.###.#',
    '#......^^^..............^^^......+...............#',
    '#..+..#####..~~~...B...#####....###..~~~..m......#',
    '#............~~~.....................~~~.........#',
    '##################################################',
  ],
  [
    '######################################################',
    '#....................................................#',
    '#..S.....O......m.......C......+.......O.............#',
    '#.......###....###.....###....###.....###.....O......#',
    '#..............###............................###....#',
    '#...B......M.........v...v........M.......B..........#',
    '#..###...#####....O..#####...O..#####....###...O..E..#',
    '#................###........###...............###.###',
    '#.....^^^.............^^^............^^^.............#',
    '#..B.#####..~~~...B..#####..~~~..m..#####..+..~~~....#',
    '#...........~~~.............~~~...............~~~....#',
    '######################################################',
  ],
];

function buildLevel(stageNum) {
  const map = LEVELS[(stageNum - 1) % LEVELS.length];
  const cols = map[0].length;
  const tiles = map.map((row) => row.split(''));
  const rings = [];
  const movers = [];
  let spawn = { x: 84, y: 84 };
  let exit = { x: (cols - 3) * TILE, y: 6 * TILE };

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = tiles[r][c];
      if (ch === 'S') {
        spawn = { x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 };
        tiles[r][c] = '.';
      } else if (ch === 'O') {
        rings.push({ r, c, x: c * TILE + TILE / 2, y: r * TILE + TILE / 2, taken: false });
        tiles[r][c] = '.';
      } else if (ch === 'M') {
        movers.push({ x: c * TILE + TILE / 2, y: r * TILE + TILE / 2, vx: 1.4, minX: (c - 2) * TILE, maxX: (c + 2) * TILE });
        tiles[r][c] = '.';
      } else if (ch === 'E') {
        exit = { x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 };
      }
    }
  }

  return {
    stage: stageNum,
    cols,
    tiles,
    rings,
    movers,
    spawn: { ...spawn },
    checkpoint: { ...spawn },
    exit,
    ball: {
      x: spawn.x,
      y: spawn.y,
      vx: 0,
      vy: 0,
      big: false,
      r: 10,
      rot: 0,
      onGround: false,
      inWater: false,
      invuln: 0,
    },
    camX: 0,
    lives: 3,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  };
}

function isSolid(ch) {
  return ch === '#' || ch === 'B';
}

export function NokiaBounceGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef(buildLevel(1));

  useEffect(() => {
    setHudInfo({ lives: 3, level: 1 });
  }, [setHudInfo]);

  const jump = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    const b = st.ball;
    if (b.inWater) {
      b.vy = -5.5;
      sound.play('jump');
    } else if (b.onGround) {
      b.vy = b.big ? -7.2 : -8.2;
      b.onGround = false;
      sound.play('jump');
    }
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if ((e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') && !paused) {
        e.preventDefault();
        jump();
      }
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

      const b = st.ball;
      if (!paused) {
        if (b.invuln > 0) b.invuln -= dt;
        const targetR = b.big ? 13.5 : 10;
        b.r += (targetR - b.r) * 0.25;

        const left = keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft;
        const right = keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight;
        const maxSpd = b.big ? 3.5 : 4.2;
        if (left) b.vx = Math.max(-maxSpd, b.vx - 0.42 * dt);
        else if (right) b.vx = Math.min(maxSpd, b.vx + 0.42 * dt);
        else b.vx *= Math.pow(0.84, dt);

        // Check water
        const curC = Math.floor(b.x / TILE);
        const curR = Math.floor(b.y / TILE);
        const curTile = st.tiles[curR]?.[curC];
        b.inWater = curTile === '~';

        // Gravity (big ball floats in water!)
        if (b.inWater) {
          b.vy += (b.big ? -0.22 : 0.14) * dt;
          b.vy = Math.max(-3.8, Math.min(3.2, b.vy));
        } else {
          b.vy = Math.min(9.5, b.vy + 0.36 * dt);
        }

        // Horizontal move + tile collision
        b.x += b.vx * dt;
        b.rot += (b.vx * dt) / b.r;
        const topR = Math.floor((b.y - b.r + 2) / TILE);
        const botR = Math.floor((b.y + b.r - 2) / TILE);
        const leftC = Math.floor((b.x - b.r) / TILE);
        const rightC = Math.floor((b.x + b.r) / TILE);

        for (let r = topR; r <= botR; r++) {
          if (b.vx > 0 && isSolid(st.tiles[r]?.[rightC])) {
            b.x = rightC * TILE - b.r - 0.1;
            b.vx = 0;
          } else if (b.vx < 0 && isSolid(st.tiles[r]?.[leftC])) {
            b.x = (leftC + 1) * TILE + b.r + 0.1;
            b.vx = 0;
          }
        }

        // Vertical move + tile collision
        b.y += b.vy * dt;
        b.onGround = false;
        const lC2 = Math.floor((b.x - b.r + 2) / TILE);
        const rC2 = Math.floor((b.x + b.r - 2) / TILE);
        const tR2 = Math.floor((b.y - b.r) / TILE);
        const bR2 = Math.floor((b.y + b.r) / TILE);

        for (let c = lC2; c <= rC2; c++) {
          const hitBot = st.tiles[bR2]?.[c];
          const hitTop = st.tiles[tR2]?.[c];
          if (b.vy >= 0 && isSolid(hitBot)) {
            b.y = bR2 * TILE - b.r - 0.1;
            if (hitBot === 'B') {
              b.vy = -10.5;
              sound.play('jump');
              st.fx.burst(b.x, b.y + b.r, '#38bdf8', 8);
            } else {
              b.vy = Math.abs(b.vy) > 2.6 ? -Math.abs(b.vy) * 0.42 : 0;
              b.onGround = true;
            }
          } else if (b.vy < 0 && isSolid(hitTop)) {
            b.y = (tR2 + 1) * TILE + b.r + 0.1;
            b.vy = 1;
          }
        }

        // Interact with special tiles near ball
        for (let r = Math.max(0, curR - 1); r <= Math.min(ROWS - 1, curR + 1); r++) {
          for (let c = Math.max(0, curC - 1); c <= Math.min(st.cols - 1, curC + 1); c++) {
            const ch = st.tiles[r][c];
            const tx = c * TILE + TILE / 2;
            const ty = r * TILE + TILE / 2;
            if (Math.hypot(b.x - tx, b.y - ty) > b.r + 12) continue;

            if (ch === '+' && !b.big) {
              b.big = true;
              sound.play('powerUp');
              st.fx.burst(tx, ty, '#fbbf24', 12);
            } else if (ch === 'm' && b.big) {
              b.big = false;
              sound.play('click');
              st.fx.burst(tx, ty, '#a855f7', 12);
            } else if (ch === 'C') {
              st.tiles[r][c] = '.';
              st.checkpoint = { x: tx, y: ty };
              st.score += 150;
              setScore(st.score);
              sound.play('powerUp');
              st.fx.burst(tx, ty, '#22c55e', 16);
            } else if ((ch === '^' || ch === 'v') && b.invuln <= 0) {
              if (Math.abs(b.x - tx) < b.r + 7 && Math.abs(b.y - ty) < b.r + 7) {
                st.lives -= 1;
                b.invuln = 60;
                setHudInfo({ lives: st.lives, level: st.stage });
                st.fx.burst(b.x, b.y, '#ef4444', 18);
                sound.play('hit');
                if (st.lives <= 0) {
                  st.ended = true;
                  onGameOver(st.score, 'Popped on a thorn!');
                  return;
                }
                b.x = st.checkpoint.x;
                b.y = st.checkpoint.y;
                b.vx = 0;
                b.vy = 0;
              }
            }
          }
        }

        // Moving spikes
        st.movers.forEach((m) => {
          m.x += m.vx * dt;
          if (m.x <= m.minX || m.x >= m.maxX) m.vx *= -1;
          if (b.invuln <= 0 && Math.hypot(b.x - m.x, b.y - m.y) < b.r + 10) {
            st.lives -= 1;
            b.invuln = 60;
            setHudInfo({ lives: st.lives, level: st.stage });
            st.fx.burst(b.x, b.y, '#ef4444', 18);
            sound.play('hit');
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, 'Popped by a patrolling spike!');
              return;
            }
            b.x = st.checkpoint.x;
            b.y = st.checkpoint.y;
            b.vx = 0;
            b.vy = 0;
          }
        });

        // Rings
        st.rings.forEach((rg) => {
          if (!rg.taken && Math.hypot(b.x - rg.x, b.y - rg.y) < b.r + 13) {
            rg.taken = true;
            st.score += 100;
            setScore(st.score);
            st.fx.burst(rg.x, rg.y, '#facc15', 14);
            sound.play('collect');
          }
        });

        // Exit Gate
        const allRings = st.rings.every((r) => r.taken);
        if (allRings && Math.hypot(b.x - st.exit.x, b.y - st.exit.y) < 22) {
          const total = st.score + 400;
          const next = buildLevel(st.stage + 1);
          next.score = total;
          next.lives = st.lives;
          stateRef.current = next;
          setScore(total);
          setHudInfo({ lives: next.lives, level: next.stage });
          sound.play('levelUp');
          return;
        }

        const maxCam = st.cols * TILE - W;
        st.camX = Math.max(0, Math.min(maxCam, b.x - W * 0.38));
      }

      // Render sky
      drawSkyBackdrop(ctx, W, H, '#0284c7', '#bae6fd');
      ctx.save();
      ctx.translate(-st.camX, 0);

      const startC = Math.max(0, Math.floor(st.camX / TILE) - 1);
      const endC = Math.min(st.cols - 1, startC + Math.ceil(W / TILE) + 2);

      for (let r = 0; r < ROWS; r++) {
        for (let c = startC; c <= endC; c++) {
          const ch = st.tiles[r][c];
          const x = c * TILE;
          const y = r * TILE;
          if (ch === '#') {
            ctx.fillStyle = '#b91c1c';
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(x + 1, y + 1, TILE - 2, 11);
            ctx.fillRect(x + 1, y + 15, TILE / 2 - 2, 11);
            ctx.fillRect(x + TILE / 2 + 1, y + 15, TILE / 2 - 2, 11);
            ctx.strokeStyle = '#7f1d1d';
            ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
          } else if (ch === 'B') {
            ctx.fillStyle = '#0284c7';
            ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(x + 4, y + 4, TILE - 8, 6);
            ctx.strokeStyle = '#075985';
            ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
          } else if (ch === '~') {
            ctx.fillStyle = 'rgba(14,165,233,0.55)';
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = 'rgba(224,242,254,0.6)';
            ctx.fillRect(x, y, TILE, 3);
          } else if (ch === '^') {
            ctx.fillStyle = '#1e293b';
            ctx.beginPath();
            ctx.moveTo(x + 2, y + TILE);
            ctx.lineTo(x + TILE / 2, y + 4);
            ctx.lineTo(x + TILE - 2, y + TILE);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(x + TILE / 2 - 1, y + 8, 2, 8);
          } else if (ch === 'v') {
            ctx.fillStyle = '#1e293b';
            ctx.beginPath();
            ctx.moveTo(x + 2, y);
            ctx.lineTo(x + TILE / 2, y + TILE - 4);
            ctx.lineTo(x + TILE - 2, y);
            ctx.closePath();
            ctx.fill();
          } else if (ch === '+') {
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(x + 6, y + 6, TILE - 12, TILE - 6);
            ctx.fillStyle = '#fef3c7';
            ctx.fillRect(x + 12, y + 9, 4, 12);
            ctx.fillRect(x + 8, y + 13, 12, 4);
          } else if (ch === 'm') {
            ctx.fillStyle = '#7c3aed';
            ctx.fillRect(x + 6, y + 6, TILE - 12, TILE - 6);
            ctx.fillStyle = '#ede9fe';
            ctx.fillRect(x + 8, y + 13, 12, 4);
          } else if (ch === 'C') {
            ctx.fillStyle = '#22c55e';
            ctx.beginPath();
            ctx.moveTo(x + TILE / 2, y + 3);
            ctx.lineTo(x + TILE - 4, y + TILE / 2);
            ctx.lineTo(x + TILE / 2, y + TILE - 3);
            ctx.lineTo(x + 4, y + TILE / 2);
            ctx.closePath();
            ctx.fill();
          } else if (ch === 'E') {
            const open = st.rings.every((rg) => rg.taken);
            ctx.fillStyle = open ? '#22c55e' : '#334155';
            ctx.fillRect(x + 2, y - 8, TILE - 4, TILE + 8);
            ctx.fillStyle = open ? '#86efac' : '#64748b';
            ctx.fillRect(x + 6, y - 4, TILE - 12, TILE);
          }
        }
      }

      // Rings
      st.rings.forEach((rg) => {
        ctx.strokeStyle = rg.taken ? 'rgba(250,204,21,0.22)' : '#facc15';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(rg.x, rg.y, 7, 13, 0, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Moving spiky enemies
      st.movers.forEach((m) => {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(m.x - 10, m.y - 10, 20, 20);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(m.x - 5, m.y - 4, 3, 3);
        ctx.fillRect(m.x + 2, m.y - 4, 3, 3);
      });

      // Rolling Shaded Red Ball
      if (b.invuln <= 0 || Math.floor(b.invuln / 4) % 2 === 0) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(-b.r * 0.2, -b.r * 0.2, b.r * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fecaca';
        ctx.beginPath();
        ctx.arc(-b.r * 0.32, -b.r * 0.34, b.r * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      st.fx.updateAndDraw(ctx, dt);
      ctx.restore();

      // Ring counter HUD
      const leftRings = st.rings.filter((r) => !r.taken).length;
      ctx.fillStyle = 'rgba(15,23,42,0.72)';
      ctx.fillRect(8, 8, 152, 24);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(leftRings > 0 ? `RINGS LEFT: ${leftRings}` : 'EXIT GATE OPEN!', 16, 24);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  const setTouch = (k, v) => { keysRef.current[k] = v; };

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => setTouch('touchLeft', true)} onPointerUp={() => setTouch('touchLeft', false)} onPointerLeave={() => setTouch('touchLeft', false)}>LEFT</button>
          <button className="touch-btn wide" onPointerDown={jump}>BOUNCE</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>RIGHT</button>
        </div>
      </div>
    </div>
  );
}
