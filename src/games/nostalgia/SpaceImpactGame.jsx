import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';
import { drawSprite, SPRITES, PALETTE } from '../../utils/pixelDraw';

const W = 540;
const H = 320;

export function SpaceImpactGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    px: 64,
    py: H / 2,
    bullets: [],
    enemies: [],
    ebullets: [],
    pickups: [],
    beams: [],
    boss: null,
    shotCd: 0,
    invuln: 0,
    specials: 3,
    spreadT: 0,
    spawnT: 18,
    kills: 0,
    stage: 1,
    lives: 3,
    score: 0,
    scroll: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 3, level: 1 });
  }, [setHudInfo]);

  const fireSpecial = () => {
    const st = stateRef.current;
    if (paused || st.ended || st.specials <= 0) return;
    st.specials -= 1;
    st.beams.push({ x: st.px + 24, y: st.py, life: 18 });
    sound.play('powerUp');
    // Damage all enemies in the horizontal corridor
    st.enemies.forEach((e) => {
      if (Math.abs(e.y - st.py) < 38) {
        e.hp -= 5;
        st.fx.burst(e.x, e.y, '#fde047', 10);
      }
    });
    if (st.boss && Math.abs(st.boss.y - st.py) < 50) {
      st.boss.hp -= 6;
      st.fx.burst(st.boss.x, st.boss.y, '#fde047', 16);
    }
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      keysRef.current[e.code] = true;
      if (e.code === 'Space') e.preventDefault();
      if ((e.key === 'x' || e.key === 'X') && !paused) {
        e.preventDefault();
        fireSpecial();
      }
    };
    const up = (e) => {
      keysRef.current[e.key] = false;
      keysRef.current[e.code] = false;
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

      if (!paused) {
        st.scroll += 2.2 * dt;
        if (st.shotCd > 0) st.shotCd -= dt;
        if (st.invuln > 0) st.invuln -= dt;
        if (st.spreadT > 0) st.spreadT -= dt;

        const spd = 4.4 * dt;
        if (keysRef.current.ArrowUp || keysRef.current.w || keysRef.current.touchUp) st.py = Math.max(28, st.py - spd);
        if (keysRef.current.ArrowDown || keysRef.current.s || keysRef.current.touchDown) st.py = Math.min(H - 28, st.py + spd);
        if (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft) st.px = Math.max(24, st.px - spd);
        if (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight) st.px = Math.min(W * 0.62, st.px + spd);

        // Hold Space or touchFire for continuous Space Impact laser fire
        if ((keysRef.current.Space || keysRef.current.touchFire) && st.shotCd <= 0) {
          st.shotCd = 9;
          st.bullets.push({ x: st.px + 20, y: st.py, vx: 9.8, vy: 0 });
          if (st.spreadT > 0) {
            st.bullets.push({ x: st.px + 18, y: st.py - 4, vx: 9.4, vy: -1.6 });
            st.bullets.push({ x: st.px + 18, y: st.py + 4, vx: 9.4, vy: 1.6 });
          }
          sound.play('shoot');
        }

        // Spawn formations
        if (!st.boss) {
          st.spawnT -= dt;
          if (st.spawnT <= 0) {
            st.spawnT = Math.max(26, 56 - st.stage * 5);
            const roll = Math.random();
            if (roll < 0.35) {
              // 3-ship sine wave squadron
              const baseY = 64 + Math.random() * (H - 128);
              for (let i = 0; i < 3; i++) {
                st.enemies.push({
                  kind: 'sine',
                  x: W + 24 + i * 32,
                  y: baseY,
                  baseY,
                  phase: i * 0.7,
                  vx: -(2.3 + st.stage * 0.2),
                  hp: 1,
                  fireCd: 80 + i * 20,
                });
              }
            } else if (roll < 0.7) {
              // Armored gunship
              st.enemies.push({
                kind: 'gunship',
                x: W + 28,
                y: 50 + Math.random() * (H - 100),
                vx: -(1.6 + st.stage * 0.15),
                hp: 2 + Math.floor(st.stage / 2),
                fireCd: 48,
              });
            } else {
              // Fast diver
              st.enemies.push({
                kind: 'diver',
                x: W + 24,
                y: 40 + Math.random() * (H - 80),
                vx: -(3.6 + st.stage * 0.25),
                hp: 1,
                fireCd: 999,
              });
            }
          }
        } else {
          // Boss AI
          const b = st.boss;
          b.t += dt;
          b.y = H / 2 + Math.sin(b.t * 0.035) * (H * 0.3);
          b.fireT -= dt;
          if (b.fireT <= 0) {
            b.fireT = Math.max(24, 46 - st.stage * 4);
            st.ebullets.push({ x: b.x - 28, y: b.y - 16, vx: -4.4, vy: -0.6 });
            st.ebullets.push({ x: b.x - 32, y: b.y, vx: -4.8, vy: 0 });
            st.ebullets.push({ x: b.x - 28, y: b.y + 16, vx: -4.4, vy: 0.6 });
          }
          if (b.hp <= 0) {
            st.score += 600 * st.stage;
            setScore(st.score);
            st.fx.burst(b.x, b.y, '#ef4444', 32);
            st.fx.burst(b.x - 16, b.y + 10, '#facc15', 20);
            st.boss = null;
            st.stage += 1;
            st.kills = 0;
            st.specials = Math.min(5, st.specials + 1);
            setHudInfo({ lives: st.lives, level: st.stage });
            sound.play('levelUp');
          }
        }

        // Update bullets
        st.bullets = st.bullets.filter((b) => {
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (st.boss && b.x >= st.boss.x - 30 && b.x <= st.boss.x + 28 && Math.abs(b.y - st.boss.y) < 38) {
            st.boss.hp -= 1;
            st.fx.burst(b.x, b.y, '#facc15', 6);
            sound.play('click');
            return false;
          }
          for (const e of st.enemies) {
            if (e.hp > 0 && Math.abs(b.x - e.x) < 16 && Math.abs(b.y - e.y) < 15) {
              e.hp -= 1;
              st.fx.burst(b.x, b.y, '#fde047', 6);
              if (e.hp <= 0) {
                st.kills += 1;
                st.score += e.kind === 'gunship' ? 100 : 50;
                setScore(st.score);
                st.fx.burst(e.x, e.y, '#4ade80', 14);
                sound.play('score');
                if (Math.random() < 0.22) {
                  const kinds = ['spread', 'missile', 'life'];
                  st.pickups.push({ x: e.x, y: e.y, kind: kinds[Math.floor(Math.random() * kinds.length)] });
                }
                if (st.kills >= 14 && !st.boss) {
                  const maxHp = 18 + st.stage * 8;
                  st.boss = { x: W - 66, y: H / 2, t: 0, hp: maxHp, maxHp, fireT: 40 };
                }
              }
              return false;
            }
          }
          return b.x < W + 16 && b.y > -10 && b.y < H + 10;
        });

        // Update enemies
        st.enemies = st.enemies.filter((e) => {
          if (e.hp <= 0) return false;
          e.x += e.vx * dt;
          if (e.kind === 'sine') {
            e.phase += 0.08 * dt;
            e.y = e.baseY + Math.sin(e.phase) * 34;
          } else if (e.kind === 'diver') {
            e.y += Math.sign(st.py - e.y) * 0.9 * dt;
          }
          e.fireCd -= dt;
          if (e.fireCd <= 0 && e.x < W - 40) {
            e.fireCd = e.kind === 'gunship' ? 70 : 120;
            st.ebullets.push({ x: e.x - 14, y: e.y, vx: -4.2, vy: 0 });
          }
          if (st.invuln <= 0 && Math.abs(e.x - st.px) < 20 && Math.abs(e.y - st.py) < 16) {
            e.hp = 0;
            st.lives -= 1;
            st.invuln = 70;
            setHudInfo({ lives: st.lives, level: st.stage });
            st.fx.burst(st.px, st.py, '#ef4444', 20);
            sound.play('hit');
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, 'Your starfighter was destroyed!');
            }
          }
          return e.x > -28;
        });

        // Update enemy bullets
        st.ebullets = st.ebullets.filter((eb) => {
          eb.x += eb.vx * dt;
          eb.y += eb.vy * dt;
          if (st.invuln <= 0 && Math.abs(eb.x - st.px) < 15 && Math.abs(eb.y - st.py) < 12) {
            st.lives -= 1;
            st.invuln = 70;
            setHudInfo({ lives: st.lives, level: st.stage });
            st.fx.burst(st.px, st.py, '#ef4444', 16);
            sound.play('hit');
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, 'Shot down by alien plasma!');
            }
            return false;
          }
          return eb.x > -12 && eb.y > 0 && eb.y < H;
        });

        // Pickups
        st.pickups = st.pickups.filter((p) => {
          p.x -= 1.8 * dt;
          if (Math.abs(p.x - st.px) < 20 && Math.abs(p.y - st.py) < 20) {
            if (p.kind === 'spread') st.spreadT = 600;
            else if (p.kind === 'missile') st.specials = Math.min(5, st.specials + 1);
            else if (p.kind === 'life') {
              st.lives = Math.min(5, st.lives + 1);
              setHudInfo({ lives: st.lives, level: st.stage });
            }
            st.score += 75;
            setScore(st.score);
            sound.play('powerUp');
            st.fx.burst(p.x, p.y, '#38bdf8', 12);
            return false;
          }
          return p.x > -16;
        });

        st.beams = st.beams.filter((bm) => {
          bm.life -= dt;
          return bm.life > 0;
        });
      }

      // Render space + parallax stars + rocky cavern rim on stage 2+
      ctx.fillStyle = '#050814';
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 42; i++) {
        const sx = ((i * 97 - st.scroll * ((i % 3) + 1) * 0.45) % W + W) % W;
        const sy = (i * 53) % H;
        ctx.fillStyle = i % 3 === 0 ? '#bae6fd' : 'rgba(255,255,255,0.45)';
        ctx.fillRect(sx, sy, i % 4 === 0 ? 3 : 2, 2);
      }

      if (st.stage >= 2) {
        ctx.fillStyle = '#1e293b';
        for (let x = -(st.scroll % 24); x < W + 24; x += 24) {
          const hTop = 10 + Math.abs(Math.sin((x + st.scroll) * 0.03)) * 10;
          const hBot = 10 + Math.abs(Math.cos((x + st.scroll) * 0.03)) * 10;
          ctx.fillRect(x, 0, 25, hTop);
          ctx.fillRect(x, H - hBot, 25, hBot);
        }
      }

      // Mega Beam
      st.beams.forEach((bm) => {
        ctx.fillStyle = 'rgba(250,204,21,0.35)';
        ctx.fillRect(bm.x, bm.y - 16, W - bm.x, 32);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(bm.x, bm.y - 6, W - bm.x, 12);
      });

      // Pickups
      st.pickups.forEach((p) => {
        ctx.fillStyle = p.kind === 'life' ? '#ef4444' : p.kind === 'spread' ? '#38bdf8' : '#facc15';
        ctx.fillRect(p.x - 9, p.y - 9, 18, 18);
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(p.kind === 'life' ? '+' : p.kind === 'spread' ? 'S' : 'M', p.x - 4, p.y + 4);
      });

      // Boss (detailed pixel dreadnought + HP bar)
      if (st.boss) {
        const b = st.boss;
        ctx.fillStyle = '#581c87';
        ctx.fillRect(b.x - 22, b.y - 34, 46, 68);
        ctx.fillStyle = '#9333ea';
        ctx.fillRect(b.x - 32, b.y - 20, 32, 40);
        ctx.fillStyle = '#c084fc';
        ctx.fillRect(b.x - 16, b.y - 42, 18, 10);
        ctx.fillRect(b.x - 16, b.y + 32, 18, 10);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(b.x - 28, b.y - 8, 14, 16);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(b.x - 36, b.y - 18, 8, 6);
        ctx.fillRect(b.x - 36, b.y + 12, 8, 6);
        // Boss HP bar
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(W / 2 - 90, 10, 180, 10);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(W / 2 - 88, 12, Math.max(0, (176 * b.hp) / b.maxHp), 6);
      }

      // Alien Sprites (animated 2-frame pixel art)
      const frame2 = Math.floor(st.scroll / 14) % 2 === 0;
      st.enemies.forEach((e) => {
        if (e.kind === 'sine') {
          drawSprite(ctx, frame2 ? SPRITES.alienPod1 : SPRITES.alienPod2, PALETTE, e.x, e.y, 2.5);
        } else if (e.kind === 'gunship') {
          drawSprite(ctx, SPRITES.gunship, PALETTE, e.x, e.y, 2.8);
        } else {
          drawSprite(ctx, SPRITES.alien, { ...PALETTE, G: '#f97316' }, e.x, e.y, 2.4);
        }
      });

      // Player Starfighter (Nokia Space Impact crisp sprite)
      if (st.invuln <= 0 || Math.floor(st.invuln / 4) % 2 === 0) {
        drawSprite(ctx, SPRITES.spaceImpactShip, PALETTE, st.px, st.py, 3);
      }

      // Player & Enemy lasers
      ctx.fillStyle = '#fde047';
      st.bullets.forEach((b) => ctx.fillRect(b.x - 5, b.y - 2, 10, 4));
      ctx.fillStyle = '#f43f5e';
      st.ebullets.forEach((eb) => ctx.fillRect(eb.x - 4, eb.y - 3, 8, 6));

      // HUD Specials counter
      ctx.fillStyle = 'rgba(15,23,42,0.72)';
      ctx.fillRect(8, 8, 132, 22);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(`BEAM [X]: ${st.specials}`, 16, 23);

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  const setTouch = (k, v) => { keysRef.current[k] = v; };

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => setTouch('touchUp', true)} onPointerUp={() => setTouch('touchUp', false)} onPointerLeave={() => setTouch('touchUp', false)}>UP</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchDown', true)} onPointerUp={() => setTouch('touchDown', false)} onPointerLeave={() => setTouch('touchDown', false)}>DOWN</button>
          <button className="touch-btn wide" onPointerDown={() => setTouch('touchFire', true)} onPointerUp={() => setTouch('touchFire', false)} onPointerLeave={() => setTouch('touchFire', false)}>FIRE</button>
          <button className="touch-btn" onPointerDown={fireSpecial}>BEAM</button>
        </div>
      </div>
    </div>
  );
}
