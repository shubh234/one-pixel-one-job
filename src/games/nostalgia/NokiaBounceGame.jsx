import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { drawSkyBackdrop, ParticleFX } from '../../utils/canvasFX';

const W = 560;
const H = 320;
const GROUND = 278;

function makeStage(stage) {
  const rings = [
    { x: 240, y: 215, r: 22, taken: false },
    { x: 460, y: 170, r: 22, taken: false },
    { x: 700, y: 215, r: 22, taken: false },
    { x: 930, y: 155, r: 22, taken: false },
  ];
  const platforms = [
    { x: 180, y: 220, w: 90, h: 16 },
    { x: 390, y: 180, w: 110, h: 16 },
    { x: 630, y: 220, w: 110, h: 16 },
    { x: 860, y: 165, w: 120, h: 16 },
  ];
  const spikes = stage === 1
    ? [{ x: 320, y: GROUND - 16 }, { x: 565, y: GROUND - 16 }, { x: 790, y: GROUND - 16 }]
    : [{ x: 300, y: GROUND - 16 }, { x: 440, y: 180 - 16 }, { x: 565, y: GROUND - 16 }, { x: 790, y: GROUND - 16 }];
  return {
    stage,
    camX: 0,
    ball: { x: 64, y: GROUND - 16, vx: 0, vy: 0, r: 15, onGround: true, invuln: 0 },
    rings,
    platforms,
    spikes,
    exitX: 1080,
    lives: 3,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  };
}

export function NokiaBounceGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef(makeStage(1));

  useEffect(() => {
    setHudInfo({ lives: 3, level: 1 });
  }, [setHudInfo]);

  const jump = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    if (st.ball.onGround) {
      st.ball.vy = -9.4;
      st.ball.onGround = false;
      sound.play('jump');
    }
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if ((e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') && !paused) { e.preventDefault(); jump(); }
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

      const b = st.ball;
      if (!paused) {
        if (b.invuln > 0) b.invuln -= dt;
        const left = keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft;
        const right = keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight;
        if (left) b.vx = Math.max(-4.2, b.vx - 0.35 * dt);
        else if (right) b.vx = Math.min(4.2, b.vx + 0.35 * dt);
        else b.vx *= Math.pow(0.86, dt);

        b.x = Math.max(b.r, Math.min(st.exitX + 40, b.x + b.vx * dt));
        b.vy = Math.min(10, b.vy + 0.42 * dt);
        b.y += b.vy * dt;
        b.onGround = false;

        if (b.y + b.r >= GROUND) {
          b.y = GROUND - b.r;
          b.vy = Math.abs(b.vy) > 2.5 ? -Math.abs(b.vy) * 0.38 : 0;
          b.onGround = true;
        }

        st.platforms.forEach((pl) => {
          if (b.vy >= 0 && b.x + b.r * 0.6 > pl.x && b.x - b.r * 0.6 < pl.x + pl.w && b.y + b.r >= pl.y && b.y + b.r <= pl.y + 14) {
            b.y = pl.y - b.r;
            b.vy = 0;
            b.onGround = true;
          }
        });

        st.rings.forEach((rg) => {
          if (!rg.taken && Math.hypot(b.x - rg.x, b.y - rg.y) < rg.r + 6) {
            rg.taken = true;
            st.score += 100;
            setScore(st.score);
            st.fx.burst(rg.x, rg.y, '#facc15', 16);
            sound.play('collect');
          }
        });

        st.spikes.forEach((sp) => {
          if (b.invuln <= 0 && Math.abs(b.x - (sp.x + 10)) < 18 && Math.abs(b.y - (sp.y + 8)) < 18) {
            st.lives -= 1;
            b.invuln = 75;
            b.vy = -6.5;
            setHudInfo({ lives: st.lives, level: st.stage });
            st.fx.burst(b.x, b.y, '#ef4444', 16);
            sound.play('hit');
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, 'Popped on a thorn!');
            }
          }
        });

        const allRings = st.rings.every((r) => r.taken);
        if (allRings && b.x >= st.exitX - 10) {
          const total = st.score + 300;
          const next = makeStage(st.stage + 1);
          next.score = total;
          next.lives = st.lives;
          stateRef.current = next;
          setScore(total);
          setHudInfo({ lives: next.lives, level: next.stage });
          sound.play('levelUp');
          return;
        }

        st.camX = Math.max(0, Math.min(620, b.x - W * 0.36));
      }

      drawSkyBackdrop(ctx, W, GROUND, '#0284c7', '#bae6fd');
      ctx.save();
      ctx.translate(-st.camX, 0);

      // Brick floor & platforms
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(0, GROUND, 1300, H - GROUND);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, GROUND, 1300, 6);
      st.platforms.forEach((pl) => {
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
        ctx.strokeStyle = '#7f1d1d';
        ctx.strokeRect(pl.x, pl.y, pl.w, pl.h);
      });

      // Spikes
      st.spikes.forEach((sp) => {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.moveTo(sp.x, sp.y + 16); ctx.lineTo(sp.x + 10, sp.y); ctx.lineTo(sp.x + 20, sp.y + 16); ctx.closePath(); ctx.fill();
      });

      // Gold Rings
      st.rings.forEach((rg) => {
        ctx.strokeStyle = rg.taken ? 'rgba(250,204,21,0.28)' : '#facc15';
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.ellipse(rg.x, rg.y, 10, rg.r, 0, 0, Math.PI * 2); ctx.stroke();
      });

      // Exit Gate
      const open = st.rings.every((r) => r.taken);
      ctx.fillStyle = open ? '#22c55e' : '#475569';
      ctx.fillRect(st.exitX, GROUND - 54, 34, 54);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px "Courier New", monospace';
      ctx.fillText(open ? 'EXIT' : 'LOCK', st.exitX + 4, GROUND - 24);

      // Glossy Red Bounce Ball
      if (Math.floor(b.invuln / 4) % 2 === 0) {
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f87171';
        ctx.beginPath(); ctx.arc(b.x - 4, b.y - 4, 5, 0, Math.PI * 2); ctx.fill();
      }

      st.fx.updateAndDraw(ctx, dt);
      ctx.restore();
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  const setTouch = (k, v) => { keysRef.current[k] = v; };

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => setTouch('touchLeft', true)} onPointerUp={() => setTouch('touchLeft', false)} onPointerLeave={() => setTouch('touchLeft', false)}>LEFT</button>
          <button className="touch-btn wide" onPointerDown={jump}>BOUNCE (SPACE)</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>RIGHT</button>
        </div>
      </div>
    </div>
  );
}
