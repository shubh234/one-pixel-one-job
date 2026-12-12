import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';
import { drawSprite, SPRITES, PALETTE } from '../../utils/pixelDraw';

const COLS = 15;
const ROWS = 13;
const TILE = 30;
const W = COLS * TILE;
const H = ROWS * TILE;

function makeDirt(wave) {
  const dirt = Array.from({ length: ROWS }, (_, r) => Array(COLS).fill(r >= 2 ? 1 : 0));
  dirt[6][7] = 0; dirt[6][6] = 0; dirt[6][8] = 0;
  dirt[3][3] = 0; dirt[3][4] = 0;
  dirt[9][10] = 0; dirt[9][11] = 0;
  const monsters = Array.from({ length: 2 + wave }, (_, i) => ({
    x: (i % 2 === 0 ? 3.5 : 10.5) * TILE,
    y: (i % 2 === 0 ? 3.5 : 9.5) * TILE,
    vx: i % 2 === 0 ? 1.4 : -1.4,
    inflate: 0,
    alive: true,
  }));
  return { dirt, monsters };
}

export function DigDuggerGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    ...makeDirt(1),
    p: { x: 7.5 * TILE, y: 6.5 * TILE, dir: 1 },
    pump: 0,
    wave: 1,
    lives: 3,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 3, level: 1 });
  }, [setHudInfo]);

  const usePump = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    st.pump = 14;
    sound.play('shoot');
    st.monsters.forEach((m) => {
      if (!m.alive) return;
      if (Math.hypot((st.p.x + st.p.dir * 26) - m.x, st.p.y - m.y) < 34) {
        m.inflate += 1;
        if (m.inflate >= 2) {
          m.alive = false;
          st.score += 150;
          setScore(st.score);
          st.fx.burst(m.x, m.y, '#ef4444', 18);
          sound.play('score');
        }
      }
    });
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if (e.code === 'Space' && !paused) { e.preventDefault(); usePump(); }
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

      if (!paused) {
        if (st.pump > 0) st.pump = Math.max(0, st.pump - dt);
        const p = st.p;
        const spd = 2.4 * dt;
        if (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft) { p.x -= spd; p.dir = -1; }
        if (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight) { p.x += spd; p.dir = 1; }
        if (keysRef.current.ArrowUp || keysRef.current.w || keysRef.current.touchUp) p.y -= spd;
        if (keysRef.current.ArrowDown || keysRef.current.s || keysRef.current.touchDown) p.y += spd;
        p.x = Math.max(14, Math.min(W - 14, p.x));
        p.y = Math.max(2 * TILE + 12, Math.min(H - 14, p.y));

        const gx = Math.floor(p.x / TILE);
        const gy = Math.floor(p.y / TILE);
        if (st.dirt[gy]?.[gx] === 1) {
          st.dirt[gy][gx] = 0;
          st.score += 10;
          setScore(st.score);
        }

        st.monsters.forEach((m) => {
          if (!m.alive) return;
          m.x += m.vx * dt;
          if (m.x < 18 || m.x > W - 18) m.vx *= -1;
          m.y += Math.sign(p.y - m.y) * 0.45 * dt;
          if (Math.hypot(p.x - m.x, p.y - m.y) < 18) {
            st.lives -= 1;
            setHudInfo({ lives: st.lives, level: st.wave });
            sound.play('hit');
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, 'Tagged by an underground monster!');
              return;
            }
            p.x = 7.5 * TILE; p.y = 6.5 * TILE;
          }
        });

        if (st.monsters.every((m) => !m.alive)) {
          st.wave += 1;
          const next = makeDirt(st.wave);
          st.dirt = next.dirt;
          st.monsters = next.monsters;
          setHudInfo({ lives: st.lives, level: st.wave });
          sound.play('levelUp');
        }
      }

      // Sky + Layered Earth Strata
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(0, 0, W, 2 * TILE);
      const strata = ['#d97706', '#b45309', '#92400e', '#7c2d12'];
      for (let y = 2; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          ctx.fillStyle = st.dirt[y][x] ? strata[Math.min(3, Math.floor((y - 2) / 3))] : '#0f172a';
          ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
        }
      }

      // Pump Hose
      if (st.pump > 0) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(st.p.x, st.p.y); ctx.lineTo(st.p.x + st.p.dir * 32, st.p.y); ctx.stroke();
      }

      // Pooka Monsters with goggles & feet
      st.monsters.forEach((m) => {
        if (!m.alive) return;
        const r = 10 + m.inflate * 5;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(m.x, m.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(m.x - 6, m.y - 5, 12, 6);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(m.x - 4, m.y - 3, 3, 3);
        ctx.fillRect(m.x + 1, m.y - 3, 3, 3);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(m.x - 6, m.y + r - 2, 4, 4);
        ctx.fillRect(m.x + 2, m.y + r - 2, 4, 4);
      });

      // Dig Dug Hero Sprite
      drawSprite(ctx, SPRITES.hero, { ...PALETTE, R: '#f8fafc', B: '#38bdf8' }, st.p.x, st.p.y, 2.0, st.p.dir < 0);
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
          <button className="touch-btn" onPointerDown={() => setTouch('touchUp', true)} onPointerUp={() => setTouch('touchUp', false)} onPointerLeave={() => setTouch('touchUp', false)}>UP</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchDown', true)} onPointerUp={() => setTouch('touchDown', false)} onPointerLeave={() => setTouch('touchDown', false)}>DN</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>RIGHT</button>
          <button className="touch-btn" onPointerDown={usePump}>PUMP</button>
        </div>
      </div>
    </div>
  );
}
