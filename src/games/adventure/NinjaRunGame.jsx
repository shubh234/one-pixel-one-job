import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';
import { drawSprite, SPRITES, PALETTE } from '../../utils/pixelDraw';

const W = 560;
const H = 320;
const GROUND = 266;

export function NinjaRunGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    py: GROUND - 26,
    vy: 0,
    jumpsLeft: 2,
    shurikens: [],
    enemies: [],
    scroll: 0,
    spawnT: 30,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  const jump = () => {
    const st = stateRef.current;
    if (paused || st.ended || st.jumpsLeft <= 0) return;
    st.vy = -8.8;
    st.jumpsLeft -= 1;
    sound.play('jump');
  };

  const throwStar = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    st.shurikens.push({ x: 108, y: st.py + 10 });
    sound.play('shoot');
  };

  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); jump(); }
      else if (e.code === 'Space') { e.preventDefault(); throwStar(); }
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

      const speed = Math.min(7.2, 4.0 + st.score / 450);
      if (!paused) {
        st.scroll += speed * dt;
        st.vy += 0.44 * dt;
        st.py += st.vy * dt;
        if (st.py >= GROUND - 26) {
          st.py = GROUND - 26;
          st.vy = 0;
          st.jumpsLeft = 2;
        }

        st.spawnT -= dt;
        if (st.spawnT <= 0) {
          st.spawnT = 36 + Math.random() * 26;
          st.enemies.push({ x: W + 20, y: GROUND - (Math.random() < 0.35 ? 64 : 26), alive: true });
        }

        st.shurikens = st.shurikens.filter((sh) => {
          sh.x += 9 * dt;
          for (const e of st.enemies) {
            if (e.alive && Math.abs(sh.x - e.x) < 16 && Math.abs(sh.y - (e.y + 12)) < 18) {
              e.alive = false;
              st.score += 50;
              setScore(Math.floor(st.score));
              st.fx.burst(e.x, e.y + 12, '#facc15', 14);
              sound.play('score');
              return false;
            }
          }
          return sh.x < W + 20;
        });

        st.enemies = st.enemies.filter((e) => {
          if (!e.alive) return false;
          e.x -= speed * dt;
          if (Math.abs(90 - e.x) < 18 && Math.abs(st.py - e.y) < 22) {
            st.ended = true;
            st.fx.burst(90, st.py + 12, '#ef4444', 18);
            sound.play('hit');
            onGameOver(Math.floor(st.score), 'Tagged by a shadow ninja!');
          }
          return e.x > -30;
        });

        st.score += 0.2 * dt;
        setScore(Math.floor(st.score));
        setHudInfo({ level: Math.floor(st.score / 250) + 1 });
      }

      // Moonlit Pagoda Rooftop
      ctx.fillStyle = '#090d24';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(W - 85, 68, 28, 0, Math.PI * 2); ctx.fill();
      // Distant pagoda silhouettes
      ctx.fillStyle = '#1e1b4b';
      for (let bx = -((st.scroll * 0.25) % 160); bx < W + 160; bx += 160) {
        ctx.fillRect(bx + 20, GROUND - 56, 44, 56);
        ctx.fillRect(bx + 12, GROUND - 62, 60, 8);
      }
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(0, GROUND, W, 5);

      // Shadow Ninja enemies
      st.enemies.forEach((e) => {
        drawSprite(ctx, SPRITES.ninja, { ...PALETTE, R: '#a855f7', K: '#3b0764' }, e.x, e.y + 12, 2.2, true);
      });

      // Spinning 4-point Shurikens
      st.shurikens.forEach((sh) => {
        ctx.save();
        ctx.translate(sh.x, sh.y);
        ctx.rotate(st.scroll * 0.12);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(-6, -2, 12, 4);
        ctx.fillRect(-2, -6, 4, 12);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
      });

      // Ninja Hero with flowing red scarf
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(66, st.py + 6 + Math.sin(st.scroll * 0.2) * 2, 16, 4);
      drawSprite(ctx, SPRITES.ninja, PALETTE, 90, st.py + 13, 2.4);

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={jump} />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn wide" onPointerDown={jump}>JUMP / DOUBLE</button>
          <button className="touch-btn wide" onPointerDown={throwStar}>SHURIKEN (SPACE)</button>
        </div>
      </div>
    </div>
  );
}
