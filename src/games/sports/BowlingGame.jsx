import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 400;
const H = 460;

function makePins() {
  const pins = [];
  let y = 76;
  for (let row = 4; row >= 1; row--) {
    const startX = W / 2 - ((row - 1) * 26) / 2;
    for (let i = 0; i < row; i++) {
      pins.push({ x: startX + i * 26, y, up: true, vx: 0, vy: 0 });
    }
    y += 22;
  }
  return pins;
}

export function BowlingGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    aimX: W / 2,
    aimDir: 1,
    ball: null,
    pins: makePins(),
    framesLeft: 6,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 6, level: 1 });
  }, [setHudInfo]);

  const roll = () => {
    const st = stateRef.current;
    if (paused || st.ended || st.ball) return;
    st.ball = { x: st.aimX, y: H - 46, vx: (W / 2 - st.aimX) * 0.025, vy: -8.5 };
    sound.play('shoot');
  };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.code === 'Space' || e.key === 'Enter') && !paused) {
        e.preventDefault();
        roll();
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
        if (!st.ball) {
          st.aimX += st.aimDir * 3.1 * dt;
          if (st.aimX < 88 || st.aimX > W - 88) st.aimDir *= -1;
        } else {
          const b = st.ball;
          b.x += b.vx * dt;
          b.y += b.vy * dt;

          st.pins.forEach((p) => {
            if (p.up && Math.hypot(b.x - p.x, b.y - p.y) < 22) {
              p.up = false;
              p.vx = (p.x - b.x) * 0.35 + (Math.random() - 0.5) * 2;
              p.vy = -3 - Math.random() * 2;
              st.fx.burst(p.x, p.y, '#ffffff', 8);
              st.fx.triggerShake(4);
              sound.play('collect');
            }
          });

          // Pin-to-pin chain reaction!
          st.pins.forEach((fallen) => {
            if (fallen.up) return;
            st.pins.forEach((other) => {
              if (other.up && Math.hypot(fallen.x - other.x, fallen.y - other.y) < 20) {
                other.up = false;
                other.vx = (other.x - fallen.x) * 0.3 + (Math.random() - 0.5) * 1.5;
                other.vy = -2.5 - Math.random() * 1.5;
                st.fx.burst(other.x, other.y, '#facc15', 6);
              }
            });
          });

          if (b.y < 36) {
            const knocked = st.pins.filter((p) => !p.up).length;
            const bonus = knocked === 10 ? 50 : 0;
            st.score += knocked * 15 + bonus;
            setScore(st.score);
            if (knocked === 10) {
              st.fx.popup(W / 2, 120, 'STRIKE! +50', '#facc15');
              st.fx.triggerShake(9);
              sound.play('levelUp');
            } else if (knocked > 0) {
              st.fx.popup(W / 2, 120, `+${knocked} PINS`, '#38bdf8');
            }
            st.ball = null;
            st.framesLeft -= 1;
            setHudInfo({ lives: st.framesLeft, level: 7 - st.framesLeft });
            if (st.framesLeft <= 0) {
              st.ended = true;
              onGameOver(st.score, `6-frame bowling series complete: ${st.score} pts!`);
              return;
            }
            st.pins = makePins();
          }
        }

        st.pins.forEach((p) => {
          if (!p.up) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
          }
        });
      }

      // Bowling alley & gutters
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(48, 0, 26, H);
      ctx.fillRect(W - 74, 0, 26, H);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(74, 0, W - 148, H);
      ctx.fillStyle = '#f59e0b';
      for (let x = 90; x < W - 80; x += 28) ctx.fillRect(x, 0, 2, H);

      // Pins
      st.pins.forEach((p) => {
        ctx.fillStyle = p.up ? '#ffffff' : 'rgba(255,255,255,0.4)';
        ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(p.x - 4, p.y - 2, 8, 3);
      });

      // Bowling Ball
      const bx = st.ball ? st.ball.x : st.aimX;
      const by = st.ball ? st.ball.y : H - 46;
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath(); ctx.arc(bx, by, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(bx - 4, by - 6, 3, 3);
      ctx.fillRect(bx + 2, by - 6, 3, 3);
      ctx.fillRect(bx - 1, by - 2, 3, 3);

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={roll} />
      <div className="touch-pad">
        <button className="touch-btn wide" onPointerDown={roll}>BOWL! (SPACE)</button>
      </div>
    </div>
  );
}
