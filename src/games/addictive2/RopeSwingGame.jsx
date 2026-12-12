import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { drawClouds, drawRollingHills, drawSkyBackdrop, ParticleFX } from '../../utils/canvasFX';

const W = 540;
const H = 340;

export function RopeSwingGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    started: true,
    p: { x: 96, y: 175, vx: 3.1, vy: -1.5, trail: [] },
    anchors: [
      { x: 175, y: 58 },
      { x: 335, y: 66 },
      { x: 495, y: 54 },
      { x: 655, y: 68 },
    ],
    coins: [
      { x: 255, y: 150, taken: false },
      { x: 415, y: 135, taken: false },
      { x: 575, y: 160, taken: false },
    ],
    pillars: [
      { x: 260, h: 52 },
      { x: 440, h: 64 },
      { x: 615, h: 48 },
    ],
    grappling: false,
    scroll: 0,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  const startHold = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    st.started = true;
    st.grappling = true;
  };
  const endHold = () => {
    stateRef.current.grappling = false;
  };

  useEffect(() => {
    const down = (e) => {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') {
        e.preventDefault();
        startHold();
      }
    };
    const up = (e) => {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') endHold();
    };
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

      const p = st.p;
      if (!paused && st.started) {
        const anchor = st.anchors.find((a) => a.x >= p.x - 16) || st.anchors[0];
        if (st.grappling && anchor) {
          const dx = anchor.x - p.x;
          const dy = anchor.y - p.y;
          p.vx = Math.min(5.8, Math.max(2.4, p.vx + dx * 0.0026 * dt));
          p.vy += dy * 0.0048 * dt;
          p.vy *= Math.pow(0.985, dt);
        } else {
          p.vy += 0.23 * dt;
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 8) p.trail.shift();

        if (p.x > 190) {
          const shift = p.x - 190;
          p.x -= shift;
          st.scroll += shift;
          st.score += shift * 0.35;
          setScore(Math.floor(st.score));
          setHudInfo({ level: Math.floor(st.score / 250) + 1 });

          st.anchors.forEach((a) => (a.x -= shift));
          st.anchors = st.anchors.filter((a) => a.x > -40);
          while (st.anchors.length < 5) {
            const lastX = Math.max(...st.anchors.map((a) => a.x));
            st.anchors.push({ x: lastX + 145 + Math.random() * 45, y: 48 + Math.random() * 42 });
          }

          st.coins.forEach((c) => (c.x -= shift));
          st.coins = st.coins.filter((c) => c.x > -30 && !c.taken);
          while (st.coins.length < 4) {
            const lastX = st.coins.length ? Math.max(...st.coins.map((c) => c.x)) : 320;
            st.coins.push({ x: lastX + 145 + Math.random() * 60, y: 115 + Math.random() * 90, taken: false });
          }

          st.pillars.forEach((pl) => (pl.x -= shift));
          st.pillars = st.pillars.filter((pl) => pl.x > -50);
          while (st.pillars.length < 4) {
            const lastX = st.pillars.length ? Math.max(...st.pillars.map((pl) => pl.x)) : 360;
            st.pillars.push({ x: lastX + 165 + Math.random() * 60, h: 42 + Math.random() * 48 });
          }
        }

        // Coin pickup
        st.coins.forEach((c) => {
          if (!c.taken && Math.hypot(p.x - c.x, p.y - c.y) < 20) {
            c.taken = true;
            st.score += 25;
            setScore(Math.floor(st.score));
            st.fx.burst(c.x, c.y, '#facc15', 12);
            sound.play('collect');
          }
        });

        // Pillar / Pit collision
        const hitPillar = st.pillars.some((pl) => p.x + 8 > pl.x && p.x - 8 < pl.x + 26 && p.y + 12 > H - pl.h);
        if (p.y > H - 10 || p.y < -30 || hitPillar) {
          st.ended = true;
          st.fx.burst(p.x, p.y, '#ef4444', 18);
          sound.play('hit');
          onGameOver(Math.floor(st.score), hitPillar ? 'Crashed into a canyon spire!' : 'Fell into the canyon!');
          return;
        }
      }

      // Rich twilight sky + clouds + parallax canyon hills
      drawSkyBackdrop(ctx, W, H, '#1e1b4b', '#7c2d12');
      drawClouds(ctx, W, st.scroll * 0.25);
      drawRollingHills(ctx, W, H, st.scroll * 0.45, '#312e81', '#1e1b4b');

      // Canyon pillars with spikes
      st.pillars.forEach((pl) => {
        ctx.fillStyle = '#334155';
        ctx.fillRect(pl.x, H - pl.h, 26, pl.h);
        ctx.fillStyle = '#475569';
        ctx.fillRect(pl.x + 3, H - pl.h + 4, 6, pl.h - 4);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(pl.x, H - pl.h);
        ctx.lineTo(pl.x + 13, H - pl.h - 10);
        ctx.lineTo(pl.x + 26, H - pl.h);
        ctx.closePath();
        ctx.fill();
      });

      // Gold grapple hooks
      const activeAnchor = st.anchors.find((a) => a.x >= p.x - 16) || st.anchors[0];
      st.anchors.forEach((a) => {
        const isTarget = a === activeAnchor;
        ctx.fillStyle = isTarget ? 'rgba(250, 204, 21, 0.25)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.arc(a.x, a.y, isTarget ? 14 : 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isTarget ? '#facc15' : '#94a3b8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(a.x, a.y, 7, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Grapple rope
      if (st.grappling && activeAnchor) {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(p.x + 4, p.y - 8);
        ctx.lineTo(activeAnchor.x, activeAnchor.y);
        ctx.stroke();
      }

      // Coins
      st.coins.forEach((c) => {
        if (c.taken) return;
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(c.x, c.y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(c.x - 2, c.y - 4, 3, 8);
      });

      // Motion trail
      p.trail.forEach((t, i) => {
        ctx.fillStyle = `rgba(239, 68, 68, ${(i + 1) * 0.05})`;
        ctx.fillRect(t.x - 6, t.y - 6, 8, 8);
      });

      // Pixel Ninja / Swinger character (NOT a ball!)
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.max(-0.45, Math.min(0.45, p.vy * 0.06)));
      // Flowing red scarf
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-18, -10, 12, 4);
      ctx.fillRect(-22, -8, 6, 3);
      // Body & legs
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-6, -4, 12, 12);
      ctx.fillRect(-6, 8, 5, 7);
      ctx.fillRect(2, 6, 5, 7);
      // Head + headband + eyes
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-7, -15, 14, 11);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-7, -13, 14, 3);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(2, -10, 4, 3);
      // Reaching arm
      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(4, st.grappling ? -14 : -2, 5, 8);
      ctx.restore();

      if (false && !st.started) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fillRect(W / 2 - 140, H / 2 - 32, 280, 62);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.strokeRect(W / 2 - 140, H / 2 - 32, 280, 62);
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 16px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('ROPE SWING READY', W / 2, H / 2 - 6);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px "Courier New", monospace';
        ctx.fillText('HOLD SPACE OR TOUCH TO GRAPPLE!', W / 2, H / 2 + 16);
        ctx.textAlign = 'left';
      }

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="game-canvas"
        onPointerDown={startHold}
        onPointerUp={endHold}
        onPointerLeave={endHold}
      />
      <div className="touch-pad">
        <button className="touch-btn wide" onPointerDown={startHold} onPointerUp={endHold} onPointerLeave={endHold}>
          HOLD TO SWING
        </button>
      </div>
    </div>
  );
}
