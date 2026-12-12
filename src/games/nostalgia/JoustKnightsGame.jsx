import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 540;
const H = 360;

function spawnBuzzards(wave) {
  return Array.from({ length: 2 + wave }, (_, i) => ({
    x: 100 + i * 95,
    y: 70 + (i % 2) * 70,
    vx: (i % 2 === 0 ? 1.5 : -1.5) * (1 + wave * 0.1),
    vy: 0.4,
    alive: true,
  }));
}

export function JoustKnightsGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    p: { x: 140, y: 240, vx: 0, vy: 0, dir: 1 },
    enemies: spawnBuzzards(1),
    wave: 1,
    lives: 3,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 3, level: 1 });
  }, [setHudInfo]);

  const flap = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    st.p.vy = -5.1;
    sound.play('jump');
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if ((e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') && !paused) {
        e.preventDefault();
        flap();
      }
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

      const p = st.p;
      if (!paused) {
        if (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft) { p.vx = Math.max(-4.0, p.vx - 0.3 * dt); p.dir = -1; }
        if (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight) { p.vx = Math.min(4.0, p.vx + 0.3 * dt); p.dir = 1; }
        p.vx *= Math.pow(0.97, dt);
        p.vy = Math.min(6, p.vy + 0.19 * dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (p.x < 0) p.x = W;
        if (p.x > W) p.x = 0;
        if (p.y < 24) { p.y = 24; p.vy = 1; }

        if (p.y > H - 28) {
          st.lives -= 1;
          setHudInfo({ lives: st.lives, level: st.wave });
          sound.play('hit');
          if (st.lives <= 0) {
            st.ended = true;
            onGameOver(st.score, 'Fell into the lava pit!');
            return;
          }
          p.x = W / 2; p.y = 140; p.vx = 0; p.vy = 0;
        }

        // Platforms
        const plats = [{ x: 180, y: 205, w: 180 }, { x: 40, y: 268, w: 130 }, { x: 370, y: 268, w: 130 }];
        plats.forEach((pl) => {
          if (p.vy > 0 && p.x > pl.x && p.x < pl.x + pl.w && p.y + 14 >= pl.y && p.y + 14 <= pl.y + 14) {
            p.y = pl.y - 14;
            p.vy = 0;
          }
        });

        st.enemies.forEach((e) => {
          if (!e.alive) return;
          e.x += e.vx * dt;
          e.y += Math.sin(e.x * 0.025) * 1.1 * dt;
          if (e.x < 0) e.x = W;
          if (e.x > W) e.x = 0;

          if (Math.hypot(p.x - e.x, p.y - e.y) < 24) {
            if (p.y <= e.y + 2) {
              e.alive = false;
              p.vy = -3.8;
              st.score += 150;
              setScore(st.score);
              st.fx.burst(e.x, e.y, '#facc15', 16);
              sound.play('score');
            } else {
              st.lives -= 1;
              setHudInfo({ lives: st.lives, level: st.wave });
              p.vy = 2.5;
              st.fx.burst(p.x, p.y, '#ef4444', 16);
              sound.play('hit');
              if (st.lives <= 0) {
                st.ended = true;
                onGameOver(st.score, 'Unhorsed by a higher buzzard knight!');
              }
            }
          }
        });

        if (st.enemies.every((e) => !e.alive)) {
          st.wave += 1;
          st.enemies = spawnBuzzards(st.wave);
          setHudInfo({ lives: st.lives, level: st.wave });
          sound.play('levelUp');
        }
      }

      ctx.fillStyle = '#0f0720';
      ctx.fillRect(0, 0, W, H);
      // Lava pit
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(0, H - 24, W, 24);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, H - 24, W, 4);

      // Platforms
      [{ x: 180, y: 205, w: 180 }, { x: 40, y: 268, w: 130 }, { x: 370, y: 268, w: 130 }].forEach((pl) => {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(pl.x, pl.y, pl.w, 12);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(pl.x, pl.y, pl.w, 4);
      });

      const drawKnight = (x, y, dir, armor, mount) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(dir, 1);
        ctx.fillStyle = mount;
        ctx.fillRect(-10, 0, 20, 10);
        ctx.fillStyle = armor;
        ctx.fillRect(-6, -12, 12, 12);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(4, -7, 16, 3); // lance!
        ctx.restore();
      };

      st.enemies.forEach((e) => { if (e.alive) drawKnight(e.x, e.y, Math.sign(e.vx) || 1, '#a855f7', '#475569'); });
      drawKnight(p.x, p.y, p.dir, '#facc15', '#f8fafc');
      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  const setTouch = (k, v) => { keysRef.current[k] = v; };

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={flap} />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => setTouch('touchLeft', true)} onPointerUp={() => setTouch('touchLeft', false)} onPointerLeave={() => setTouch('touchLeft', false)}>LEFT</button>
          <button className="touch-btn wide" onPointerDown={flap}>FLAP (SPACE)</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>RIGHT</button>
        </div>
      </div>
    </div>
  );
}
