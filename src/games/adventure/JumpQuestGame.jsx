import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { drawSprite, PALETTE, SPRITES } from '../../utils/pixelDraw';
import { ParticleFX } from '../../utils/canvasFX';

const W = 400;
const H = 440;

export function JumpQuestGame({ setScore, paused, onGameOver }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    player: { x: W / 2, y: H - 80, vx: 0, vy: 0, onGround: false },
    platforms: Array.from({ length: 8 }, (_, i) => ({
      x: i === 0 ? 120 : 40 + Math.random() * 240,
      y: H - 40 - i * 58,
      w: i === 0 ? 160 : 88,
      bounce: i > 0 && Math.random() < 0.25,
    })),
    lavaY: H + 30,
    maxHeight: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if ((e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') && !paused) {
        e.preventDefault();
        const p = stateRef.current.player;
        if (p.onGround) {
          p.vy = -11.5;
          p.onGround = false;
          sound.play('jump');
        }
      }
    };
    const up = (e) => { keysRef.current[e.key] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf;

    const loop = () => {
      raf = requestAnimationFrame(loop);
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        const p = st.player;
        if (keysRef.current.ArrowLeft || keysRef.current.a) p.vx = -4.8;
        else if (keysRef.current.ArrowRight || keysRef.current.d) p.vx = 4.8;
        else p.vx = 0;

        p.x = (p.x + p.vx + W) % W;
        p.vy += 0.48;
        p.y += p.vy;
        p.onGround = false;

        st.platforms.forEach((pl) => {
          if (p.vy >= 0 && p.x + 14 > pl.x && p.x - 14 < pl.x + pl.w && p.y + 18 >= pl.y && p.y + 18 <= pl.y + 14) {
            p.y = pl.y - 18;
            if (pl.bounce) {
              p.vy = -14.5;
              st.fx.burst(p.x, pl.y, '#22c55e', 10);
              sound.play('score');
            } else {
              p.vy = 0;
              p.onGround = true;
            }
          }
        });

        // Scroll camera upward
        if (p.y < H * 0.42) {
          const shift = H * 0.42 - p.y;
          p.y += shift;
          st.lavaY += shift;
          st.maxHeight += shift;
          setScore(Math.floor(st.maxHeight));
          st.platforms.forEach((pl) => (pl.y += shift));
          st.platforms = st.platforms.filter((pl) => pl.y < H + 20);
          while (st.platforms.length < 8) {
            const topY = Math.min(...st.platforms.map((pl) => pl.y));
            st.platforms.push({
              x: 20 + Math.random() * (W - 120),
              y: topY - (52 + Math.random() * 18),
              w: 84,
              bounce: Math.random() < 0.25,
            });
          }
        }

        st.lavaY -= 0.42;
        if (p.y + 18 > st.lavaY || p.y > H + 30) {
          st.ended = true;
          sound.play('hit');
          onGameOver(Math.floor(st.maxHeight), 'Swallowed by the rising lava!');
          return;
        }
      }

      ctx.fillStyle = '#1c1917';
      ctx.fillRect(0, 0, W, H);

      st.platforms.forEach((pl) => {
        ctx.fillStyle = pl.bounce ? '#22c55e' : '#a8a29e';
        ctx.fillRect(pl.x, pl.y, pl.w, 10);
      });

      // Player
      drawSprite(ctx, SPRITES.hero, PALETTE, st.player.x, st.player.y + 6, 3);

      // Lava
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(0, st.lavaY, W, H - st.lavaY + 40);
      st.fx.updateAndDraw(ctx, 1);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paused, onGameOver, setScore]);

  return (
    <div className="game-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-controls">
        <button className="touch-btn" onTouchStart={() => (keysRef.current.ArrowLeft = true)} onTouchEnd={() => (keysRef.current.ArrowLeft = false)} onMouseDown={() => (keysRef.current.ArrowLeft = true)} onMouseUp={() => (keysRef.current.ArrowLeft = false)}>◀</button>
        <button className="touch-btn action" onClick={() => { const p = stateRef.current.player; if (p.onGround) { p.vy = -11.5; p.onGround = false; sound.play('jump'); } }}>JUMP</button>
        <button className="touch-btn" onTouchStart={() => (keysRef.current.ArrowRight = true)} onTouchEnd={() => (keysRef.current.ArrowRight = false)} onMouseDown={() => (keysRef.current.ArrowRight = true)} onMouseUp={() => (keysRef.current.ArrowRight = false)}>▶</button>
      </div>
    </div>
  );
}
