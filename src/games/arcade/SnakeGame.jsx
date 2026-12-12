import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { useSwipe } from '../../utils/useSwipe';
import { diffMult } from '../../utils/difficulty';
import { ParticleFX } from '../../utils/canvasFX';

const COLS = 22;
const ROWS = 18;
const CELL = 24;
const W = COLS * CELL;
const H = ROWS * CELL;

export function SnakeGame({ setScore, paused, onGameOver, setHudInfo, difficulty = 'normal' }) {
  const dm = diffMult(difficulty);
  const canvasRef = useRef(null);
  const stateRef = useRef({
    started: true,
    snake: [
      { x: 10, y: 9 },
      { x: 9, y: 9 },
      { x: 8, y: 9 },
    ],
    dir: { x: 1, y: 0 },
    queue: [],
    food: { x: 16, y: 9 },
    bonus: null, // { x, y, life, maxLife }
    score: 0,
    speed: 145 / dm,
    lastTick: 0,
    tickCount: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  const setDir = (dx, dy) => {
    const st = stateRef.current;
    if (st.ended) return;
    if (!st.started) {
      if (dx === -1 && dy === 0) return; // Don't reverse into initial body
      st.started = true;
    }
    const last = st.queue.length ? st.queue[st.queue.length - 1] : st.dir;
    if ((last.x === -dx && last.y === -dy) || (last.x === dx && last.y === dy)) return;
    if (st.queue.length < 2) st.queue.push({ x: dx, y: dy });
  };

  const swipe = useSwipe((dx, dy) => { if (!paused) setDir(dx, dy); });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      const map = {
        ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
        ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
        ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
        ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
      };
      const d = map[e.key];
      if (d) {
        e.preventDefault();
        setDir(d[0], d[1]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf;

    const freeCell = (snake, avoid) => {
      let fx, fy;
      let tries = 0;
      do {
        fx = Math.floor(Math.random() * COLS);
        fy = Math.floor(Math.random() * ROWS);
        tries++;
      } while (tries < 200 && (snake.some((s) => s.x === fx && s.y === fy) || (avoid && avoid.x === fx && avoid.y === fy)));
      return { x: fx, y: fy };
    };

    const loop = (ts) => {
      raf = requestAnimationFrame(loop);
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused && st.started && ts - st.lastTick >= st.speed) {
        st.lastTick = ts;
        st.tickCount += 1;
        if (st.queue.length) st.dir = st.queue.shift();

        const head = {
          x: st.snake[0].x + st.dir.x,
          y: st.snake[0].y + st.dir.y,
        };

        if (
          head.x < 0 ||
          head.x >= COLS ||
          head.y < 0 ||
          head.y >= ROWS ||
          st.snake.some((seg, i) => i < st.snake.length - 1 && seg.x === head.x && seg.y === head.y)
        ) {
          st.ended = true;
          sound.play('hit');
          onGameOver(st.score, 'Crashed into a wall or tail!');
          return;
        }

        const ateFood = head.x === st.food.x && head.y === st.food.y;
        const ateBonus = st.bonus && head.x === st.bonus.x && head.y === st.bonus.y;

        const nextSnake = [head, ...st.snake];
        if (!ateFood && !ateBonus) {
          nextSnake.pop();
        }
        if (ateFood) {
          st.score += 10;
          st.fx.burst(st.food.x * CELL + CELL / 2, st.food.y * CELL + CELL / 2, '#ef4444', 14);
          setScore(st.score);
          sound.play('collect');
          st.speed = Math.max(60, (145 - Math.floor(st.score / 50) * 6) / dm);
          setHudInfo({ level: Math.floor(st.score / 50) + 1 });
          st.food = freeCell(nextSnake, st.bonus);
          if (!st.bonus && st.score % 50 === 0) {
            const pos = freeCell(nextSnake, st.food);
            st.bonus = { ...pos, life: 45, maxLife: 45 };
          }
        }
        if (ateBonus) {
          st.score += 40;
          st.fx.burst(st.bonus.x * CELL + CELL / 2, st.bonus.y * CELL + CELL / 2, '#facc15', 18);
          setScore(st.score);
          sound.play('score');
          st.bonus = null;
        }
        if (st.bonus) {
          st.bonus.life -= 1;
          if (st.bonus.life <= 0) st.bonus = null;
        }
        st.snake = nextSnake;
      }

      // Draw retro checkerboard turf
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#112217' : '#152a1c';
          ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
        }
      }

      // Draw crisp apple
      const pulse = Math.sin(ts * 0.008) * 1.5;
      const ax = st.food.x * CELL + CELL / 2;
      const ay = st.food.y * CELL + CELL / 2;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(ax, ay + 1, 8 + pulse * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(ax - 4, ay - 4, 3, 3);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(ax + 1, ay - 10, 4, 3);

      // Draw timed golden bonus berry
      if (st.bonus) {
        const bx = st.bonus.x * CELL + CELL / 2;
        const by = st.bonus.y * CELL + CELL / 2;
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(bx, by, 9 + Math.sin(ts * 0.015) * 1.4, 0, Math.PI * 2);
        ctx.fill();
        // Countdown bar
        const pct = st.bonus.life / st.bonus.maxLife;
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(bx - 10, by - 15, 20, 3);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(bx - 10, by - 15, 20 * pct, 3);
      }

      // Draw snake body
      for (let i = st.snake.length - 1; i >= 0; i--) {
        const seg = st.snake[i];
        const sx = seg.x * CELL;
        const sy = seg.y * CELL;
        const isHead = i === 0;
        const isTail = i === st.snake.length - 1;
        const pad = isHead ? 1 : isTail ? 4 : 2;
        ctx.fillStyle = isHead ? '#4ade80' : i % 2 === 0 ? '#22c55e' : '#16a34a';
        ctx.fillRect(sx + pad, sy + pad, CELL - pad * 2, CELL - pad * 2);
        if (!isHead && !isTail) {
          ctx.fillStyle = '#86efac';
          ctx.fillRect(sx + 6, sy + 6, 4, 4);
        }
        if (isHead) {
          // Directional eyes & flickering tongue
          ctx.fillStyle = '#0f172a';
          const ex1 = st.dir.x === 0 ? sx + 5 : st.dir.x > 0 ? sx + 15 : sx + 4;
          const ey1 = st.dir.y === 0 ? sy + 5 : st.dir.y > 0 ? sy + 15 : sy + 4;
          const ex2 = st.dir.x === 0 ? sx + 14 : ex1;
          const ey2 = st.dir.y === 0 ? sy + 14 : ey1;
          ctx.fillRect(ex1, ey1, 4, 4);
          ctx.fillRect(ex2, ey2, 4, 4);

          if (Math.floor(ts / 180) % 2 === 0) {
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(
              sx + CELL / 2 + st.dir.x * 12 - 2,
              sy + CELL / 2 + st.dir.y * 12 - 2,
              4 + Math.abs(st.dir.x) * 4,
              4 + Math.abs(st.dir.y) * 4
            );
          }
        }
      }

      if (false && !st.started) {
        ctx.fillStyle = 'rgba(15,23,42,0.78)';
        ctx.fillRect(W / 2 - 135, H / 2 - 34, 270, 68);
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 2;
        ctx.strokeRect(W / 2 - 135, H / 2 - 34, 270, 68);
        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 16px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SNAKE READY', W / 2, H / 2 - 6);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 12px "Courier New", monospace';
        ctx.fillText('PRESS ANY ARROW / WASD TO START', W / 2, H / 2 + 18);
        ctx.textAlign = 'left';
      }

      st.fx.updateAndDraw(ctx, 1);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" {...swipe} />
      <div className="touch-pad">
        <button className="touch-btn" onPointerDown={() => setDir(0, -1)}>UP</button>
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => setDir(-1, 0)}>LEFT</button>
          <button className="touch-btn" onPointerDown={() => setDir(0, 1)}>DOWN</button>
          <button className="touch-btn" onPointerDown={() => setDir(1, 0)}>RIGHT</button>
        </div>
      </div>
    </div>
  );
}
