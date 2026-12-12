import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';
import { drawSprite, SPRITES, PALETTE } from '../../utils/pixelDraw';

const W = 460;
const H = 400;

export function PaperboyGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    px: 240,
    scroll: 0,
    houses: [{ y: 60, delivered: false }, { y: 220, delivered: false }],
    hazards: [{ x: 260, y: -40, type: 'cone' }],
    papers: [],
    lives: 3,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 3, level: 1 });
  }, [setHudInfo]);

  const toss = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    st.papers.push({ x: st.px - 10, y: H - 62, vx: -7.5, vy: -1 });
    sound.play('shoot');
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if (e.code === 'Space' && !paused) { e.preventDefault(); toss(); }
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

      const speed = Math.min(5.2, 2.8 + st.score / 500);
      if (!paused) {
        st.scroll += speed * dt;
        if (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft) st.px = Math.max(150, st.px - 4 * dt);
        if (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight) st.px = Math.min(W - 36, st.px + 4 * dt);

        st.houses.forEach((h) => {
          h.y += speed * dt;
          if (h.y > H + 40) { h.y = -110; h.delivered = false; }
        });

        st.hazards.forEach((hz) => {
          hz.y += (speed + (hz.type === 'car' ? 1.4 : 0)) * dt;
          if (hz.y > H + 30) {
            hz.y = -40 - Math.random() * 120;
            hz.x = 165 + Math.random() * (W - 210);
            hz.type = Math.random() < 0.45 ? 'car' : 'cone';
          }
          if (Math.abs(hz.x - st.px) < 20 && Math.abs(hz.y - (H - 60)) < 24) {
            st.lives -= 1;
            hz.y = -80;
            setHudInfo({ lives: st.lives, level: Math.floor(st.score / 300) + 1 });
            st.fx.burst(st.px, H - 60, '#ef4444', 16);
            sound.play('hit');
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, 'Crashed your delivery bike!');
            }
          }
        });

        st.papers = st.papers.filter((p) => {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          for (const h of st.houses) {
            if (!h.delivered && p.x < 120 && Math.abs(p.y - (h.y + 40)) < 38) {
              h.delivered = true;
              st.score += 100;
              setScore(st.score);
              setHudInfo({ lives: st.lives, level: Math.floor(st.score / 300) + 1 });
              st.fx.burst(98, h.y + 40, '#facc15', 14);
              sound.play('score');
              return false;
            }
          }
          return p.x > -20;
        });
      }

      ctx.fillStyle = '#16a34a';
      ctx.fillRect(0, 0, 118, H);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(118, 0, 24, H);
      ctx.fillStyle = '#334155';
      ctx.fillRect(142, 0, W - 142, H);
      ctx.fillStyle = '#facc15';
      for (let y = -((st.scroll) % 40); y < H; y += 40) ctx.fillRect(W / 2 + 65, y, 4, 20);

      // Houses with pitched roofs, windows, and mailboxes
      st.houses.forEach((h) => {
        ctx.fillStyle = h.delivered ? '#4ade80' : '#f97316';
        ctx.fillRect(14, h.y + 12, 82, 64);
        ctx.fillStyle = '#7c2d12';
        ctx.beginPath();
        ctx.moveTo(10, h.y + 14);
        ctx.lineTo(55, h.y - 6);
        ctx.lineTo(100, h.y + 14);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(28, h.y + 26, 18, 16);
        ctx.fillRect(62, h.y + 26, 18, 16);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(46, h.y + 48, 18, 28);
        ctx.fillStyle = h.delivered ? '#22c55e' : '#b45309';
        ctx.fillRect(102, h.y + 32, 16, 14);
      });

      // Cars & Cones
      st.hazards.forEach((hz) => {
        if (hz.type === 'car') {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(hz.x - 17, hz.y - 16, 4, 10);
          ctx.fillRect(hz.x + 13, hz.y - 16, 4, 10);
          ctx.fillRect(hz.x - 17, hz.y + 6, 4, 10);
          ctx.fillRect(hz.x + 13, hz.y + 6, 4, 10);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(hz.x - 14, hz.y - 20, 28, 40);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(hz.x - 10, hz.y - 8, 20, 14);
        } else {
          ctx.fillStyle = '#f97316';
          ctx.beginPath(); ctx.moveTo(hz.x, hz.y - 12); ctx.lineTo(hz.x + 10, hz.y + 10); ctx.lineTo(hz.x - 10, hz.y + 10); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(hz.x - 5, hz.y, 10, 4);
        }
      });

      ctx.fillStyle = '#f8fafc';
      st.papers.forEach((p) => {
        ctx.fillRect(p.x - 6, p.y - 3, 12, 6);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(p.x - 4, p.y - 1, 8, 2);
        ctx.fillStyle = '#f8fafc';
      });

      // Paperboy Cyclist Sprite
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(st.px - 2, H - 84, 4, 28);
      drawSprite(ctx, SPRITES.hero, PALETTE, st.px, H - 68, 2.2);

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
          <button className="touch-btn wide" onPointerDown={toss}>TOSS PAPER (SPACE)</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>RIGHT</button>
        </div>
      </div>
    </div>
  );
}
