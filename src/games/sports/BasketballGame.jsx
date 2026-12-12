import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 460;
const H = 400;

export function BasketballGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    hoopX: W / 2,
    hoopDir: 1,
    ball: null,
    aimAngle: -Math.PI / 2,
    aimDir: 1,
    shotsLeft: 10,
    streak: 0,
    netSwing: 0,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 10, livesLabel: 'SHOTS', level: 1 });
  }, [setHudInfo]);

  const shoot = () => {
    const st = stateRef.current;
    if (paused || st.ended || st.ball) return;
    const speed = 12.6;
    st.ball = {
      x: W / 2,
      y: H - 54,
      vx: Math.cos(st.aimAngle) * speed,
      vy: Math.sin(st.aimAngle) * speed,
      scored: false,
    };
    sound.play('shoot');
  };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'Enter') && !paused) {
        e.preventDefault();
        shoot();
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
        if (st.netSwing > 0) st.netSwing = Math.max(0, st.netSwing - 0.15 * dt);
        st.aimAngle += st.aimDir * 0.028 * dt;
        if (st.aimAngle < -Math.PI * 0.72) { st.aimAngle = -Math.PI * 0.72; st.aimDir = 1; }
        if (st.aimAngle > -Math.PI * 0.28) { st.aimAngle = -Math.PI * 0.28; st.aimDir = -1; }

        if (st.score >= 100) {
          const spd = Math.min(2.6, 1.0 + st.score / 500);
          st.hoopX += st.hoopDir * spd * dt;
          if (st.hoopX < 90 || st.hoopX > W - 90) st.hoopDir *= -1;
        }

        if (st.ball) {
          const b = st.ball;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.vy += 0.26 * dt;

          // Rim bounce
          [-26, 26].forEach((ox) => {
            const rx = st.hoopX + ox;
            const ry = 108;
            const d = Math.hypot(b.x - rx, b.y - ry);
            if (d < 16) {
              const nx = (b.x - rx) / (d || 1);
              const ny = (b.y - ry) / (d || 1);
              b.vx = nx * 3.8;
              b.vy = ny * 3.8;
              sound.play('click');
            }
          });

          // Swish check
          if (!b.scored && b.vy > 0 && Math.abs(b.x - st.hoopX) < 22 && Math.abs(b.y - 112) < 12) {
            b.scored = true;
            st.streak += 1;
            st.netSwing = 1;
            const pts = 50 + Math.min(100, (st.streak - 1) * 25);
            st.score += pts;
            setScore(st.score);
            st.fx.burst(st.hoopX, 114, '#facc15', 18);
            sound.play(st.streak >= 2 ? 'levelUp' : 'score');
          }

          if (b.y > H + 20 || b.x < -20 || b.x > W + 20) {
            if (!b.scored) {
              st.streak = 0;
              sound.play('hit');
            }
            st.shotsLeft -= 1;
            setHudInfo({ lives: st.shotsLeft, livesLabel: 'SHOTS', level: Math.floor(st.score / 150) + 1 });
            if (st.shotsLeft <= 0) {
              st.ended = true;
              onGameOver(st.score, `10-shot contest complete! Final score: ${st.score}`, 'CONTEST COMPLETE!');
              return;
            }
            st.ball = null;
          }
        }
      }

      // Arena & hardwood court
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(0, H - 70, W, 70);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(0, H - 70, W, 6);

      // Backboard + Rim + Net
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(st.hoopX - 44, 52, 88, 56);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.strokeRect(st.hoopX - 20, 74, 40, 28);

      // Net mesh
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      const sway = st.netSwing * 6;
      for (let i = -20; i <= 20; i += 10) {
        ctx.beginPath();
        ctx.moveTo(st.hoopX + i, 108);
        ctx.lineTo(st.hoopX + i * 0.65 + sway, 138);
        ctx.stroke();
      }
      ctx.fillStyle = '#f97316';
      ctx.fillRect(st.hoopX - 26, 106, 52, 5);

      // Aim guide when ready
      if (!st.ball) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(W / 2, H - 54);
        ctx.lineTo(W / 2 + Math.cos(st.aimAngle) * 85, H - 54 + Math.sin(st.aimAngle) * 85);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Basketball
      const bx = st.ball ? st.ball.x : W / 2;
      const by = st.ball ? st.ball.y : H - 54;
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.arc(bx, by, 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(bx, by, 14, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx - 14, by); ctx.lineTo(bx + 14, by); ctx.stroke();

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={shoot} />
      <div className="touch-pad">
        <button className="touch-btn wide" onPointerDown={shoot}>SHOOT (SPACE)</button>
      </div>
    </div>
  );
}
