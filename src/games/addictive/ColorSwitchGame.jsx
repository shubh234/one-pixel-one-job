import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 400;
const H = 480;
const COLORS = ['#ef4444', '#facc15', '#38bdf8', '#a855f7'];

function makeGate(y, idx) {
  return {
    y,
    rot: Math.random() * Math.PI * 2,
    speed: (0.024 + Math.min(0.025, idx * 0.002)) * (idx % 2 === 0 ? 1 : -1),
    r: 58,
    starTaken: false,
    switcherY: y - 95,
    switched: false,
  };
}

export function ColorSwitchGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    started: true,
    py: H - 105,
    vy: 0,
    colorIdx: 0,
    camY: 0,
    gates: [makeGate(H - 250, 0), makeGate(H - 460, 1), makeGate(H - 670, 2)],
    trail: [],
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  const tap = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    if (!st.started) st.started = true;
    st.vy = -6.6;
    sound.play('jump');
  };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') && !paused) {
        e.preventDefault();
        tap();
      }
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

      if (!paused && st.started) {
        st.vy += 0.28 * dt;
        st.py += st.vy * dt;
        st.trail.push({ y: st.py, c: COLORS[st.colorIdx] });
        if (st.trail.length > 8) st.trail.shift();

        if (st.py - st.camY < H * 0.45) {
          st.camY = st.py - H * 0.45;
        }

        if (st.py - st.camY > H + 15) {
          st.ended = true;
          sound.play('hit');
          onGameOver(st.score, 'Fell off the bottom!');
          return;
        }

        for (const g of st.gates) {
          g.rot += g.speed * dt;
          const dist = Math.abs(st.py - g.y);
          // Check ring collision at top & bottom arcs
          if (Math.abs(dist - g.r) < 9) {
            const worldAng = st.py < g.y ? -Math.PI / 2 : Math.PI / 2;
            let rel = (worldAng - g.rot) % (Math.PI * 2);
            if (rel < 0) rel += Math.PI * 2;
            const segIdx = Math.floor(rel / (Math.PI / 2)) % 4;
            if (segIdx !== st.colorIdx) {
              st.ended = true;
              st.fx.burst(W / 2, st.py - st.camY, COLORS[st.colorIdx], 22);
              sound.play('hit');
              onGameOver(st.score, 'Matched the wrong color segment!');
              return;
            }
          }

          if (!g.starTaken && Math.abs(st.py - g.y) < 16) {
            g.starTaken = true;
            st.score += 1;
            setScore(st.score);
            setHudInfo({ level: Math.floor(st.score / 5) + 1 });
            st.fx.burst(W / 2, g.y - st.camY, '#fde047', 14);
            sound.play('score');
          }

          if (!g.switched && Math.abs(st.py - g.switcherY) < 15) {
            g.switched = true;
            st.colorIdx = (st.colorIdx + 1 + Math.floor(Math.random() * 3)) % 4;
            st.fx.burst(W / 2, g.switcherY - st.camY, '#ffffff', 10);
            sound.play('collect');
          }
        }

        while (st.gates[st.gates.length - 1].y > st.camY - 260) {
          const last = st.gates[st.gates.length - 1];
          st.gates.push(makeGate(last.y - 210, st.gates.length));
        }
        st.gates = st.gates.filter((g) => g.y - st.camY < H + 120);
      }

      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, W, H);

      // Gates
      for (const g of st.gates) {
        const gy = g.y - st.camY;
        for (let i = 0; i < 4; i++) {
          ctx.strokeStyle = COLORS[i];
          ctx.lineWidth = 11;
          ctx.beginPath();
          ctx.arc(W / 2, gy, g.r, g.rot + i * (Math.PI / 2), g.rot + (i + 1) * (Math.PI / 2));
          ctx.stroke();
        }
        if (!g.starTaken) {
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.moveTo(W / 2, gy - 10); ctx.lineTo(W / 2 + 9, gy); ctx.lineTo(W / 2, gy + 10); ctx.lineTo(W / 2 - 9, gy);
          ctx.closePath();
          ctx.fill();
        }
        if (!g.switched) {
          const sy = g.switcherY - st.camY;
          for (let i = 0; i < 4; i++) {
            ctx.fillStyle = COLORS[i];
            ctx.beginPath();
            ctx.moveTo(W / 2, sy);
            ctx.arc(W / 2, sy, 10, i * (Math.PI / 2), (i + 1) * (Math.PI / 2));
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // Orb trail & glowing player
      st.trail.forEach((t, i) => {
        ctx.fillStyle = t.c;
        ctx.globalAlpha = (i + 1) * 0.08;
        ctx.beginPath();
        ctx.arc(W / 2, t.y - st.camY, 7, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      ctx.fillStyle = COLORS[st.colorIdx];
      ctx.beginPath();
      ctx.arc(W / 2, st.py - st.camY, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (false && !st.started) {
        ctx.fillStyle = 'rgba(15,23,42,0.8)';
        ctx.fillRect(W / 2 - 120, H - 70, 240, 40);
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 13px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('TAP OR SPACE TO BOUNCE UP!', W / 2, H - 45);
        ctx.textAlign = 'left';
      }

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={tap} />
      <div className="touch-pad">
        <button className="touch-btn wide" onPointerDown={tap}>BOUNCE (SPACE)</button>
      </div>
    </div>
  );
}
