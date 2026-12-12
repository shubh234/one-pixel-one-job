import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { drawClouds, drawSkyBackdrop, ParticleFX } from '../../utils/canvasFX';
import { drawSprite, SPRITES, PALETTE } from '../../utils/pixelDraw';

const W = 500;
const H = 360;

export function DuckHuntGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    ducks: [],
    falling: [],
    popups: [],
    dog: { x: W / 2, y: H - 54, timer: 45, mode: 'sniff' },
    mouse: { x: W / 2, y: H / 2 },
    spawnT: 25,
    shots: 3,
    escaped: 0,
    wing: 0,
    flash: 0,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 5, level: 1 });
  }, [setHudInfo]);

  const onMove = (e) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    stateRef.current.mouse = {
      x: Math.max(0, Math.min(W, ((e.clientX - rect.left) / rect.width) * W)),
      y: Math.max(0, Math.min(H, ((e.clientY - rect.top) / rect.height) * H)),
    };
  };

  useEffect(() => {
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  const shootAt = (e) => {
    const st = stateRef.current;
    if (paused || st.ended || st.shots <= 0) return;
    onMove(e);
    const { x, y } = st.mouse;
    st.shots -= 1;
    st.flash = 4;
    sound.play('shoot');

    let hitAny = false;
    st.ducks = st.ducks.filter((d) => {
      if (Math.hypot(d.x - x, d.y - y) < 26) {
        hitAny = true;
        const pts = d.fast ? 200 : 100;
        st.score += pts;
        setScore(st.score);
        setHudInfo({ lives: 5 - st.escaped, level: Math.floor(st.score / 500) + 1 });
        st.popups.push({ x: d.x, y: d.y - 12, text: `+${pts}`, life: 32 });
        st.falling.push({ x: d.x, y: d.y, vy: 1.5, fast: d.fast, spin: 0 });
        st.fx.burst(d.x, d.y, '#fde047', 14);
        sound.play('score');
        return false;
      }
      return true;
    });
    if (!hitAny) st.fx.burst(x, y, '#ffffff', 5);
    if (st.ducks.length === 0) st.shots = 3;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        if (st.flash > 0) st.flash -= dt;
        if (st.dog.timer > 0) st.dog.timer -= dt;
        st.wing += 0.35 * dt;
        st.spawnT -= dt;

        if (st.spawnT <= 0 && st.ducks.length < 2) {
          st.shots = 3;
          st.spawnT = Math.max(32, 68 - st.score / 80);
          const fast = Math.random() < 0.32;
          const fromL = Math.random() < 0.5;
          st.ducks.push({
            x: fromL ? 28 : W - 28,
            y: H - 72,
            vx: (fromL ? 1 : -1) * (fast ? 3.2 : 1.9 + Math.min(1.4, st.score / 1000)),
            vy: -(1.2 + Math.random() * 1.1),
            fast,
          });
        }

        st.ducks = st.ducks.filter((d) => {
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          if (d.x < 20 || d.x > W - 20) d.vx *= -1;
          if (d.y < -20) {
            st.escaped += 1;
            st.dog = { x: Math.min(W - 60, Math.max(60, d.x)), y: H - 54, timer: 42, mode: 'laugh' };
            setHudInfo({ lives: Math.max(0, 5 - st.escaped), level: Math.floor(st.score / 500) + 1 });
            sound.play('hit');
            if (st.escaped >= 5) {
              st.ended = true;
              onGameOver(st.score, '5 ducks flew away!');
            }
            return false;
          }
          return true;
        });

        st.falling = st.falling.filter((f) => {
          f.vy = Math.min(6.5, f.vy + 0.25 * dt);
          f.y += f.vy * dt;
          f.spin += 0.28 * dt;
          if (f.y >= H - 54) {
            st.dog = { x: f.x, y: H - 54, timer: 36, mode: 'hold' };
            st.shots = 3;
            return false;
          }
          return true;
        });
      }

      if (st.flash > 2) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);
        return;
      }

      drawSkyBackdrop(ctx, W, H, '#0284c7', '#7dd3fc');
      drawClouds(ctx, W, 14);

      // Pixel-art flying ducks
      st.ducks.forEach((d) => {
        const pal = d.fast ? { ...PALETTE, G: '#ef4444' } : PALETTE;
        drawSprite(ctx, SPRITES.duck, pal, d.x, d.y, 3, d.vx < 0, Math.sin(st.wing) * 0.08);
      });

      // Shot ducks spiralling down
      st.falling.forEach((f) => {
        const pal = f.fast ? { ...PALETTE, G: '#ef4444' } : PALETTE;
        drawSprite(ctx, SPRITES.duck, pal, f.x, f.y, 3, false, f.spin);
      });

      // Hunting dog peeking above grass
      if (st.dog.timer > 0) {
        const dx = Math.round(st.dog.x);
        const dy = Math.round(st.dog.y - 16);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(dx - 12, dy, 24, 18);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(dx - 16, dy + 2, 6, 12);
        ctx.fillRect(dx + 10, dy + 2, 6, 12);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(dx - 8, dy + 8, 16, 8);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(dx - 6, dy + 4, 3, 3);
        ctx.fillRect(dx + 3, dy + 4, 3, 3);
        ctx.fillRect(dx - 2, dy + 9, 4, 3);
      }

      // Foreground grass & bushes
      ctx.fillStyle = '#15803d';
      ctx.fillRect(0, H - 54, W, 54);
      ctx.fillStyle = '#22c55e';
      for (let x = 0; x < W; x += 24) {
        ctx.beginPath(); ctx.arc(x + 12, H - 54, 14, Math.PI, 0); ctx.fill();
      }

      // Shot shells HUD
      ctx.fillStyle = 'rgba(15,23,42,0.78)';
      ctx.fillRect(10, H - 36, 94, 24);
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 11px monospace';
      ctx.fillText('SHOT', 16, H - 20);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i < st.shots ? '#ef4444' : '#334155';
        ctx.fillRect(54 + i * 14, H - 30, 8, 13);
      }

      // Crosshair reticle
      const mx = Math.round(st.mouse.x);
      const my = Math.round(st.mouse.y);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(mx, my, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mx - 16, my); ctx.lineTo(mx + 16, my); ctx.moveTo(mx, my - 16); ctx.lineTo(mx, my + 16); ctx.stroke();

      st.fx.updateAndDraw(ctx, dt);
      st.popups = st.popups.filter((pop) => {
        pop.y -= 0.7 * dt;
        pop.life -= dt;
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 13px "Courier New", monospace';
        ctx.fillText(pop.text, pop.x, pop.y);
        return pop.life > 0;
      });
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerMove={onMove} onPointerDown={shootAt} style={{ cursor: 'crosshair' }} />
    </div>
  );
}
