import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { diffMult } from '../../utils/difficulty';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 540;
const H = 360;

export function PongGame({ setScore, paused, onGameOver, setHudInfo, difficulty = 'normal' }) {
  const canvasRef = useRef(null);
  const dm = diffMult(difficulty);
  const keysRef = useRef({});
  const stateRef = useRef({
    py: H / 2 - 38,
    cy: H / 2 - 38,
    ball: { x: W / 2, y: H / 2, vx: 3.8, vy: 2.2, trail: [] },
    pPts: 0,
    cPts: 0,
    rally: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 7, level: 1 });
  }, [setHudInfo]);

  useEffect(() => {
    const down = (e) => { keysRef.current[e.key] = true; };
    const up = (e) => { keysRef.current[e.key] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        if (keysRef.current.ArrowUp || keysRef.current.w || keysRef.current.touchUp) st.py -= 5.4 * dt;
        if (keysRef.current.ArrowDown || keysRef.current.s || keysRef.current.touchDown) st.py += 5.4 * dt;
        st.py = Math.max(8, Math.min(H - 84, st.py));

        // CPU paddle
        const cCenter = st.cy + 38;
        st.cy += Math.sign(st.ball.y - cCenter) * Math.min(Math.abs(st.ball.y - cCenter), (3.1 + st.pPts * 0.25) * dm * dt);
        st.cy = Math.max(8, Math.min(H - 84, st.cy));

        const b = st.ball;
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 8) b.trail.shift();

        b.x += b.vx * dt;
        b.y += b.vy * dt;

        if (b.y < 8) { b.y = 8; b.vy = Math.abs(b.vy); sound.play('click'); }
        if (b.y > H - 8) { b.y = H - 8; b.vy = -Math.abs(b.vy); sound.play('click'); }

        // Player paddle (left)
        if (b.vx < 0 && b.x - 8 <= 28 && b.x >= 14 && b.y >= st.py - 6 && b.y <= st.py + 82) {
          const hit = (b.y - (st.py + 38)) / 38;
          b.vx = Math.min(8.5, Math.abs(b.vx) * 1.05);
          b.vy = hit * 5.2;
          st.rally += 1;
          setScore((s) => s + 10);
          st.fx.burst(28, b.y, '#38bdf8', 10);
          sound.play('collect');
        }

        // CPU paddle (right)
        if (b.vx > 0 && b.x + 8 >= W - 28 && b.x <= W - 14 && b.y >= st.cy - 6 && b.y <= st.cy + 82) {
          const hit = (b.y - (st.cy + 38)) / 38;
          b.vx = -Math.min(8.5, Math.abs(b.vx) * 1.04);
          b.vy = hit * 5.0;
          st.fx.burst(W - 28, b.y, '#f43f5e', 10);
          sound.play('move');
        }

        if (b.x > W + 10) {
          st.pPts += 1;
          setScore((s) => s + 60);
          setHudInfo({ lives: Math.max(0, 7 - st.cPts), level: st.pPts + 1 });
          sound.play('score');
          if (st.pPts >= 7) {
            st.ended = true;
            onGameOver(st.pPts * 80 + 150, `Won Pong ${st.pPts}–${st.cPts}!`, 'PONG CHAMPION!');
            return;
          }
          st.ball = { x: W / 2, y: H / 2, vx: -3.8, vy: (Math.random() - 0.5) * 4, trail: [] };
        } else if (b.x < -10) {
          st.cPts += 1;
          setHudInfo({ lives: Math.max(0, 7 - st.cPts), level: st.pPts + 1 });
          sound.play('hit');
          if (st.cPts >= 7) {
            st.ended = true;
            onGameOver(st.pPts * 60, `CPU won ${st.cPts}–${st.pPts}.`);
            return;
          }
          st.ball = { x: W / 2, y: H / 2, vx: 3.8, vy: (Math.random() - 0.5) * 4, trail: [] };
        }
      }

      ctx.fillStyle = '#050814';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.font = 'bold 42px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(st.pPts), W / 2 - 56, 56);
      ctx.fillText(String(st.cPts), W / 2 + 56, 56);
      ctx.textAlign = 'left';

      // Neon paddles
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(16, st.py, 12, 76);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(W - 28, st.cy, 12, 76);

      // Glowing ball + trail
      st.ball.trail.forEach((t, i) => {
        ctx.fillStyle = `rgba(250, 204, 21, ${(i + 1) * 0.08})`;
        ctx.beginPath(); ctx.arc(t.x, t.y, 7, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#fde047';
      ctx.beginPath(); ctx.arc(st.ball.x, st.ball.y, 8, 0, Math.PI * 2); ctx.fill();
      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  const setTouch = (k, v) => { keysRef.current[k] = v; };

  useEffect(() => {
    const onMove = (e) => {
      if (paused || !canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const ny = ((e.clientY - rect.top) / rect.height) * H;
      stateRef.current.py = Math.max(8, Math.min(H - 84, ny - 38));
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [paused]);

  return (
    <div className="game-stage-wrap">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="game-canvas"
      />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn wide" onPointerDown={() => setTouch('touchUp', true)} onPointerUp={() => setTouch('touchUp', false)} onPointerLeave={() => setTouch('touchUp', false)}>UP</button>
          <button className="touch-btn wide" onPointerDown={() => setTouch('touchDown', true)} onPointerUp={() => setTouch('touchDown', false)} onPointerLeave={() => setTouch('touchDown', false)}>DOWN</button>
        </div>
      </div>
    </div>
  );
}
