import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 460;
const H = 420;
const ROW_H = 38;
const COLS = 11;
const COL_W = W / COLS;

function makeRow(idx) {
  if (idx <= 2) return { idx, type: 'grass', items: [] };
  const r = Math.random();
  if (r < 0.22) return { idx, type: 'grass', trees: [Math.floor(Math.random() * COLS), Math.floor(Math.random() * COLS)] };
  const dir = Math.random() < 0.5 ? 1 : -1;
  const speed = (1.1 + Math.min(2.2, idx * 0.03)) * dir;
  if (r < 0.48) {
    // River with logs
    const logs = [];
    for (let x = 20; x < W; x += 155) {
      logs.push({ x, w: 86 });
    }
    return { idx, type: 'river', speed: speed * 0.8, items: logs };
  }
  // Road with colorful vehicles
  const cars = [];
  const colors = ['#ef4444', '#38bdf8', '#facc15', '#a855f7', '#fb923c'];
  const gap = 140 + Math.random() * 50;
  for (let x = 10; x < W; x += gap) {
    cars.push({ x, w: Math.random() < 0.35 ? 64 : 42, color: colors[Math.floor(Math.random() * colors.length)] });
  }
  return { idx, type: 'road', speed, items: cars };
}

export function CrossyHopGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    px: Math.floor(COLS / 2) * COL_W + COL_W / 2,
    rowIdx: 1,
    maxRow: 1,
    hopAnim: 0,
    rows: Array.from({ length: 16 }, (_, i) => makeRow(i)),
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  const hop = (dx, dy) => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    const nx = Math.max(COL_W / 2, Math.min(W - COL_W / 2, st.px + dx * COL_W));
    const ny = Math.max(0, st.rowIdx + dy);
    const targetRow = st.rows.find((r) => r.idx === ny);
    if (targetRow?.type === 'grass' && targetRow.trees) {
      const col = Math.floor(nx / COL_W);
      if (targetRow.trees.includes(col)) return;
    }
    st.px = nx;
    st.rowIdx = ny;
    st.hopAnim = 8;
    sound.play('jump');

    if (st.rowIdx > st.maxRow) {
      st.maxRow = st.rowIdx;
      st.score = (st.maxRow - 1) * 10;
      setScore(st.score);
      setHudInfo({ level: Math.floor(st.score / 150) + 1 });
    }

    while (st.rows[st.rows.length - 1].idx < st.rowIdx + 14) {
      st.rows.push(makeRow(st.rows[st.rows.length - 1].idx + 1));
    }
    st.rows = st.rows.filter((r) => r.idx >= st.rowIdx - 4);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); hop(0, 1); }
      else if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); hop(0, -1); }
      else if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); hop(-1, 0); }
      else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); hop(1, 0); }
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
        if (st.hopAnim > 0) st.hopAnim = Math.max(0, st.hopAnim - dt);
        for (const r of st.rows) {
          if (r.type === 'road' || r.type === 'river') {
            for (const it of r.items) {
              it.x += r.speed * dt;
              if (r.speed > 0 && it.x > W + 20) it.x = -it.w - 20;
              if (r.speed < 0 && it.x + it.w < -20) it.x = W + 20;
            }
          }
        }

        const curRow = st.rows.find((r) => r.idx === st.rowIdx);
        if (curRow?.type === 'road') {
          const hit = curRow.items.some((c) => st.px + 10 > c.x && st.px - 10 < c.x + c.w);
          if (hit) {
            st.ended = true;
            st.fx.burst(st.px, H - 100, '#ef4444', 18);
            sound.play('hit');
            onGameOver(st.score, 'Flattened in traffic!');
            return;
          }
        } else if (curRow?.type === 'river') {
          const log = curRow.items.find((l) => st.px + 6 > l.x && st.px - 6 < l.x + l.w);
          if (!log) {
            st.ended = true;
            st.fx.burst(st.px, H - 100, '#38bdf8', 18);
            sound.play('hit');
            onGameOver(st.score, 'Splash! Hop onto floating logs to cross rivers.');
            return;
          }
          st.px = Math.max(12, Math.min(W - 12, st.px + curRow.speed * dt));
        }
      }

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);

      const camRow = st.rowIdx - 2;
      for (const r of st.rows) {
        const y = H - (r.idx - camRow) * ROW_H - ROW_H;
        if (y > H || y + ROW_H < 0) continue;

        if (r.type === 'grass') {
          ctx.fillStyle = r.idx % 2 === 0 ? '#22c55e' : '#16a34a';
          ctx.fillRect(0, y, W, ROW_H);
          r.trees?.forEach((col) => {
            const tx = col * COL_W + COL_W / 2;
            ctx.fillStyle = '#78350f';
            ctx.fillRect(tx - 4, y + 18, 8, 14);
            ctx.fillStyle = '#15803d';
            ctx.fillRect(tx - 12, y + 4, 24, 16);
          });
        } else if (r.type === 'river') {
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(0, y, W, ROW_H);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(0, y + 4, W, 3);
          r.items.forEach((l) => {
            ctx.fillStyle = '#92400e';
            ctx.fillRect(l.x, y + 6, l.w, ROW_H - 12);
            ctx.fillStyle = '#b45309';
            ctx.fillRect(l.x + 4, y + 9, l.w - 8, 6);
          });
        } else {
          ctx.fillStyle = '#334155';
          ctx.fillRect(0, y, W, ROW_H);
          ctx.fillStyle = '#94a3b8';
          for (let lx = 0; lx < W; lx += 32) ctx.fillRect(lx, y + ROW_H / 2 - 1, 16, 2);
          r.items.forEach((c) => {
            ctx.fillStyle = c.color;
            ctx.fillRect(c.x, y + 6, c.w, ROW_H - 12);
            ctx.fillStyle = '#e0f2fe';
            ctx.fillRect(c.x + (r.speed > 0 ? c.w - 12 : 4), y + 9, 8, ROW_H - 18);
          });
        }
      }

      // Pixel Frog / Chick hero
      const py = H - (st.rowIdx - camRow) * ROW_H - ROW_H / 2 - Math.sin((st.hopAnim / 8) * Math.PI) * 8;
      ctx.fillStyle = '#facc15';
      ctx.fillRect(st.px - 10, py - 10, 20, 20);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(st.px - 4, py - 13, 8, 4); // crest
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(st.px - 6, py - 6, 4, 4);
      ctx.fillRect(st.px + 2, py - 6, 4, 4);

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={() => hop(0, 1)} />
      <div className="touch-pad">
        <button className="touch-btn" onPointerDown={() => hop(0, 1)}>HOP UP</button>
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => hop(-1, 0)}>LEFT</button>
          <button className="touch-btn" onPointerDown={() => hop(0, -1)}>BACK</button>
          <button className="touch-btn" onPointerDown={() => hop(1, 0)}>RIGHT</button>
        </div>
      </div>
    </div>
  );
}
