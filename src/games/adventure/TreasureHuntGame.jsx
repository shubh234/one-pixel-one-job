import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const COLS = 13;
const ROWS = 11;
const TILE = 32;
const W = COLS * TILE;
const H = ROWS * TILE;

function makeMap(level) {
  const walls = new Set();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1) walls.add(`${r},${c}`);
      else if (r % 2 === 0 && c % 2 === 0 && Math.random() < 0.7) walls.add(`${r},${c}`);
    }
  }
  const chests = [];
  for (let i = 0; i < 4 + level; i++) {
    const r = 1 + Math.floor(Math.random() * (ROWS - 2));
    const c = 1 + Math.floor(Math.random() * (COLS - 2));
    if (!walls.has(`${r},${c}`) && !(r === 1 && c === 1)) chests.push({ r, c, taken: false });
  }
  const guards = Array.from({ length: 1 + level }, (_, i) => ({
    x: (COLS - 2) * TILE + TILE / 2,
    y: (2 + i * 2) * TILE + TILE / 2,
    vx: i % 2 === 0 ? -1.4 : 1.4,
  }));
  return { walls, chests, guards, level };
}

export function TreasureHuntGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    ...makeMap(1),
    px: 1,
    py: 1,
    lives: 3,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 3, level: 1 });
  }, [setHudInfo]);

  const move = (dx, dy) => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    const nx = st.px + dx;
    const ny = st.py + dy;
    if (st.walls.has(`${ny},${nx}`)) return;
    st.px = nx;
    st.py = ny;
    sound.play('click');

    st.chests.forEach((ch) => {
      if (!ch.taken && ch.r === ny && ch.c === nx) {
        ch.taken = true;
        st.score += 75;
        setScore(st.score);
        st.fx.burst(nx * TILE + TILE / 2, ny * TILE + TILE / 2, '#facc15', 14);
        sound.play('collect');
      }
    });

    if (st.chests.every((ch) => ch.taken)) {
      const nextLvl = st.level + 1;
      const next = makeMap(nextLvl);
      st.walls = next.walls;
      st.chests = next.chests;
      st.guards = next.guards;
      st.level = nextLvl;
      st.px = 1; st.py = 1;
      st.score += 200;
      setScore(st.score);
      setHudInfo({ lives: st.lives, level: nextLvl });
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
        st.guards.forEach((g) => {
          g.x += g.vx * dt;
          const gc = Math.floor(g.x / TILE);
          const gr = Math.floor(g.y / TILE);
          if (st.walls.has(`${gr},${gc}`)) {
            g.vx *= -1;
            g.x += g.vx * 2 * dt;
          }
          if (Math.hypot(g.x - (st.px * TILE + TILE / 2), g.y - (st.py * TILE + TILE / 2)) < 18) {
            st.lives -= 1;
            setHudInfo({ lives: st.lives, level: st.level });
            sound.play('hit');
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, 'Caught by a temple skeleton!');
              return;
            }
            st.px = 1; st.py = 1;
          }
        });
      }

      ctx.fillStyle = '#14532d';
      ctx.fillRect(0, 0, W, H);
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const x = c * TILE;
          const y = r * TILE;
          if (st.walls.has(`${r},${c}`)) {
            ctx.fillStyle = '#475569';
            ctx.fillRect(x, y, TILE, TILE);
            ctx.strokeStyle = '#1e293b';
            ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
          } else {
            ctx.fillStyle = (r + c) % 2 === 0 ? '#166534' : '#15803d';
            ctx.fillRect(x, y, TILE, TILE);
          }
        }
      }

      // Treasure Chests
      st.chests.forEach((ch) => {
        if (ch.taken) return;
        const x = ch.c * TILE + 6;
        const y = ch.r * TILE + 8;
        ctx.fillStyle = '#b45309';
        ctx.fillRect(x, y, 20, 16);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(x, y + 6, 20, 4);
      });

      // Skeleton Guards
      st.guards.forEach((g) => {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.arc(g.x, g.y - 2, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(g.x - 4, g.y - 5, 3, 3);
        ctx.fillRect(g.x + 1, g.y - 5, 3, 3);
      });

      // Explorer Hero
      const px = st.px * TILE + TILE / 2;
      const py = st.py * TILE + TILE / 2;
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(px - 8, py - 4, 16, 14);
      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(px - 6, py - 12, 12, 8);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(px - 9, py - 14, 18, 4);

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
