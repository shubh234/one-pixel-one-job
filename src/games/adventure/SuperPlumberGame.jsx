import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { drawClouds, drawRollingHills, drawSkyBackdrop, ParticleFX } from '../../utils/canvasFX';

const W = 600;
const H = 340;
const GROUND_Y = 286;

function makeWorld(stage = 1, carryBig = false, carryLives = 3, carryScore = 0) {
  const shift = (stage - 1) * 40;
  return {
    stage,
    camX: 0,
    p: {
      x: 56,
      y: GROUND_Y - (carryBig ? 36 : 26),
      vx: 0,
      vy: 0,
      dir: 1,
      onGround: false,
      big: carryBig,
      invuln: 0,
      walk: 0,
    },
    pits: stage === 1
      ? [{ x: 460, w: 68 }, { x: 930, w: 76 }]
      : [{ x: 380, w: 72 }, { x: 740, w: 80 }, { x: 1120, w: 76 }],
    blocks: [
      { x: 170, y: 196, w: 28, h: 28, type: 'q', item: 'coin', used: false, bump: 0 },
      { x: 226, y: 196, w: 28, h: 28, type: 'brick', used: false, broken: false, bump: 0 },
      { x: 254, y: 196, w: 28, h: 28, type: 'q', item: 'mushroom', used: false, bump: 0 },
      { x: 282, y: 196, w: 28, h: 28, type: 'brick', used: false, broken: false, bump: 0 },
      { x: 254, y: 112, w: 28, h: 28, type: 'q', item: 'coin', used: false, bump: 0 },
      { x: 565, y: 196, w: 28, h: 28, type: 'brick', used: false, broken: false, bump: 0 },
      { x: 593, y: 196, w: 28, h: 28, type: 'q', item: 'coin', used: false, bump: 0 },
      { x: 621, y: 196, w: 28, h: 28, type: 'brick', used: false, broken: false, bump: 0 },
      { x: 810, y: 168, w: 28, h: 28, type: 'brick', used: false, broken: false, bump: 0 },
      { x: 838, y: 168, w: 28, h: 28, type: 'q', item: 'mushroom', used: false, bump: 0 },
      { x: 1035, y: 196, w: 28, h: 28, type: 'q', item: 'coin', used: false, bump: 0 },
      { x: 1063, y: 196, w: 28, h: 28, type: 'brick', used: false, broken: false, bump: 0 },
    ],
    pipes: [
      { x: 350, y: GROUND_Y - 48, w: 44, h: 48 },
      { x: 675, y: GROUND_Y - 64, w: 44, h: 64 },
      { x: 880, y: GROUND_Y - 56, w: 44, h: 56 },
    ],
    coins: [
      { x: 184, y: 158, taken: false },
      { x: 268, y: 74, taken: false },
      { x: 486, y: 190, taken: false },
      { x: 512, y: 190, taken: false },
      { x: 607, y: 158, taken: false },
      { x: 960, y: 184, taken: false },
      { x: 1049, y: 158, taken: false },
    ],
    mushrooms: [],
    popCoins: [],
    enemies: [
      { x: 300, y: GROUND_Y - 20, vx: -1.1 - stage * 0.15, type: 'goomba', alive: true, shell: false },
      { x: 620, y: GROUND_Y - 20, vx: -1.2 - stage * 0.15, type: 'koopa', alive: true, shell: false },
      { x: 760, y: GROUND_Y - 20, vx: -1.25 - stage * 0.15, type: 'goomba', alive: true, shell: false },
      { x: 1020 + shift * 0.2, y: GROUND_Y - 20, vx: -1.35 - stage * 0.15, type: 'koopa', alive: true, shell: false },
    ],
    flagX: 1260,
    flagSlide: 0,
    score: carryScore,
    lives: carryLives,
    ended: false,
    fx: new ParticleFX(),
  };
}

export function SuperPlumberGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef(makeWorld(1));

  useEffect(() => {
    setHudInfo({ lives: 3, level: '1-1' });
  }, [setHudInfo]);

  const jump = () => {
    const st = stateRef.current;
    if (paused || st.ended || st.flagSlide > 0) return;
    if (st.p.onGround) {
      st.p.vy = -10.2;
      st.p.onGround = false;
      sound.play('jump');
    }
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if ((e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') && !paused) {
        e.preventDefault();
        jump();
      }
    };
    const up = (e) => {
      keysRef.current[e.key] = false;
      // Variable jump height!
      if ((e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') && stateRef.current.p.vy < -4.2) {
        stateRef.current.p.vy = -4.2;
      }
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const overPit = (pits, x, w) =>
      pits.some((pit) => x + 4 > pit.x && x + w - 4 < pit.x + pit.w);

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      const p = st.p;
      const pH = p.big ? 36 : 26;
      const pW = 22;

      if (!paused) {
        if (st.flagSlide > 0) {
          st.flagSlide += dt;
          p.y = Math.min(GROUND_Y - pH, p.y + 3 * dt);
          if (st.flagSlide > 50) {
            const nextStage = st.stage + 1;
            if (nextStage > 3) {
              st.ended = true;
              sound.play('levelUp');
              onGameOver(st.score + 1000, 'Cleared World 1-1 through 1-3! Mushroom Kingdom saved!', 'WORLD CLEAR!');
              return;
            }
            stateRef.current = makeWorld(nextStage, p.big, st.lives, st.score + 500);
            setScore(stateRef.current.score);
            setHudInfo({ lives: st.lives, level: `1-${nextStage}` });
            sound.play('levelUp');
          }
        } else {
          if (p.invuln > 0) p.invuln -= dt;

          const left = keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft;
          const right = keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight;
          if (left) {
            p.vx = Math.max(-3.8, p.vx - 0.42 * dt);
            p.dir = -1;
            p.walk += 0.28 * dt;
          } else if (right) {
            p.vx = Math.min(3.8, p.vx + 0.42 * dt);
            p.dir = 1;
            p.walk += 0.28 * dt;
          } else {
            p.vx *= Math.pow(0.8, dt);
            if (Math.abs(p.vx) < 0.08) p.vx = 0;
          }

          p.x = Math.max(0, p.x + p.vx * dt);
          const solids = [
            ...st.blocks.filter((b) => !b.broken),
            ...st.pipes,
          ];

          for (const s of solids) {
            if (p.x + pW > s.x && p.x < s.x + s.w && p.y + pH > s.y + 3 && p.y < s.y + s.h - 3) {
              if (p.vx > 0) p.x = s.x - pW;
              else if (p.vx < 0) p.x = s.x + s.w;
              p.vx = 0;
            }
          }

          p.vy = Math.min(11, p.vy + 0.46 * dt);
          p.y += p.vy * dt;
          p.onGround = false;

          if (p.y + pH >= GROUND_Y && !overPit(st.pits, p.x, pW)) {
            p.y = GROUND_Y - pH;
            p.vy = 0;
            p.onGround = true;
          }

          for (const s of solids) {
            if (p.x + pW > s.x + 2 && p.x < s.x + s.w - 2) {
              if (p.vy >= 0 && p.y + pH >= s.y && p.y + pH <= s.y + 14) {
                p.y = s.y - pH;
                p.vy = 0;
                p.onGround = true;
              } else if (p.vy < 0 && p.y <= s.y + s.h && p.y >= s.y + s.h - 14) {
                p.y = s.y + s.h;
                p.vy = 1;
                if (s.type && !s.used) {
                  s.bump = 8;
                  if (s.type === 'q') {
                    s.used = true;
                    if (s.item === 'mushroom') {
                      st.mushrooms.push({ x: s.x + 4, y: s.y - 22, vx: 1.5, vy: 0, active: true });
                      sound.play('powerUp');
                    } else {
                      st.score += 100;
                      setScore(st.score);
                      st.popCoins.push({ x: s.x + 14, y: s.y - 8, vy: -4.2, life: 26 });
                      sound.play('collect');
                    }
                  } else if (s.type === 'brick') {
                    if (p.big) {
                      s.broken = true;
                      st.score += 50;
                      setScore(st.score);
                      st.fx.burst(s.x + 14, s.y + 14, '#b45309', 14);
                      sound.play('hit');
                    } else {
                      sound.play('click');
                    }
                  }
                }
              }
            }
          }

          // Pit fall
          if (p.y > H + 20) {
            st.lives -= 1;
            setHudInfo({ lives: st.lives, level: `1-${st.stage}` });
            sound.play('hit');
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, 'Fell into a pit!');
              return;
            }
            p.x = Math.max(40, st.camX + 40);
            p.y = 80;
            p.vx = 0;
            p.vy = 0;
            p.big = false;
            p.invuln = 70;
          }

          st.blocks.forEach((b) => { if (b.bump > 0) b.bump = Math.max(0, b.bump - 0.9 * dt); });

          // Mushrooms
          st.mushrooms.forEach((m) => {
            if (!m.active) return;
            m.x += m.vx * dt;
            m.vy = Math.min(8, m.vy + 0.35 * dt);
            m.y += m.vy * dt;
            if (m.y + 20 >= GROUND_Y && !overPit(st.pits, m.x, 20)) {
              m.y = GROUND_Y - 20;
              m.vy = 0;
            }
            if (Math.abs((p.x + pW / 2) - (m.x + 10)) < 20 && Math.abs((p.y + pH / 2) - (m.y + 10)) < 22) {
              m.active = false;
              if (!p.big) {
                p.big = true;
                p.y -= 10;
              }
              st.score += 250;
              setScore(st.score);
              st.fx.burst(m.x + 10, m.y + 10, '#ef4444', 14);
              sound.play('powerUp');
            }
          });

          // Enemies
          st.enemies.forEach((g) => {
            if (!g.alive) return;
            g.x += g.vx * dt;
            if (g.x < 120 || g.x > st.flagX - 50) g.vx *= -1;
            st.pipes.forEach((pipe) => {
              if (g.x + 20 > pipe.x && g.x < pipe.x + pipe.w) g.vx *= -1;
            });

            if (p.x + pW > g.x && p.x < g.x + 20 && p.y + pH > g.y && p.y < g.y + 20) {
              if (p.vy > 0 && p.y + pH - p.vy * dt <= g.y + 10) {
                p.vy = -7.6;
                st.score += 100;
                setScore(st.score);
                sound.play('score');
                if (g.type === 'koopa' && !g.shell) {
                  g.shell = true;
                  g.vx = p.x < g.x ? 4.2 : -4.2;
                } else {
                  g.alive = false;
                  st.fx.burst(g.x + 10, g.y + 10, '#92400e', 10);
                }
              } else if (p.invuln <= 0) {
                if (p.big) {
                  p.big = false;
                  p.invuln = 80;
                  sound.play('hit');
                } else {
                  st.lives -= 1;
                  p.invuln = 80;
                  setHudInfo({ lives: st.lives, level: `1-${st.stage}` });
                  sound.play('hit');
                  if (st.lives <= 0) {
                    st.ended = true;
                    onGameOver(st.score, 'Tagged by a Goomba or Koopa!');
                  }
                }
              }
            }
          });

          // Coins
          st.coins.forEach((c) => {
            if (!c.taken && Math.hypot(p.x + 11 - c.x, p.y + pH / 2 - c.y) < 18) {
              c.taken = true;
              st.score += 50;
              setScore(st.score);
              st.fx.burst(c.x, c.y, '#facc15', 10);
              sound.play('collect');
            }
          });

          // Flagpole trigger
          if (p.x + pW >= st.flagX) {
            st.flagSlide = 1;
            p.x = st.flagX - 10;
            p.vx = 0;
            sound.play('score');
          }

          st.camX = Math.max(0, Math.min(820, p.x - W * 0.36));
        }
      }

      // Render sky, clouds, hills
      drawSkyBackdrop(ctx, W, H, st.stage === 2 ? '#0f172a' : '#3b82f6', st.stage === 2 ? '#1e293b' : '#93c5fd');
      drawClouds(ctx, W, st.camX * 0.35);
      drawRollingHills(ctx, W, GROUND_Y, st.camX * 0.5, st.stage === 2 ? '#1e293b' : '#4ade80', st.stage === 2 ? '#0f172a' : '#22c55e');

      ctx.save();
      ctx.translate(-st.camX, 0);

      // Ground & pits
      ctx.fillStyle = st.stage === 2 ? '#334155' : '#9a3412';
      ctx.fillRect(0, GROUND_Y, 1500, H - GROUND_Y);
      ctx.fillStyle = st.stage === 2 ? '#38bdf8' : '#22c55e';
      ctx.fillRect(0, GROUND_Y, 1500, 8);
      st.pits.forEach((pit) => {
        ctx.fillStyle = st.stage === 2 ? '#020617' : '#3b82f6';
        ctx.fillRect(pit.x, GROUND_Y, pit.w, H - GROUND_Y);
      });

      // Blocks
      st.blocks.forEach((b) => {
        if (b.broken) return;
        const by = b.y - b.bump;
        ctx.fillStyle = b.type === 'q' ? (b.used ? '#64748b' : '#f59e0b') : '#b45309';
        ctx.fillRect(b.x, by, b.w, b.h);
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x, by, b.w, b.h);
        if (b.type === 'q' && !b.used) {
          ctx.fillStyle = '#fffbeb';
          ctx.font = 'bold 16px "Courier New", monospace';
          ctx.fillText('?', b.x + 9, by + 20);
        }
      });

      // Pipes
      st.pipes.forEach((pipe) => {
        ctx.fillStyle = '#16a34a';
        ctx.fillRect(pipe.x + 3, pipe.y + 12, pipe.w - 6, pipe.h - 12);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(pipe.x + 7, pipe.y + 12, 7, pipe.h - 12);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(pipe.x, pipe.y, pipe.w, 13);
        ctx.strokeStyle = '#14532d';
        ctx.lineWidth = 2;
        ctx.strokeRect(pipe.x, pipe.y, pipe.w, 13);
      });

      // Coins & Pop-coins
      st.coins.forEach((c) => {
        if (c.taken) return;
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, 7, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(c.x - 2, c.y - 5, 3, 10);
      });
      st.popCoins = st.popCoins.filter((pc) => {
        pc.y += pc.vy * dt;
        pc.vy += 0.25 * dt;
        pc.life -= dt;
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.ellipse(pc.x, pc.y, 6, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        return pc.life > 0;
      });

      // Mushrooms
      st.mushrooms.forEach((m) => {
        if (!m.active) return;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(m.x + 10, m.y + 8, 10, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(m.x + 4, m.y + 2, 4, 4);
        ctx.fillRect(m.x + 12, m.y + 3, 4, 4);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(m.x + 5, m.y + 9, 10, 10);
      });

      // Enemies (Goomba & Koopa)
      st.enemies.forEach((g) => {
        if (!g.alive) return;
        if (g.type === 'goomba') {
          ctx.fillStyle = '#92400e';
          ctx.beginPath();
          ctx.arc(g.x + 10, g.y + 8, 10, Math.PI, 0);
          ctx.fill();
          ctx.fillRect(g.x + 3, g.y + 8, 14, 9);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(g.x + 4, g.y + 6, 4, 4);
          ctx.fillRect(g.x + 12, g.y + 6, 4, 4);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(g.x + 5, g.y + 7, 2, 3);
          ctx.fillRect(g.x + 13, g.y + 7, 2, 3);
        } else {
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(g.x + 2, g.y + (g.shell ? 6 : 2), 16, g.shell ? 14 : 14);
          ctx.strokeStyle = '#14532d';
          ctx.strokeRect(g.x + 2, g.y + (g.shell ? 6 : 2), 16, g.shell ? 14 : 14);
          if (!g.shell) {
            ctx.fillStyle = '#fde047';
            ctx.fillRect(g.x + (g.vx > 0 ? 14 : 0), g.y - 3, 7, 8);
          }
        }
      });

      // Flagpole + Castle
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(st.flagX, GROUND_Y - 155, 5, 155);
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(st.flagX + 2.5, GROUND_Y - 158, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      const flagY = st.flagSlide > 0 ? Math.min(GROUND_Y - 26, GROUND_Y - 148 + st.flagSlide * 2.4) : GROUND_Y - 148;
      ctx.fillRect(st.flagX - 28, flagY, 28, 18);

      // Castle
      ctx.fillStyle = '#9ca3af';
      ctx.fillRect(st.flagX + 55, GROUND_Y - 82, 74, 82);
      ctx.fillStyle = '#4b5563';
      ctx.fillRect(st.flagX + 80, GROUND_Y - 38, 24, 38);

      // Plumber hero (flickers when invulnerable)
      if (Math.floor(p.invuln / 4) % 2 === 0) {
        const px = p.x;
        const py = p.y;
        const hScale = p.big ? 1.35 : 1;
        ctx.save();
        ctx.translate(px + pW / 2, py + pH);
        ctx.scale(p.dir, hScale);
        // Red cap
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-10, -26, 20, 6);
        ctx.fillRect(-6, -28, 14, 3);
        // Face + mustache
        ctx.fillStyle = '#fed7aa';
        ctx.fillRect(-7, -20, 15, 8);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(3, -18, 3, 3);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(1, -14, 7, 2);
        // Blue overalls + red shirt
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-8, -12, 16, 6);
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(-8, -8, 16, 6);
        // Animated boots
        const stride = p.onGround && Math.abs(p.vx) > 0.3 ? Math.sin(p.walk) * 4 : 0;
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-8 + stride, -3, 7, 4);
        ctx.fillRect(1 - stride, -3, 7, 4);
        ctx.restore();
      }

      st.fx.updateAndDraw(ctx, dt);
      ctx.restore();
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  const setTouch = (k, val) => { keysRef.current[k] = val; };

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => setTouch('touchLeft', true)} onPointerUp={() => setTouch('touchLeft', false)} onPointerLeave={() => setTouch('touchLeft', false)}>LEFT</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>RIGHT</button>
          <button className="touch-btn wide" onPointerDown={jump}>JUMP</button>
        </div>
      </div>
    </div>
  );
}
