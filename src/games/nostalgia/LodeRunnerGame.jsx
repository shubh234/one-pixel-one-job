import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

// 0=empty, 1=brick, 2=ladder, 3=gold, 4=exit
const BASE_GRID = [
  [0,0,0,0,0,0,0,0,0,0,0,0,0,4,0],
  [0,0,3,0,0,0,2,0,0,0,3,0,0,2,0],
  [1,1,1,1,1,1,2,1,1,1,1,1,1,2,1],
  [0,0,2,0,0,0,2,0,0,0,0,2,0,0,0],
  [0,3,2,0,0,0,0,0,3,0,0,2,0,3,0],
  [1,1,2,1,1,1,0,1,1,1,1,2,1,1,1],
  [0,0,2,0,0,0,0,2,0,0,0,2,0,0,0],
  [0,0,0,0,3,0,0,2,0,3,0,0,0,0,0],
  [1,1,1,1,1,1,1,2,1,1,1,1,1,1,1],
  [0,0,0,0,0,0,0,2,0,0,0,0,0,0,0],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

const ROWS = BASE_GRID.length;
const COLS = BASE_GRID[0].length;
const TILE = 32;
const W = COLS * TILE;
const H = ROWS * TILE;

export function LodeRunnerGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    grid: BASE_GRID.map((r) => [...r]),
    holes: [],
    p: { x: 1.5 * TILE, y: 9 * TILE, dir: 1 },
    guards: [
      { x: 10 * TILE, y: 1 * TILE, vx: 1.4, trapped: 0 },
      { x: 12 * TILE, y: 7 * TILE, vx: -1.5, trapped: 0 },
    ],
    level: 1,
    lives: 3,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 3, level: 1 });
  }, [setHudInfo]);

  const dig = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    const gx = Math.floor(st.p.x / TILE) + st.p.dir;
    const gy = Math.floor(st.p.y / TILE) + 1;
    if (gx >= 0 && gx < COLS && gy >= 0 && gy < ROWS - 1 && st.grid[gy][gx] === 1) {
      st.grid[gy][gx] = 0;
      st.holes.push({ gx, gy, timer: 240 });
      st.fx.burst(gx * TILE + TILE / 2, gy * TILE + TILE / 2, '#b45309', 10);
      sound.play('click');
    }
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if (e.code === 'Space' && !paused) { e.preventDefault(); dig(); }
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

    const tileAt = (grid, px, py) => {
      const gx = Math.floor(px / TILE);
      const gy = Math.floor(py / TILE);
      if (gx < 0 || gx >= COLS || gy < 0 || gy >= ROWS) return 1;
      return grid[gy][gx];
    };

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        const p = st.p;
        const onLadder = tileAt(st.grid, p.x, p.y + TILE / 2) === 2 || tileAt(st.grid, p.x, p.y + TILE - 2) === 2;
        const solidBelow = tileAt(st.grid, p.x, p.y + TILE + 2) === 1 || onLadder;

        if (!solidBelow) {
          p.y += 3.2 * dt;
        } else {
          if (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft) {
            p.dir = -1;
            if (tileAt(st.grid, p.x - 10, p.y + TILE / 2) !== 1) p.x -= 2.4 * dt;
          }
          if (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight) {
            p.dir = 1;
            if (tileAt(st.grid, p.x + 10, p.y + TILE / 2) !== 1) p.x += 2.4 * dt;
          }
          if ((keysRef.current.ArrowUp || keysRef.current.w || keysRef.current.touchUp) && onLadder) {
            if (tileAt(st.grid, p.x, p.y - 2) !== 1) p.y -= 2.2 * dt;
          }
          if ((keysRef.current.ArrowDown || keysRef.current.s || keysRef.current.touchDown) && (onLadder || tileAt(st.grid, p.x, p.y + TILE + 4) === 2)) {
            if (tileAt(st.grid, p.x, p.y + TILE + 2) !== 1) p.y += 2.2 * dt;
          }
        }
        p.x = Math.max(12, Math.min(W - 12, p.x));

        // Collect gold
        const gx = Math.floor(p.x / TILE);
        const gy = Math.floor((p.y + TILE / 2) / TILE);
        if (st.grid[gy]?.[gx] === 3) {
          st.grid[gy][gx] = 0;
          st.score += 100;
          setScore(st.score);
          st.fx.burst(gx * TILE + TILE / 2, gy * TILE + TILE / 2, '#facc15', 14);
          sound.play('collect');
        }

        // Level complete when all gold taken
        const goldLeft = st.grid.flat().filter((v) => v === 3).length;
        if (goldLeft === 0) {
          st.level += 1;
          st.score += 300;
          setScore(st.score);
          st.grid = BASE_GRID.map((r) => [...r]);
          st.holes = [];
          p.x = 1.5 * TILE; p.y = 9 * TILE;
          setHudInfo({ lives: st.lives, level: st.level });
          sound.play('levelUp');
        }

        // Refill dug holes
        st.holes = st.holes.filter((h) => {
          h.timer -= dt;
          if (h.timer <= 0) { st.grid[h.gy][h.gx] = 1; return false; }
          return true;
        });

        // Guards
        for (const g of st.guards) {
          if (g.trapped > 0) {
            g.trapped -= dt;
            continue;
          }
          g.x += g.vx * dt;
          if (g.x < 16 || g.x > W - 16) g.vx *= -1;
          const under = tileAt(st.grid, g.x, g.y + TILE + 2);
          if (under === 0) g.trapped = 120;

          if (Math.hypot(p.x - g.x, p.y - g.y) < 18) {
            st.lives -= 1;
            setHudInfo({ lives: st.lives, level: st.level });
            sound.play('hit');
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, 'Caught by a vault guard!');
              return;
            }
            p.x = 1.5 * TILE; p.y = 9 * TILE;
          }
        }
      }

      ctx.fillStyle = '#090d1a';
      ctx.fillRect(0, 0, W, H);

      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const v = st.grid[y][x];
          const px = x * TILE;
          const py = y * TILE;
          if (v === 1) {
            ctx.fillStyle = '#b45309';
            ctx.fillRect(px, py, TILE, TILE);
            ctx.strokeStyle = '#451a03';
            ctx.strokeRect(px + 1, py + 1, TILE - 2, TILE - 2);
          } else if (v === 2) {
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(px + 6, py, 3, TILE);
            ctx.fillRect(px + TILE - 9, py, 3, TILE);
            for (let ry = 4; ry < TILE; ry += 8) ctx.fillRect(px + 6, py + ry, TILE - 12, 2);
          } else if (v === 3) {
            ctx.fillStyle = '#facc15';
            ctx.fillRect(px + 7, py + 12, 18, 12);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(px + 9, py + 14, 6, 4);
          }
        }
      }

      // Guards & Runner
      st.guards.forEach((g) => {
        ctx.fillStyle = g.trapped > 0 ? '#fca5a5' : '#ef4444';
        ctx.fillRect(g.x - 8, g.y + 4, 16, 24);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(g.x - 5, g.y + 8, 4, 4);
        ctx.fillRect(g.x + 1, g.y + 8, 4, 4);
      });

      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(st.p.x - 8, st.p.y + 6, 16, 22);
      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(st.p.x - 6, st.p.y + 2, 12, 8);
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
          <button className="touch-btn" onPointerDown={() => setTouch('touchUp', true)} onPointerUp={() => setTouch('touchUp', false)} onPointerLeave={() => setTouch('touchUp', false)}>UP</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchDown', true)} onPointerUp={() => setTouch('touchDown', false)} onPointerLeave={() => setTouch('touchDown', false)}>DN</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>RIGHT</button>
          <button className="touch-btn" onPointerDown={dig}>DIG</button>
        </div>
      </div>
    </div>
  );
}
