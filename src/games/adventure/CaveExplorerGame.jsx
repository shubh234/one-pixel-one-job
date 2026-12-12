import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';
import { drawSprite, SPRITES, PALETTE } from '../../utils/pixelDraw';

const W = 540;
const H = 340;

export function CaveExplorerGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    py: H / 2,
    vy: 0,
    holding: false,
    caves: [],
    gems: [],
    scroll: 0,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  useEffect(() => {
    const down = (e) => { if (e.code === 'Space' || e.key === 'ArrowUp') { e.preventDefault(); stateRef.current.holding = true; } };
    const up = (e) => { if (e.code === 'Space' || e.key === 'ArrowUp') stateRef.current.holding = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Initialize undulating cave tunnel
    const stInit = stateRef.current;
    if (stInit.caves.length === 0) {
      for (let i = 0; i < 32; i++) {
        stInit.caves.push({ x: i * 20, top: 48, bot: H - 48 });
      }
    }

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      const speed = Math.min(5.6, 3.2 + st.score / 500);
      if (!paused) {
        st.vy += (st.holding ? -0.34 : 0.28) * dt;
        st.vy = Math.max(-5.5, Math.min(5.5, st.vy));
        st.py += st.vy * dt;
        st.scroll += speed * dt;
        st.score += 0.2 * dt;
        setScore(Math.floor(st.score));
        setHudInfo({ level: Math.floor(st.score / 200) + 1 });

        st.caves.forEach((seg) => (seg.x -= speed * dt));
        if (st.caves[0].x < -20) {
          st.caves.shift();
          const last = st.caves[st.caves.length - 1];
          const gap = Math.max(125, 220 - st.score / 25);
          const center = Math.max(95, Math.min(H - 95, (last.top + last.bot) / 2 + (Math.random() - 0.5) * 34));
          st.caves.push({ x: last.x + 20, top: center - gap / 2, bot: center + gap / 2 });
          if (Math.random() < 0.22) {
            st.gems.push({ x: last.x + 20, y: center + (Math.random() - 0.5) * 50 });
          }
        }

        st.gems = st.gems.filter((g) => {
          g.x -= speed * dt;
          if (Math.hypot(g.x - 105, g.y - st.py) < 20) {
            st.score += 40;
            setScore(Math.floor(st.score));
            st.fx.burst(105, st.py, '#38bdf8', 12);
            sound.play('collect');
            return false;
          }
          return g.x > -20;
        });

        const cur = st.caves.find((s) => s.x <= 105 && s.x + 22 >= 105);
        if (cur && (st.py - 11 < cur.top || st.py + 11 > cur.bot)) {
          st.ended = true;
          st.fx.burst(105, st.py, '#ef4444', 20);
          sound.play('hit');
          onGameOver(Math.floor(st.score), 'Crashed into the cavern wall!');
          return;
        }
      }

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);

      // Cavern walls with rocky crust
      st.caves.forEach((s) => {
        ctx.fillStyle = '#451a03';
        ctx.fillRect(s.x, 0, 21, s.top);
        ctx.fillRect(s.x, s.bot, 21, H - s.bot);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(s.x, Math.max(0, s.top - 6), 21, 6);
        ctx.fillRect(s.x, s.bot, 21, 6);
      });

      // Gems
      st.gems.forEach((g) => {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(g.x, g.y - 8); ctx.lineTo(g.x + 7, g.y); ctx.lineTo(g.x, g.y + 8); ctx.lineTo(g.x - 7, g.y);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(g.x - 2, g.y - 3, 3, 3);
      });

      // Jetpack Explorer Sprite
      if (st.holding) {
        ctx.fillStyle = '#f97316';
        ctx.fillRect(92, st.py + 8, 6, 10 + Math.random() * 6);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(93, st.py + 8, 4, 6);
      }
      drawSprite(ctx, SPRITES.hero, PALETTE, 105, st.py, 2.2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(105, st.py - 7, 8, 6);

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
        onPointerDown={() => (stateRef.current.holding = true)}
        onPointerUp={() => (stateRef.current.holding = false)}
        onPointerLeave={() => (stateRef.current.holding = false)}
      />
      <div className="touch-pad">
        <button
          className="touch-btn wide"
          onPointerDown={() => (stateRef.current.holding = true)}
          onPointerUp={() => (stateRef.current.holding = false)}
          onPointerLeave={() => (stateRef.current.holding = false)}
        >
          HOLD TO FLY UP
        </button>
      </div>
    </div>
  );
}
