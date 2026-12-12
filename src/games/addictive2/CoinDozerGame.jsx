import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 420;
const H = 440;

export function CoinDozerGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    coins: Array.from({ length: 22 }, (_, i) => ({
      x: 86 + (i % 6) * 48 + (Math.random() - 0.5) * 14,
      y: 175 + Math.floor(i / 6) * 34 + (Math.random() - 0.5) * 8,
      gem: i === 14 || i === 19,
    })),
    pusherY: 120,
    pusherDir: 1,
    slotX: W / 2,
    credits: 20,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 20, level: 1 });
  }, [setHudInfo]);

  const dropCoin = (xPos) => {
    const st = stateRef.current;
    if (paused || st.ended || st.credits <= 0) return;
    const x = Math.max(70, Math.min(W - 70, xPos ?? st.slotX));
    st.credits -= 1;
    st.coins.push({ x, y: st.pusherY + 34, gem: false });
    setHudInfo({ lives: st.credits, level: Math.floor(st.score / 200) + 1 });
    sound.play('click');
  };

  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      if (e.key === 'ArrowLeft' || e.key === 'a') stateRef.current.slotX = Math.max(70, stateRef.current.slotX - 22);
      else if (e.key === 'ArrowRight' || e.key === 'd') stateRef.current.slotX = Math.min(W - 70, stateRef.current.slotX + 22);
      else if (e.code === 'Space') { e.preventDefault(); dropCoin(); }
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
        const prevY = st.pusherY;
        st.pusherY += st.pusherDir * 1.15 * dt;
        if (st.pusherY > 185) { st.pusherY = 185; st.pusherDir = -1; }
        if (st.pusherY < 105) { st.pusherY = 105; st.pusherDir = 1; }
        const pushDelta = Math.max(0, st.pusherY - prevY);

        // Pusher moves coins touching front lip
        st.coins.forEach((c) => {
          if (c.y < st.pusherY + 34 && c.y > st.pusherY - 8) {
            c.y = st.pusherY + 34;
          }
        });

        // Coin-coin repulsion
        for (let i = 0; i < st.coins.length; i++) {
          for (let j = i + 1; j < st.coins.length; j++) {
            const a = st.coins[i];
            const b = st.coins[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const d = Math.hypot(dx, dy) || 0.01;
            if (d < 26) {
              const push = (26 - d) * 0.48;
              const nx = dx / d;
              const ny = dy / d;
              a.x -= nx * push; a.y -= ny * push;
              b.x += nx * push; b.y += ny * push;
            }
          }
        }

        // Collect coins pushed off bottom edge!
        st.coins = st.coins.filter((c) => {
          c.x = Math.max(58, Math.min(W - 58, c.x));
          if (c.y > H - 46) {
            const pts = c.gem ? 100 : 25;
            st.score += pts;
            if (!c.gem) st.credits += 1;
            setScore(st.score);
            setHudInfo({ lives: st.credits, level: Math.floor(st.score / 200) + 1 });
            st.fx.burst(c.x, H - 46, c.gem ? '#38bdf8' : '#facc15', 14);
            sound.play('score');
            return false;
          }
          return true;
        });

        if (st.credits <= 0 && pushDelta === 0 && st.pusherY <= 106) {
          st.ended = true;
          onGameOver(st.score, `Out of coins! Final jackpot: ${st.score}`);
        }
      }

      // Arcade cabinet & gold tray
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#334155';
      ctx.fillRect(42, 86, W - 84, H - 126);

      // Moving brass pusher shelf
      ctx.fillStyle = '#d97706';
      ctx.fillRect(46, 86, W - 92, st.pusherY - 62);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(46, st.pusherY + 18, W - 92, 10);

      // Coins & Gems
      st.coins.forEach((c) => {
        if (c.gem) {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.moveTo(c.x, c.y - 11); ctx.lineTo(c.x + 10, c.y); ctx.lineTo(c.x, c.y + 11); ctx.lineTo(c.x - 10, c.y);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = '#b45309';
          ctx.beginPath(); ctx.arc(c.x, c.y + 2, 13, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#facc15';
          ctx.beginPath(); ctx.arc(c.x, c.y, 13, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath(); ctx.arc(c.x - 3, c.y - 3, 4, 0, Math.PI * 2); ctx.fill();
        }
      });

      // Drop chute marker at top
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(st.slotX - 8, 52); ctx.lineTo(st.slotX + 8, 52); ctx.lineTo(st.slotX, 68);
      ctx.closePath();
      ctx.fill();

      // Bottom payout chute
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(42, H - 40, W - 84, 30);
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 12px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`COINS LEFT: ${st.credits} · TAP OR SPACE TO DROP`, W / 2, H - 20);
      ctx.textAlign = 'left';

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  useEffect(() => {
    const onMove = (e) => {
      if (paused || !canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      stateRef.current.slotX = Math.max(70, Math.min(W - 70, ((e.clientX - rect.left) / rect.width) * W));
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
        onPointerDown={(e) => {
          const rect = canvasRef.current.getBoundingClientRect();
          dropCoin(((e.clientX - rect.left) / rect.width) * W);
        }}
      />
      <div className="touch-pad">
        <button className="touch-btn wide" onPointerDown={() => dropCoin()}>DROP COIN (SPACE)</button>
      </div>
    </div>
  );
}
