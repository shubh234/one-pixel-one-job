import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { drawClouds, drawSkyBackdrop, ParticleFX } from '../../utils/canvasFX';

const W = 400;
const H = 480;
const GROUND_H = 56;
const PLAY_H = H - GROUND_H;
const BIRD_X = 104;

export function FlappyFlightGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    phase: 'playing', // 'playing' | 'dying'
    birdY: PLAY_H / 2 - 12,
    vy: -3.0,
    rot: 0,
    wingPhase: 0,
    pipes: [],
    popups: [],
    spawnDist: 0,
    scroll: 0,
    flash: 0,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  const flap = () => {
    const st = stateRef.current;
    if (paused || st.ended || st.phase === 'dying') return;
    if (st.phase === 'ready') {
      st.phase = 'playing';
      st.spawnDist = 140;
    }
    st.vy = -6.2;
    st.wingPhase = Math.PI;
    sound.play('jump');
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        flap();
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

      if (st.flash > 0) st.flash = Math.max(0, st.flash - 0.1 * dt);

      if (!paused) {
        st.wingPhase += 0.35 * dt;

        if (st.phase === 'ready') {
          st.scroll += 1.8 * dt;
          st.birdY = PLAY_H / 2 - 12 + Math.sin(st.wingPhase * 0.45) * 6;
          st.rot = 0;
        } else if (st.phase === 'playing') {
          const pipeSpeed = Math.min(3.5, 2.25 + st.score * 0.025);
          st.scroll += pipeSpeed * dt;
          st.vy = Math.min(9.5, st.vy + 0.31 * dt);
          st.birdY += st.vy * dt;

          // Authentic Flappy Bird pitch rotation
          if (st.vy < 1.5) {
            st.rot = Math.max(-0.44, st.rot - 0.16 * dt);
          } else {
            st.rot = Math.min(Math.PI / 2, st.rot + 0.085 * dt);
          }

          st.spawnDist += pipeSpeed * dt;
          const gapSpacing = Math.max(168, 205 - st.score * 0.6);
          if (st.spawnDist >= gapSpacing) {
            st.spawnDist = 0;
            const gap = Math.max(108, 128 - Math.floor(st.score / 10) * 3);
            const minY = 66 + gap / 2;
            const maxY = PLAY_H - 66 - gap / 2;
            const gapY = minY + Math.random() * (maxY - minY);
            st.pipes.push({ x: W + 24, gapY, gap, passed: false });
          }

          const triggerDeath = (reason) => {
            st.phase = 'dying';
            st.flash = 1;
            st.vy = Math.max(0, st.vy);
            sound.play('hit');
            st.fx.burst(BIRD_X, st.birdY, '#fde047', 16);
            st.deathReason = reason;
          };

          st.pipes = st.pipes.filter((p) => {
            p.x -= pipeSpeed * dt;
            if (!p.passed && p.x + 26 < BIRD_X) {
              p.passed = true;
              st.score += 1;
              st.fx.burst(BIRD_X, st.birdY - 12, '#fde047', 8);
              st.popups.push({ x: BIRD_X + 6, y: st.birdY - 24, life: 28, text: '+1' });
              setScore(st.score);
              setHudInfo({ level: Math.floor(st.score / 10) + 1 });
              sound.play('score');
            }

            const hitX = BIRD_X + 11 > p.x && BIRD_X - 11 < p.x + 52;
            const topH = p.gapY - p.gap / 2;
            const botY = p.gapY + p.gap / 2;
            if (hitX && (st.birdY - 9 < topH || st.birdY + 9 > botY)) {
              triggerDeath('Clipped a green pipe! Tap early before the gap.');
            }
            return p.x > -64;
          });

          if (st.birdY < 10) {
            st.birdY = 10;
            st.vy = 0;
          }
          if (st.birdY + 11 >= PLAY_H) {
            st.birdY = PLAY_H - 11;
            st.ended = true;
            st.flash = 1;
            sound.play('hit');
            onGameOver(st.score, `${st.score >= 40 ? '🏆 PLATINUM' : st.score >= 30 ? '🥇 GOLD' : st.score >= 20 ? '🥈 SILVER' : st.score >= 10 ? '🥉 BRONZE' : 'No'} medal · ${'Crashed into the ground!'}`);
          }
        } else if (st.phase === 'dying') {
          st.vy = Math.min(11, st.vy + 0.45 * dt);
          st.birdY += st.vy * dt;
          st.rot = Math.min(Math.PI / 2, st.rot + 0.14 * dt);
          if (st.birdY + 11 >= PLAY_H) {
            st.birdY = PLAY_H - 11;
            st.ended = true;
            onGameOver(st.score, `${st.score >= 40 ? '🏆 PLATINUM' : st.score >= 30 ? '🥇 GOLD' : st.score >= 20 ? '🥈 SILVER' : st.score >= 10 ? '🥉 BRONZE' : 'No'} medal · ${st.deathReason || 'Crashed!'}`);
          }
        }
      }

      // Sky & distant cityscape silhouette
      drawSkyBackdrop(ctx, W, PLAY_H, '#4ec0ca', '#9ae6ea');
      drawClouds(ctx, W, st.scroll * 0.35);

      ctx.fillStyle = '#83d8cf';
      for (let i = 0; i < 10; i++) {
        const bx = ((i * 52 - (st.scroll * 0.25) % 52) + W + 52) % (W + 52) - 52;
        const bh = 38 + ((i * 23) % 36);
        ctx.fillRect(bx, PLAY_H - bh, 42, bh);
        ctx.fillStyle = '#a7e8e1';
        ctx.fillRect(bx + 6, PLAY_H - bh + 6, 8, 8);
        ctx.fillRect(bx + 22, PLAY_H - bh + 6, 8, 8);
        ctx.fillRect(bx + 6, PLAY_H - bh + 20, 8, 8);
        ctx.fillStyle = '#83d8cf';
      }

      // Bushes along horizon
      ctx.fillStyle = '#5cb85c';
      for (let i = 0; i < 12; i++) {
        const x = ((i * 44 - (st.scroll * 0.5) % 44) + W + 44) % (W + 44) - 44;
        ctx.beginPath();
        ctx.arc(x + 22, PLAY_H, 22, Math.PI, 0);
        ctx.fill();
      }

      // Outlined retro green pipes
      st.pipes.forEach((p) => {
        const topH = p.gapY - p.gap / 2;
        const botY = p.gapY + p.gap / 2;
        const botH = PLAY_H - botY;

        const drawPipe = (x, y, w, h, lipAtBottom) => {
          if (h <= 0) return;
          ctx.fillStyle = '#243b12';
          ctx.fillRect(x, y, w, h);
          ctx.fillStyle = '#73bf2e';
          ctx.fillRect(x + 2, y, w - 4, h);
          ctx.fillStyle = '#9ce659';
          ctx.fillRect(x + 6, y, 8, h);
          ctx.fillStyle = '#558c22';
          ctx.fillRect(x + w - 12, y, 8, h);

          const lipY = lipAtBottom ? y + h - 22 : y;
          ctx.fillStyle = '#243b12';
          ctx.fillRect(x - 4, lipY, w + 8, 22);
          ctx.fillStyle = '#73bf2e';
          ctx.fillRect(x - 2, lipY + 2, w + 4, 18);
          ctx.fillStyle = '#9ce659';
          ctx.fillRect(x + 2, lipY + 2, 9, 18);
          ctx.fillStyle = '#558c22';
          ctx.fillRect(x + w - 9, lipY + 2, 9, 18);
        };

        drawPipe(p.x, 0, 52, topH, true);
        drawPipe(p.x, botY, 52, botH, false);
      });

      // Scrolling striped ground
      ctx.fillStyle = '#ded895';
      ctx.fillRect(0, PLAY_H, W, GROUND_H);
      ctx.fillStyle = '#243b12';
      ctx.fillRect(0, PLAY_H, W, 3);
      ctx.fillStyle = '#73bf2e';
      ctx.fillRect(0, PLAY_H + 3, W, 13);
      ctx.fillStyle = '#9ce659';
      for (let x = -((st.scroll) % 24); x < W + 24; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, PLAY_H + 16);
        ctx.lineTo(x + 12, PLAY_H + 3);
        ctx.lineTo(x + 20, PLAY_H + 3);
        ctx.lineTo(x + 8, PLAY_H + 16);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#d0c874';
      ctx.fillRect(0, PLAY_H + 16, W, 4);

      // Detailed Flappy Bird sprite with rotation + wing flap
      ctx.save();
      ctx.translate(BIRD_X, st.birdY);
      ctx.rotate(st.rot);

      // Outline + body
      ctx.fillStyle = '#241c11';
      ctx.fillRect(-15, -11, 30, 22);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-13, -9, 26, 18);
      // Belly highlight
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-10, -7, 16, 6);
      // Tail feathers
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(-17, -4, 4, 8);
      // Eye
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, -8, 10, 10);
      ctx.fillStyle = '#241c11';
      ctx.fillRect(8, -5, 3, 4);
      // Orange beak (upper + lower lip)
      ctx.fillStyle = '#241c11';
      ctx.fillRect(10, 0, 11, 8);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(11, 1, 9, 3);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(11, 5, 8, 2);
      // Animated flapping wing
      const wingY = Math.sin(st.wingPhase) * 3;
      ctx.fillStyle = '#241c11';
      ctx.fillRect(-11, -2 + wingY, 14, 10);
      ctx.fillStyle = '#fffbeb';
      ctx.fillRect(-9, 0 + wingY, 10, 6);

      ctx.restore();

      // Big centered arcade score
      ctx.font = 'bold 34px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1e293b';
      ctx.fillText(String(st.score), W / 2 + 2, 54);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(String(st.score), W / 2, 52);
      ctx.textAlign = 'left';

      st.fx.updateAndDraw(ctx, dt);
      st.popups = st.popups.filter((pop) => {
        pop.y -= 0.7 * dt;
        pop.life -= dt;
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 13px "Courier New", monospace';
        ctx.fillText(pop.text, pop.x, pop.y);
        return pop.life > 0;
      });

      if (st.flash > 0) {
        ctx.fillStyle = `rgba(255,255,255,${st.flash * 0.75})`;
        ctx.fillRect(0, 0, W, H);
      }
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="game-canvas"
        onPointerDown={flap}
      />
      <div className="touch-pad">
        <button className="touch-btn wide" onPointerDown={flap}>FLAP / SPACE</button>
      </div>
    </div>
  );
}
