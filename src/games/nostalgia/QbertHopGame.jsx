import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 460;
const H = 400;
const ROWS = 6;

function makeCubes() {
  const cubes = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c <= r; c++) {
      cubes.push({ r, c, lit: false });
    }
  }
  return cubes;
}

export function QbertHopGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    cubes: makeCubes(),
    p: { r: 0, c: 0, hop: 0 },
    balls: [{ r: 1, c: 0, timer: 40 }],
    level: 1,
    lives: 3,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 3, level: 1 });
  }, [setHudInfo]);

  const cubePos = (r, c) => ({
    x: W / 2 + (c - r / 2) * 56,
    y: 78 + r * 44,
  });

  const move = (dr, dc) => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    const nr = st.p.r + dr;
    const nc = st.p.c + dc;
    if (nr < 0 || nr >= ROWS || nc < 0 || nc > nr) {
      st.lives -= 1;
      setHudInfo({ lives: st.lives, level: st.level });
      sound.play('hit');
      if (st.lives <= 0) {
        st.ended = true;
        onGameOver(st.score, 'Hopped off the pyramid!');
        return;
      }
      st.p = { r: 0, c: 0, hop: 10 };
      return;
    }

    st.p = { r: nr, c: nc, hop: 10 };
    sound.play('jump');
    const cube = st.cubes.find((cb) => cb.r === nr && cb.c === nc);
    if (cube && !cube.lit) {
      cube.lit = true;
      st.score += 25;
      setScore(st.score);
      const pos = cubePos(nr, nc);
      st.fx.burst(pos.x, pos.y, '#facc15', 10);
      sound.play('collect');

      if (st.cubes.every((cb) => cb.lit)) {
        st.level += 1;
        st.score += 300;
        setScore(st.score);
        setHudInfo({ lives: st.lives, level: st.level });
        st.cubes = makeCubes();
        st.p = { r: 0, c: 0, hop: 0 };
        st.balls.push({ r: 0, c: 0, timer: 50 });
        sound.play('levelUp');
      }
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      if (e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); move(-1, -1); }
      else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); move(1, 1); }
      else if (e.key === 'ArrowDown' || e.key === 's') { e.preventDefault(); move(1, 0); }
      else if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); move(-1, 0); }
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
        if (st.p.hop > 0) st.p.hop = Math.max(0, st.p.hop - dt);
        for (const b of st.balls) {
          b.timer -= dt;
          if (b.timer <= 0) {
            b.timer = Math.max(24, 52 - st.level * 5);
            b.r += 1;
            if (Math.random() < 0.5) b.c += 1;
            if (b.r >= ROWS) {
              b.r = 0;
              b.c = 0;
            }
          }
          if (b.r === st.p.r && b.c === st.p.c) {
            st.lives -= 1;
            setHudInfo({ lives: st.lives, level: st.level });
            sound.play('hit');
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, 'Hit by a bouncing purple orb!');
              return;
            }
            st.p = { r: 0, c: 0, hop: 0 };
            b.r = 0; b.c = 0;
          }
        }
      }

      ctx.fillStyle = '#090d1a';
      ctx.fillRect(0, 0, W, H);

      // Isometric 3D Cubes
      st.cubes.forEach((cb) => {
        const { x, y } = cubePos(cb.r, cb.c);
        // Top diamond
        ctx.fillStyle = cb.lit ? '#facc15' : '#3b82f6';
        ctx.beginPath();
        ctx.moveTo(x, y - 18); ctx.lineTo(x + 26, y); ctx.lineTo(x, y + 18); ctx.lineTo(x - 26, y);
        ctx.closePath(); ctx.fill();
        // Left face
        ctx.fillStyle = '#1e3a8a';
        ctx.beginPath();
        ctx.moveTo(x - 26, y); ctx.lineTo(x, y + 18); ctx.lineTo(x, y + 40); ctx.lineTo(x - 26, y + 22);
        ctx.closePath(); ctx.fill();
        // Right face
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.moveTo(x + 26, y); ctx.lineTo(x, y + 18); ctx.lineTo(x, y + 40); ctx.lineTo(x + 26, y + 22);
        ctx.closePath(); ctx.fill();
      });

      // Purple Coily Orbs
      st.balls.forEach((b) => {
        const { x, y } = cubePos(b.r, b.c);
        ctx.fillStyle = '#a855f7';
        ctx.beginPath(); ctx.arc(x, y - 8, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f3e8ff';
        ctx.fillRect(x - 4, y - 12, 3, 3);
      });

      // Q*bert Sprite
      const pPos = cubePos(st.p.r, st.p.c);
      const hopY = Math.sin((st.p.hop / 10) * Math.PI) * 14;
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.arc(pPos.x, pPos.y - 10 - hopY, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(pPos.x + 6, pPos.y - 12 - hopY, 9, 5); // snout
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(pPos.x - 4, pPos.y - 16 - hopY, 4, 4);
      ctx.fillRect(pPos.x + 2, pPos.y - 16 - hopY, 4, 4);

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => move(-1, -1)}>UP-L</button>
          <button className="touch-btn" onPointerDown={() => move(-1, 0)}>UP-R</button>
          <button className="touch-btn" onPointerDown={() => move(1, 0)}>DN-L</button>
          <button className="touch-btn" onPointerDown={() => move(1, 1)}>DN-R</button>
        </div>
      </div>
    </div>
  );
}
