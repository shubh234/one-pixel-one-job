import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 400;
const H = 400;
const CX = W / 2;
const CY = H / 2;

export function PerfectTimingGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    angle: 0,
    dir: 1,
    targetAngle: 0.8,
    arcSize: 0.62,
    level: 1,
    lives: 3,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 3, level: 1 });
  }, [setHudInfo]);

  const strike = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    const norm = (a) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const diff = Math.abs(norm(st.angle) - norm(st.targetAngle));
    const dist = Math.min(diff, Math.PI * 2 - diff);

    if (dist <= st.arcSize / 2) {
      const bullseye = dist < 0.12;
      const pts = bullseye ? 100 : 50;
      st.score += pts;
      st.level += 1;
      st.dir *= -1;
      st.arcSize = Math.max(0.24, 0.62 - st.level * 0.025);
      st.targetAngle = norm(st.angle + 1.5 + Math.random() * 3.0);
      setScore(st.score);
      setHudInfo({ lives: st.lives, level: st.level });
      st.fx.burst(CX + Math.cos(st.angle) * 110, CY + Math.sin(st.angle) * 110, bullseye ? '#facc15' : '#22c55e', 18);
      sound.play(bullseye ? 'levelUp' : 'score');
    } else {
      st.lives -= 1;
      setHudInfo({ lives: st.lives, level: st.level });
      st.fx.burst(CX + Math.cos(st.angle) * 110, CY + Math.sin(st.angle) * 110, '#ef4444', 14);
      sound.play('hit');
      if (st.lives <= 0) {
        st.ended = true;
        onGameOver(st.score, `Vault locked! Cracked ${st.level - 1} tumblers.`);
      }
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.code === 'Space' || e.key === 'Enter') && !paused) {
        e.preventDefault();
        strike();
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

      if (!paused) {
        const speed = 0.042 + Math.min(0.05, st.level * 0.004);
        st.angle += st.dir * speed * dt;
      }

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);

      // Vault outer bezel
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 24;
      ctx.beginPath(); ctx.arc(CX, CY, 110, 0, Math.PI * 2); ctx.stroke();

      // Target sweet-spot arc
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.arc(CX, CY, 110, st.targetAngle - st.arcSize / 2, st.targetAngle + st.arcSize / 2);
      ctx.stroke();

      // Rotating lock needle
      ctx.save();
      ctx.translate(CX, CY);
      ctx.rotate(st.angle);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(88, -4, 44, 8);
      ctx.restore();

      // Center padlock dial
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.arc(CX, CY, 62, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 28px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`LVL ${st.level}`, CX, CY + 10);
      ctx.textAlign = 'left';

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={strike} />
      <div className="touch-pad">
        <button className="touch-btn wide" onPointerDown={strike}>CRACK LOCK (SPACE)</button>
      </div>
    </div>
  );
}
