import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 520;
const H = 380;
const FRUITS = [
  { name: 'watermelon', outer: '#16a34a', inner: '#ef4444', r: 22 },
  { name: 'orange', outer: '#f97316', inner: '#fdba74', r: 18 },
  { name: 'kiwi', outer: '#92400e', inner: '#84cc16', r: 16 },
  { name: 'plum', outer: '#7e22ce', inner: '#d8b4fe', r: 17 },
];

export function FruitSlicerGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    items: [],
    halves: [],
    slash: [],
    slicing: false,
    spawnT: 25,
    lives: 3,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 3, level: 1 });
  }, [setHudInfo]);

  const sliceAt = (x, y) => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    st.slash.push({ x, y, life: 12 });
    st.items = st.items.filter((it) => {
      if (Math.hypot(it.x - x, it.y - y) < it.r + 12) {
        if (it.bomb) {
          st.ended = true;
          st.fx.burst(it.x, it.y, '#ef4444', 28);
          sound.play('hit');
          onGameOver(st.score, 'Sliced a bomb! Watch out for black bombs.');
          return false;
        }
        st.score += 20;
        setScore(st.score);
        setHudInfo({ lives: st.lives, level: Math.floor(st.score / 200) + 1 });
        st.fx.burst(it.x, it.y, it.inner, 14);
        st.halves.push(
          { x: it.x - 6, y: it.y, vx: it.vx - 1.8, vy: it.vy - 1, r: it.r, inner: it.inner, outer: it.outer, side: -1 },
          { x: it.x + 6, y: it.y, vx: it.vx + 1.8, vy: it.vy - 1, r: it.r, inner: it.inner, outer: it.outer, side: 1 }
        );
        sound.play('score');
        return false;
      }
      return true;
    });
  };

  const toCanvas = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        st.spawnT -= dt;
        if (st.spawnT <= 0) {
          st.spawnT = Math.max(24, 52 - st.score / 30);
          const bomb = Math.random() < 0.18;
          const f = FRUITS[Math.floor(Math.random() * FRUITS.length)];
          st.items.push({
            x: 70 + Math.random() * (W - 140),
            y: H + 20,
            vx: (Math.random() - 0.5) * 2.8,
            vy: -(7.8 + Math.random() * 2.4),
            bomb,
            r: bomb ? 18 : f.r,
            outer: f.outer,
            inner: f.inner,
          });
        }

        st.items = st.items.filter((it) => {
          it.x += it.vx * dt;
          it.y += it.vy * dt;
          it.vy += 0.16 * dt;
          if (it.y > H + 35 && it.vy > 0) {
            if (!it.bomb) {
              st.lives -= 1;
              setHudInfo({ lives: st.lives, level: Math.floor(st.score / 200) + 1 });
              sound.play('hit');
              if (st.lives <= 0) {
                st.ended = true;
                onGameOver(st.score, 'Too many missed fruits!');
              }
            }
            return false;
          }
          return true;
        });

        st.halves = st.halves.filter((h) => {
          h.x += h.vx * dt;
          h.y += h.vy * dt;
          h.vy += 0.22 * dt;
          return h.y < H + 40;
        });
      }

      // Wooden dojo board backdrop
      ctx.fillStyle = '#451a03';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#78350f';
      for (let y = 0; y < H; y += 38) ctx.fillRect(0, y, W, 34);

      // Sliced halves
      st.halves.forEach((h) => {
        ctx.fillStyle = h.outer;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r, h.side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, h.side < 0 ? Math.PI * 1.5 : Math.PI * 0.5);
        ctx.fill();
        ctx.fillStyle = h.inner;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r - 4, h.side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, h.side < 0 ? Math.PI * 1.5 : Math.PI * 0.5);
        ctx.fill();
      });

      // Whole fruits & bombs
      st.items.forEach((it) => {
        if (it.bomb) {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(it.x - 4, it.y - 4, 8, 8);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(it.x - 2, it.y - it.r - 6, 4, 6);
        } else {
          ctx.fillStyle = it.outer;
          ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = it.inner;
          ctx.beginPath(); ctx.arc(it.x - 3, it.y - 3, it.r * 0.35, 0, Math.PI * 2); ctx.fill();
        }
      });

      // Katana slash trail
      st.slash = st.slash.filter((s) => { s.life -= dt; return s.life > 0; });
      if (st.slash.length > 1) {
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 4;
        ctx.beginPath();
        st.slash.forEach((s, i) => (i === 0 ? ctx.moveTo(s.x, s.y) : ctx.lineTo(s.x, s.y)));
        ctx.stroke();
      }

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  useEffect(() => {
    const onMove = (e) => {
      if (!stateRef.current.slicing || !canvasRef.current) return;
      const p = toCanvas(e);
      sliceAt(p.x, p.y);
    };
    const onUp = () => { stateRef.current.slicing = false; };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  return (
    <div className="game-stage-wrap">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="game-canvas"
        onPointerDown={(e) => { stateRef.current.slicing = true; const p = toCanvas(e); sliceAt(p.x, p.y); }}
      />
    </div>
  );
}
