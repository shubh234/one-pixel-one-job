import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 520;
const H = 360;
const GOAL = { x: 90, y: 58, w: 340, h: 128 };

export function PenaltyShootoutGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    aimX: W / 2,
    aimDir: 1,
    aimY: GOAL.y + 52,
    ball: { x: W / 2, y: 310, startX: W / 2, startY: 310, tx: W / 2, ty: 110, t: 0, flying: false, deflected: false },
    keeper: { x: W / 2, y: GOAL.y + GOAL.h - 24, tx: W / 2, diving: false, diveDir: 0 },
    kick: 1,
    goals: 0,
    round: 1,
    score: 0,
    banner: 'CLICK GOAL OR PRESS SPACE TO KICK!',
    bannerTimer: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: `RND 1`, lives: 5, livesLabel: 'KICKS' });
  }, [setHudInfo]);

  const shootAt = (tx = null, ty = null) => {
    const st = stateRef.current;
    if (paused || st.ball.flying || st.ended) return;

    const targetX = tx !== null ? Math.max(GOAL.x + 16, Math.min(GOAL.x + GOAL.w - 16, tx)) : st.aimX;
    const targetY = ty !== null ? Math.max(GOAL.y + 16, Math.min(GOAL.y + GOAL.h - 12, ty)) : st.aimY;

    st.ball = {
      x: W / 2,
      y: 310,
      startX: W / 2,
      startY: 310,
      tx: targetX,
      ty: targetY,
      t: 0,
      flying: true,
      deflected: false,
    };

    // Keeper chooses a dive lane (left, center, or right)
    const lanes = [GOAL.x + 56, W / 2, GOAL.x + GOAL.w - 56];
    const diveTarget = lanes[Math.floor(Math.random() * lanes.length)];
    st.keeper.tx = diveTarget;
    st.keeper.diving = true;
    st.keeper.diveDir = Math.sign(diveTarget - st.keeper.x);
    sound.play('shoot');
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'Space' && !paused) {
        e.preventDefault();
        shootAt();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const finishKick = (st, scored) => {
      st.ball.flying = false;
      st.keeper.diving = false;
      if (scored) {
        st.goals += 1;
        st.score += 100 * st.round;
        st.fx.burst(st.ball.x, st.ball.y, '#c6f432', 18);
        setScore(st.score);
        st.banner = 'GOAL!!';
        sound.play('score');
      } else {
        st.banner = 'SAVED BY KEEPER!';
        sound.play('hit');
      }
      st.bannerTimer = 50;

      // Frame-based delay (not setTimeout) so the next kick never advances while the game is paused
      st.resetTimer = 39;
      st.pendingReset = () => {
        if (st.ended) return;
        if (st.kick >= 5) {
          if (st.goals >= 3) {
            st.round += 1;
            st.kick = 1;
            st.goals = 0;
            st.banner = `ROUND ${st.round}!`;
            sound.play('levelUp');
            setHudInfo({ level: `RND ${st.round}`, lives: 5, livesLabel: 'KICKS' });
          } else {
            st.ended = true;
            onGameOver(st.score, `Scored ${st.goals}/5 in Round ${st.round}. Need 3+ to advance!`);
          }
        } else {
          st.kick += 1;
          setHudInfo({ level: `RND ${st.round}`, lives: 6 - st.kick, livesLabel: 'KICKS' });
        }
        st.ball = { x: W / 2, y: 310, startX: W / 2, startY: 310, tx: W / 2, ty: 110, t: 0, flying: false, deflected: false };
        st.keeper = { x: W / 2, y: GOAL.y + GOAL.h - 24, tx: W / 2, diving: false, diveDir: 0 };
      };
    };

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        if (st.bannerTimer > 0) st.bannerTimer -= dt;
        if (st.resetTimer > 0) {
          st.resetTimer -= dt;
          if (st.resetTimer <= 0 && st.pendingReset) {
            const fn = st.pendingReset;
            st.pendingReset = null;
            fn();
          }
        }

        if (!st.ball.flying) {
          st.aimX += st.aimDir * (3.2 + st.round * 0.5) * dt;
          if (st.aimX > GOAL.x + GOAL.w - 20 || st.aimX < GOAL.x + 20) st.aimDir = -st.aimDir;
        } else {
          st.ball.t = Math.min(1, st.ball.t + 0.042 * dt);
          const u = st.ball.t;
          st.ball.x = st.ball.startX + (st.ball.tx - st.ball.startX) * u;
          // Arc lift in mid-flight
          const arc = Math.sin(u * Math.PI) * 34;
          st.ball.y = st.ball.startY + (st.ball.ty - st.ball.startY) * u - arc;

          // Keeper dives toward target
          st.keeper.x += (st.keeper.tx - st.keeper.x) * Math.min(1, 0.14 * dt);

          // Check save collision near goal line
          if (u >= 0.78 && !st.ball.deflected) {
            if (Math.abs(st.ball.x - st.keeper.x) < 42 && Math.abs(st.ball.y - st.keeper.y) < 38) {
              st.ball.deflected = true;
              finishKick(st, false);
            } else if (u >= 1) {
              finishKick(st, true);
            }
          }
        }
      }

      // Draw Stadium Floodlights, Night Sky & Mow-Striped Pitch
      const sky = ctx.createLinearGradient(0, 0, 0, GOAL.y + GOAL.h);
      sky.addColorStop(0, '#09090b');
      sky.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, GOAL.y + GOAL.h);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath(); ctx.arc(90, 22, 26, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(W - 90, 22, 26, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#15803d';
      ctx.fillRect(0, GOAL.y + GOAL.h, W, H - (GOAL.y + GOAL.h));
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(0, GOAL.y + GOAL.h + 28, W, 28);
      ctx.fillRect(0, GOAL.y + GOAL.h + 84, W, 28);

      // Penalty box & spot
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 3;
      ctx.strokeRect(50, GOAL.y + GOAL.h, W - 100, 140);
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(W / 2, 310, 4, 0, Math.PI * 2); ctx.fill();

      // Goal Net
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(GOAL.x, GOAL.y, GOAL.w, GOAL.h);
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1;
      for (let gx = GOAL.x; gx <= GOAL.x + GOAL.w; gx += 18) {
        ctx.beginPath(); ctx.moveTo(gx, GOAL.y); ctx.lineTo(gx, GOAL.y + GOAL.h); ctx.stroke();
      }
      for (let gy = GOAL.y; gy <= GOAL.y + GOAL.h; gy += 18) {
        ctx.beginPath(); ctx.moveTo(GOAL.x, gy); ctx.lineTo(GOAL.x + GOAL.w, gy); ctx.stroke();
      }
      // Goal Frame
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 6;
      ctx.strokeRect(GOAL.x, GOAL.y, GOAL.w, GOAL.h);

      // Aim Reticle (when ready)
      if (!st.ball.flying) {
        ctx.strokeStyle = '#c6f432';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(st.aimX, st.aimY, 13, 0, Math.PI * 2); ctx.stroke();
      }

      // Diving Goalkeeper
      const k = st.keeper;
      ctx.save();
      ctx.translate(k.x, k.y);
      if (k.diving) ctx.rotate(k.diveDir * 0.45);
      // Keeper jersey
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-14, -18, 28, 26);
      // Head
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(-8, -30, 16, 12);
      // Outstretched gloves
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-28, -16, 14, 10);
      ctx.fillRect(14, -16, 14, 10);
      ctx.restore();

      // Soccer Ball (scales down as it travels toward goal)
      const scale = st.ball.flying ? 1 - st.ball.t * 0.42 : 1;
      const br = 13 * scale;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath(); ctx.ellipse(st.ball.x, st.ball.y + br + 3, br, br * 0.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(st.ball.x, st.ball.y, br, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#18181b';
      ctx.fillRect(st.ball.x - br * 0.35, st.ball.y - br * 0.35, br * 0.7, br * 0.7);

      // Status banner
      ctx.fillStyle = st.banner.includes('GOAL') ? '#c6f432' : '#fff';
      ctx.font = 'bold 13px Silkscreen, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`KICK ${st.kick}/5 · GOALS ${st.goals} · ${st.banner}`, W / 2, 30);
      st.fx.updateAndDraw(ctx, 1);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-wrap">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="game-canvas"
        onClick={(e) => {
          const rect = canvasRef.current.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * W;
          const y = ((e.clientY - rect.top) / rect.height) * H;
          shootAt(x, y);
        }}
      />
      <button className="touch-btn action" onClick={() => shootAt()}>KICK BALL (SPACE / TAP GOAL)</button>
    </div>
  );
}
