import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 400;
const H = 440;
const LOG_X = W / 2;
const LOG_Y = 148;
const LOG_R = 64;

function makeStage(stage) {
  return {
    stage,
    rot: 0,
    speed: (0.028 + stage * 0.005) * (stage % 2 === 0 ? -1 : 1),
    stuck: stage >= 2 ? [0, Math.PI] : [Math.PI / 2],
    apples: [Math.PI * 1.5],
    flying: null,
    knivesLeft: 5 + Math.min(5, stage),
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  };
}

export function KnifeHitGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef(makeStage(1));

  useEffect(() => {
    setHudInfo({ level: 1, lives: 6, livesLabel: 'KNIVES' });
  }, [setHudInfo]);

  const throwKnife = () => {
    const st = stateRef.current;
    if (paused || st.ended || st.flying) return;
    st.flying = { y: H - 68 };
    sound.play('shoot');
  };

  useEffect(() => {
    const onKey = (e) => {
      if ((e.code === 'Space' || e.key === 'ArrowUp') && !paused) {
        e.preventDefault();
        throwKnife();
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
        st.rot += st.speed * dt;
        if (st.flying) {
          st.flying.y -= 14 * dt;
          if (st.flying.y <= LOG_Y + LOG_R) {
            const hitAngle = (Math.PI / 2 - st.rot) % (Math.PI * 2);
            const norm = (a) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
            const hNorm = norm(hitAngle);

            const clash = st.stuck.some((a) => {
              const diff = Math.abs(norm(a) - hNorm);
              return Math.min(diff, Math.PI * 2 - diff) < 0.24;
            });

            if (clash) {
              st.ended = true;
              st.fx.burst(LOG_X, LOG_Y + LOG_R, '#ef4444', 20);
              sound.play('hit');
              onGameOver(st.score, 'Knife hit another blade!');
              return;
            }

            // Slice apple?
            st.apples = st.apples.filter((a) => {
              const diff = Math.abs(norm(a) - hNorm);
              if (Math.min(diff, Math.PI * 2 - diff) < 0.28) {
                st.score += 50;
                st.fx.burst(LOG_X, LOG_Y + LOG_R, '#ef4444', 14);
                return false;
              }
              return true;
            });

            st.stuck.push(hitAngle);
            st.flying = null;
            st.knivesLeft -= 1;
            st.score += 20;
            setScore(st.score);
            setHudInfo({ level: st.stage, lives: st.knivesLeft, livesLabel: 'KNIVES' });
            st.fx.burst(LOG_X, LOG_Y + LOG_R, '#d97706', 8);
            sound.play('score');

            if (st.knivesLeft <= 0) {
              const total = st.score + 100;
              const next = makeStage(st.stage + 1);
              next.score = total;
              stateRef.current = next;
              setScore(total);
              setHudInfo({ level: next.stage, lives: next.knivesLeft, livesLabel: 'KNIVES' });
              sound.play('levelUp');
            }
          }
        }
      }

      ctx.fillStyle = '#1c1917';
      ctx.fillRect(0, 0, W, H);

      // Stuck knives rotating with log
      st.stuck.forEach((a) => {
        ctx.save();
        ctx.translate(LOG_X, LOG_Y);
        ctx.rotate(st.rot + a);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(LOG_R - 4, -3, 24, 6);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(LOG_R + 20, -4, 14, 8);
        ctx.restore();
      });

      // Apples on log
      st.apples.forEach((a) => {
        ctx.save();
        ctx.translate(LOG_X, LOG_Y);
        ctx.rotate(st.rot + a);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(LOG_R + 9, 0, 9, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      // Rotating wooden log
      ctx.fillStyle = '#78350f';
      ctx.beginPath(); ctx.arc(LOG_X, LOG_Y, LOG_R, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b45309';
      ctx.beginPath(); ctx.arc(LOG_X, LOG_Y, LOG_R - 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d97706';
      ctx.beginPath(); ctx.arc(LOG_X, LOG_Y, LOG_R - 22, 0, Math.PI * 2); ctx.fill();

      // Flying or ready knife
      const ky = st.flying ? st.flying.y : H - 68;
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(LOG_X, ky - 22);
      ctx.lineTo(LOG_X + 5, ky + 6);
      ctx.lineTo(LOG_X - 5, ky + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(LOG_X - 4, ky + 6, 8, 16);

      // Remaining knives indicator
      for (let i = 0; i < st.knivesLeft; i++) {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(20, H - 24 - i * 14, 18, 6);
      }

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={throwKnife} />
      <div className="touch-pad">
        <button className="touch-btn wide" onPointerDown={throwKnife}>THROW KNIFE (SPACE)</button>
      </div>
    </div>
  );
}
