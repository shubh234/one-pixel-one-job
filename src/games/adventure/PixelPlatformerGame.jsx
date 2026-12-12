import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { drawSprite, PALETTE, SPRITES } from '../../utils/pixelDraw';
import { ParticleFX } from '../../utils/canvasFX';

const W = 580;
const H = 340;

const LEVELS = [
  {
    platforms: [
      { x: 0, y: 300, w: 220, h: 40 },
      { x: 260, y: 260, w: 120, h: 18 },
      { x: 410, y: 220, w: 170, h: 120 },
    ],
    coins: [[140, 270], [310, 225], [470, 185]],
    enemies: [{ x: 450, y: 202, min: 420, max: 540, vx: 1.5 }],
    flag: { x: 545, y: 175 },
  },
  {
    platforms: [
      { x: 0, y: 300, w: 140, h: 40 },
      { x: 170, y: 255, w: 95, h: 18 },
      { x: 300, y: 210, w: 95, h: 18 },
      { x: 430, y: 165, w: 150, h: 175 },
    ],
    coins: [[210, 220], [340, 175], [480, 130]],
    enemies: [{ x: 470, y: 147, min: 435, max: 540, vx: 1.8 }],
    flag: { x: 545, y: 120 },
  },
  {
    platforms: [
      { x: 0, y: 300, w: 120, h: 40 },
      { x: 155, y: 265, w: 85, h: 18 },
      { x: 275, y: 220, w: 85, h: 18 },
      { x: 180, y: 165, w: 90, h: 18 },
      { x: 320, y: 125, w: 260, h: 215 },
    ],
    coins: [[195, 235], [220, 135], [400, 95]],
    enemies: [{ x: 390, y: 107, min: 330, max: 510, vx: 2.2 }],
    flag: { x: 545, y: 80 },
  },
];

export function PixelPlatformerGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef(null);

  const loadLevel = (idx, keepScore = 0, lives = 3) => {
    const lv = LEVELS[idx];
    stateRef.current = {
      levelIdx: idx,
      player: { x: 30, y: 250, vx: 0, vy: 0, onGround: false },
      platforms: lv.platforms,
      coins: lv.coins.map(([x, y]) => ({ x, y, taken: false })),
      enemies: lv.enemies.map((e) => ({ ...e })),
      flag: lv.flag,
      score: keepScore,
      lives,
      ended: false,
      fx: new ParticleFX(),
    };
    setHudInfo({ lives, level: `${idx + 1}/3` });
  };

  if (!stateRef.current) loadLevel(0, 0, 3);

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if ((e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') && !paused) {
        e.preventDefault();
        const p = stateRef.current.player;
        if (p.onGround) {
          p.vy = -10.5;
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
        if (keysRef.current.ArrowLeft || keysRef.current.a) p.vx = -4;
        else if (keysRef.current.ArrowRight || keysRef.current.d) p.vx = 4;
        else p.vx = 0;

        p.x = Math.max(0, Math.min(W - 22, p.x + p.vx));
        p.vy += 0.52;
        p.y += p.vy;
        p.onGround = false;

        st.platforms.forEach((pl) => {
          if (p.x + 22 > pl.x && p.x < pl.x + pl.w && p.y + 26 >= pl.y && p.y + 26 <= pl.y + 16 && p.vy >= 0) {
            p.y = pl.y - 26;
            p.vy = 0;
            p.onGround = true;
          }
        });

        st.coins.forEach((c) => {
          if (!c.taken && Math.hypot(p.x + 11 - c.x, p.y + 13 - c.y) < 18) {
            c.taken = true;
            st.score += 50;
            setScore(st.score);
            st.fx.burst(c.x, c.y, '#facc15', 10);
            st.fx.popup(c.x, c.y, '+50', '#facc15');
            sound.play('collect');
          }
        });

        st.enemies.forEach((en) => {
          en.x += en.vx;
          if (en.x < en.min || en.x > en.max) en.vx = -en.vx;
          if (Math.abs(p.x + 11 - en.x) < 18 && Math.abs(p.y + 13 - en.y) < 18) {
            if (p.vy > 1 && p.y + 20 < en.y + 6) {
              en.x = -999;
              p.vy = -8;
              st.score += 100;
              setScore(st.score);
              st.fx.burst(p.x + 11, p.y + 18, '#a855f7', 14);
              st.fx.popup(p.x + 11, p.y, '+100', '#c6f432');
              sound.play('score');
            } else {
              st.lives -= 1;
              sound.play('hit');
              if (st.lives <= 0) {
                st.ended = true;
                onGameOver(st.score, 'Defeated by a pixel slime!');
              } else {
                loadLevel(st.levelIdx, st.score, st.lives);
              }
            }
          }
        });

        if (p.y > H + 30) {
          st.lives -= 1;
          sound.play('hit');
          if (st.lives <= 0) {
            st.ended = true;
            onGameOver(st.score, 'Fell into the abyss!');
          } else {
            loadLevel(st.levelIdx, st.score, st.lives);
          }
        }

        if (Math.hypot(p.x + 11 - st.flag.x, p.y + 13 - (st.flag.y + 20)) < 26) {
          st.score += 150;
          setScore(st.score);
          sound.play('levelUp');
          if (st.levelIdx >= LEVELS.length - 1) {
            st.ended = true;
            onGameOver(st.score, 'Cleared all 3 platformer worlds!', 'VICTORY!');
            return;
          }
          loadLevel(st.levelIdx + 1, st.score, st.lives);
        }
      }

      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, 0, W, H);

      st.platforms.forEach((pl) => {
        ctx.fillStyle = '#15803d';
        ctx.fillRect(pl.x, pl.y, pl.w, 8);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(pl.x, pl.y + 8, pl.w, pl.h - 8);
      });

      st.coins.forEach((c) => {
        if (c.taken) return;
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(c.x, c.y, 7, 0, Math.PI * 2); ctx.fill();
      });

      st.enemies.forEach((en) => {
        if (en.x < -100) return;
        drawSprite(ctx, SPRITES.slime, PALETTE, en.x, en.y, 3);
      });

      // Flag
      ctx.fillStyle = '#fff';
      ctx.fillRect(st.flag.x, st.flag.y, 4, 45);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(st.flag.x + 4, st.flag.y, 18, 12);

      // Player
      drawSprite(ctx, SPRITES.hero, PALETTE, st.player.x + 11, st.player.y + 13, 3);
      st.fx.updateAndDraw(ctx, 1);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-controls">
        <button className="touch-btn" onTouchStart={() => (keysRef.current.ArrowLeft = true)} onTouchEnd={() => (keysRef.current.ArrowLeft = false)} onMouseDown={() => (keysRef.current.ArrowLeft = true)} onMouseUp={() => (keysRef.current.ArrowLeft = false)}>◀</button>
        <button className="touch-btn action" onClick={() => { if (stateRef.current.player.onGround) { stateRef.current.player.vy = -10.5; stateRef.current.player.onGround = false; sound.play('jump'); } }}>JUMP</button>
        <button className="touch-btn" onTouchStart={() => (keysRef.current.ArrowRight = true)} onTouchEnd={() => (keysRef.current.ArrowRight = false)} onMouseDown={() => (keysRef.current.ArrowRight = true)} onMouseUp={() => (keysRef.current.ArrowRight = false)}>▶</button>
      </div>
    </div>
  );
}
