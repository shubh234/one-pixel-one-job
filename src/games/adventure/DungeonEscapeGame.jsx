import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const COLS = 13;
const ROWS = 11;
const TILE = 32;
const W = COLS * TILE;
const H = ROWS * TILE;

function makeFloor(level) {
  const walls = new Set();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1) walls.add(`${r},${c}`);
      else if (r % 2 === 0 && c % 2 === 0 && Math.random() < 0.65) walls.add(`${r},${c}`);
    }
  }
  const slimes = Array.from({ length: 2 + level }, (_, i) => ({
    x: (COLS - 2) * TILE + 16,
    y: (2 + i * 2) * TILE + 16,
    vx: (i % 2 === 0 ? -1.4 : 1.4),
    alive: true,
  }));
  return { walls, slimes, keyTaken: false, keyPos: { r: 1, c: COLS - 2 }, exitPos: { r: ROWS - 2, c: COLS - 2 }, level };
}

export function DungeonEscapeGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    ...makeFloor(1),
    px: 1,
    py: 1,
    slash: 0,
    lives: 3,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 3, level: 1 });
  }, [setHudInfo]);

  const attack = () => {
    const st = stateRef.current;
    if (paused || st.ended || st.slash > 0) return;
    st.slash = 12;
    sound.play('shoot');
    const px = st.px * TILE + 16;
    const py = st.py * TILE + 16;
    st.slimes.forEach((s) => {
      if (s.alive && Math.hypot(s.x - px, s.y - py) < 42) {
        s.alive = false;
        st.score += 100;
        setScore(st.score);
        st.fx.burst(s.x, s.y, '#4ade80', 14);
        sound.play('score');
      }
    });
  };

  const move = (dx, dy) => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    const nx = st.px + dx;
    const ny = st.py + dy;
    if (st.walls.has(`${ny},${nx}`)) return;
    st.px = nx;
    st.py = ny;
    sound.play('click');

    if (!st.keyTaken && nx === st.keyPos.c && ny === st.keyPos.r) {
      st.keyTaken = true;
      st.score += 150;
      setScore(st.score);
      st.fx.burst(nx * TILE + 16, ny * TILE + 16, '#facc15', 14);
      sound.play('collect');
    }

    if (st.keyTaken && nx === st.exitPos.c && ny === st.exitPos.r) {
      const nextLvl = st.level + 1;
      const next = makeFloor(nextLvl);
      st.walls = next.walls;
      st.slimes = next.slimes;
      st.keyTaken = false;
      st.level = nextLvl;
      st.px = 1; st.py = 1;
      st.score += 250;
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
      else if (e.code === 'Space') { e.preventDefault(); attack(); }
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
        if (st.slash > 0) st.slash = Math.max(0, st.slash - dt);
        const px = st.px * TILE + 16;
        const py = st.py * TILE + 16;
        st.slimes.forEach((s) => {
          if (!s.alive) return;
          s.x += s.vx * dt;
          if (st.walls.has(`${Math.floor(s.y / TILE)},${Math.floor(s.x / TILE)}`)) {
            s.vx *= -1;
            s.x += s.vx * 2 * dt;
          }
          if (Math.hypot(s.x - px, s.y - py) < 18) {
            st.lives -= 1;
            setHudInfo({ lives: st.lives, level: st.level });
            sound.play('hit');
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, 'Defeated in the dungeon!');
              return;
            }
            st.px = 1; st.py = 1;
          }
        });
      }

      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, W, H);
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          ctx.fillStyle = st.walls.has(`${r},${c}`) ? '#334155' : '#1e293b';
          ctx.fillRect(c * TILE + 1, r * TILE + 1, TILE - 2, TILE - 2);
        }
      }

      if (!st.keyTaken) {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(st.keyPos.c * TILE + 10, st.keyPos.r * TILE + 10, 12, 12);
      }

      ctx.fillStyle = st.keyTaken ? '#22c55e' : '#ef4444';
      ctx.fillRect(st.exitPos.c * TILE + 6, st.exitPos.r * TILE + 6, 20, 20);

      st.slimes.forEach((s) => {
        if (!s.alive) return;
        ctx.fillStyle = '#4ade80';
        ctx.beginPath(); ctx.arc(s.x, s.y, 10, Math.PI, 0); ctx.fill();
        ctx.fillRect(s.x - 10, s.y, 20, 8);
      });

      const px = st.px * TILE + 16;
      const py = st.py * TILE + 16;
      if (st.slash > 0) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(px, py, 28, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(px - 8, py - 8, 16, 16);
      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => move(-1, 0)}>LEFT</button>
          <button className="touch-btn" onPointerDown={() => move(0, -1)}>UP</button>
          <button className="touch-btn" onPointerDown={() => move(0, 1)}>DN</button>
          <button className="touch-btn" onPointerDown={() => move(1, 0)}>RIGHT</button>
          <button className="touch-btn" onPointerDown={attack}>SLASH</button>
        </div>
      </div>
    </div>
  );
}
