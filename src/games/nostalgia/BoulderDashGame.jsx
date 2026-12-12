import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';
import { drawSprite, SPRITES, PALETTE } from '../../utils/pixelDraw';

const COLS = 15;
const ROWS = 11;
const TILE = 32;
const W = COLS * TILE;
const H = ROWS * TILE;

// 0=empty, 1=dirt, 2=wall, 3=boulder, 4=gem
function makeCave(level) {
  const grid = Array.from({ length: ROWS }, (_, r) =>
    Array.from({ length: COLS }, (_, c) => {
      if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1) return 2;
      if (r === 1 && c === 1) return 0;
      const rnd = Math.random();
      if (rnd < 0.14) return 4;
      if (rnd < 0.28) return 3;
      return 1;
    })
  );
  grid[1][2] = 1; grid[2][1] = 1;
  return { grid, px: 1, py: 1, level };
}

export function BoulderDashGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    ...makeCave(1),
    tick: 0,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  const move = (dx, dy) => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    const nx = st.px + dx;
    const ny = st.py + dy;
    const cell = st.grid[ny]?.[nx];
    if (cell === undefined || cell === 2) return;
    if (cell === 3) {
      if (dx !== 0 && st.grid[ny][nx + dx] === 0) {
        st.grid[ny][nx + dx] = 3;
        st.grid[ny][nx] = 0;
      } else {
        return;
      }
    }
    if (cell === 4) {
      st.score += 50;
      setScore(st.score);
      st.fx.burst(nx * TILE + TILE / 2, ny * TILE + TILE / 2, '#38bdf8', 12);
      sound.play('collect');
    } else {
      sound.play('click');
    }
    st.grid[ny][nx] = 0;
    st.px = nx;
    st.py = ny;

    if (!st.grid.flat().includes(4)) {
      const nextLvl = st.level + 1;
      const next = makeCave(nextLvl);
      st.grid = next.grid;
      st.px = 1; st.py = 1;
      st.level = nextLvl;
      st.score += 200;
      setScore(st.score);
      setHudInfo({ level: nextLvl });
      sound.play('levelUp');
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); move(-1, 0); }
      else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); move(1, 0); }
      else if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); move(0, -1); }
      else if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); move(0, 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        st.tick += dt;
        if (st.tick >= 18) {
          st.tick = 0;
          for (let r = ROWS - 2; r >= 1; r--) {
            for (let c = 1; c < COLS - 1; c++) {
              if (st.grid[r][c] === 3 && st.grid[r + 1][c] === 0) {
                if (st.px === c && st.py === r + 1) {
                  st.ended = true;
                  st.fx.burst(c * TILE + 16, (r + 1) * TILE + 16, '#ef4444', 18);
                  sound.play('hit');
                  onGameOver(st.score, 'Crushed by a falling boulder!');
                  return;
                }
                st.grid[r + 1][c] = 3;
                st.grid[r][c] = 0;
              }
            }
          }
        }
      }

      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, W, H);
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const v = st.grid[r][c];
          const x = c * TILE;
          const y = r * TILE;
          if (v === 2) {
            ctx.fillStyle = '#475569';
            ctx.fillRect(x, y, TILE, TILE);
            ctx.strokeStyle = '#1e293b';
            ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
          } else if (v === 1) {
            ctx.fillStyle = '#78350f';
            ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
          } else if (v === 3) {
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath(); ctx.arc(x + 16, y + 16, 13, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath(); ctx.arc(x + 12, y + 12, 5, 0, Math.PI * 2); ctx.fill();
          } else if (v === 4) {
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.moveTo(x + 16, y + 4); ctx.lineTo(x + 26, y + 16); ctx.lineTo(x + 16, y + 28); ctx.lineTo(x + 6, y + 16);
            ctx.closePath(); ctx.fill();
          }
        }
      }

      // Rockford Miner Hero Sprite
      const px = st.px * TILE;
      const py = st.py * TILE;
      drawSprite(ctx, SPRITES.hero, { ...PALETTE, R: '#facc15', B: '#22c55e' }, px + 16, py + 16, 2.3);
      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <button className="touch-btn" onPointerDown={() => move(0, -1)}>UP</button>
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => move(-1, 0)}>LEFT</button>
          <button className="touch-btn" onPointerDown={() => move(0, 1)}>DOWN</button>
          <button className="touch-btn" onPointerDown={() => move(1, 0)}>RIGHT</button>
        </div>
      </div>
    </div>
  );
}
