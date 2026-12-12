import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { diffMult } from '../../utils/difficulty';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 580;
const H = 340;
const FLOOR = 282;

function drawFighter(ctx, f, isPlayer) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);

  const primary = isPlayer ? '#ef4444' : '#3b82f6';
  const gi = isPlayer ? '#f8fafc' : '#1e293b';
  const belt = isPlayer ? '#facc15' : '#a855f7';

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.fillStyle = gi;
  if (f.atkType === 'kick' && f.atk > 0) {
    ctx.fillRect(-10, -24, 9, 24);
    ctx.fillRect(2, -26, 28, 9); // high kick!
  } else {
    const step = Math.sin(f.walk) * 4;
    ctx.fillRect(-10 + step, -24, 9, 24);
    ctx.fillRect(2 - step, -24, 9, 24);
  }

  // Torso + belt
  ctx.fillStyle = gi;
  ctx.fillRect(-12, -52, 24, 28);
  ctx.fillStyle = belt;
  ctx.fillRect(-12, -30, 24, 5);

  // Head + headband
  ctx.fillStyle = '#fed7aa';
  ctx.fillRect(-9, -70, 18, 17);
  ctx.fillStyle = primary;
  ctx.fillRect(-10, -68, 20, 5);
  ctx.fillRect(-16, -65, 7, 4); // headband tails
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(3, -62, 4, 3);

  // Arms / Punch / Block
  if (f.block) {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(10, -56, 7, 30);
  } else if (f.atkType === 'punch' && f.atk > 0) {
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(8, -48, 26, 8);
    ctx.fillStyle = primary;
    ctx.fillRect(28, -50, 9, 11);
  } else {
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(6, -48, 12, 7);
    ctx.fillStyle = primary;
    ctx.fillRect(15, -50, 7, 9);
  }

  ctx.restore();
}

export function IronFistFighterGame({ setScore, paused, onGameOver, setHudInfo, difficulty = 'normal' }) {
  const canvasRef = useRef(null);
  const dm = diffMult(difficulty);
  const keysRef = useRef({});
  const stateRef = useRef({
    p: { x: 150, y: FLOOR, vy: 0, hp: 100, trailHp: 100, atk: 0, atkType: '', block: false, facing: 1, walk: 0, specialCd: 0 },
    c: { x: 430, y: FLOOR, vy: 0, hp: 100, trailHp: 100, atk: 0, atkType: '', block: false, cooldown: 36, facing: -1, walk: 0 },
    projectiles: [],
    sparks: [],
    combo: 0,
    round: 1,
    pWins: 0,
    cWins: 0,
    timer: 60,
    bannerTimer: 45,
    bannerText: 'ROUND 1 - FIGHT!',
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 'RND 1/3', lives: 2 });
  }, [setHudInfo]);

  const attack = (type, dmg, range) => {
    const st = stateRef.current;
    if (paused || st.ended || st.p.atk > 0) return;
    st.p.atk = 15;
    st.p.atkId = (st.p.atkId || 0) + 1;
    st.p.atkType = type;
    sound.play('shoot');
    if (Math.abs(st.p.x - st.c.x) < range && Math.abs(st.p.y - st.c.y) < 48) {
      const actual = st.c.block ? Math.ceil(dmg * 0.25) : dmg;
      st.c.hp = Math.max(0, st.c.hp - actual);
      st.c.x = Math.min(W - 42, Math.max(42, st.c.x + (st.c.x > st.p.x ? 22 : -22)));
      st.combo += 1;
      st.fx.triggerShake(st.c.block ? 3 : 7);
      st.fx.popup(st.c.x, st.c.y - 76, st.combo > 1 ? `${st.combo} HIT!` : `-${actual}`, '#facc15');
      st.fx.burst((st.p.x + st.c.x) / 2, st.c.y - 42, '#facc15', 14);
      st.score += actual * 8;
      setScore(st.score);
      sound.play('score');
    } else {
      st.combo = 0;
    }
  };

  const specialBlast = () => {
    const st = stateRef.current;
    if (paused || st.ended || st.p.specialCd > 0) return;
    st.p.atk = 16;
    st.p.atkId = (st.p.atkId || 0) + 1;
    st.p.atkType = 'punch';
    st.p.specialCd = 90;
    st.projectiles.push({ x: st.p.x + st.p.facing * 24, y: st.p.y - 42, vx: st.p.facing * 6.5, owner: 'p' });
    sound.play('powerUp');
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if (paused) return;
      if (e.key === 'j' || e.key === 'J') attack('punch', 11, 74);
      if (e.key === 'k' || e.key === 'K') attack('kick', 16, 84);
      if (e.key === 'l' || e.key === 'L') specialBlast();
      if ((e.key === 'ArrowUp' || e.key === 'w') && stateRef.current.p.y >= FLOOR) {
        stateRef.current.p.vy = -10;
        sound.play('jump');
      }
    };
    const up = (e) => { keysRef.current[e.key] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const nextRound = (st, playerWon) => {
      if (playerWon) {
        st.pWins += 1;
        st.score += 300;
        setScore(st.score);
        sound.play('levelUp');
      } else {
        st.cWins += 1;
        sound.play('hit');
      }

      if (st.pWins >= 2 || st.cWins >= 2) {
        st.ended = true;
        onGameOver(
          st.score,
          st.pWins >= 2 ? 'K.O.! You won the Iron Fist Championship!' : 'Knocked out in the Iron Fist Arena!',
          st.pWins >= 2 ? 'K.O. CHAMPION!' : 'DEFEATED'
        );
        return;
      }

      st.round += 1;
      st.timer = 60;
      st.bannerTimer = 45;
      st.bannerText = `ROUND ${st.round} - FIGHT!`;
      st.projectiles = [];
      st.p = { x: 150, y: FLOOR, vy: 0, hp: 100, trailHp: 100, atk: 0, atkType: '', block: false, facing: 1, walk: 0, specialCd: 0 };
      st.c = { x: 430, y: FLOOR, vy: 0, hp: 100, trailHp: 100, atk: 0, atkType: '', block: false, cooldown: 32, facing: -1, walk: 0 };
      setHudInfo({ level: `RND ${st.round}/3`, lives: Math.max(0, 2 - st.cWins) });
    };

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        if (st.bannerTimer > 0) st.bannerTimer -= dt;
        st.p.trailHp += (st.p.hp - st.p.trailHp) * 0.12 * dt;
        st.c.trailHp += (st.c.hp - st.c.trailHp) * 0.12 * dt;
        if (st.p.specialCd > 0) st.p.specialCd -= dt;

        st.timer = Math.max(0, st.timer - dt / 60);
        if (st.timer <= 0) {
          nextRound(st, st.p.hp >= st.c.hp);
          return;
        }

        const p = st.p;
        const c = st.c;
        p.block = Boolean(keysRef.current.ArrowDown || keysRef.current.s || keysRef.current.touchBlock);
        const left = keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft;
        const right = keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight;
        if (!p.block) {
          if (left) { p.x = Math.max(36, p.x - 3.6 * dt); p.walk += 0.25 * dt; }
          if (right) { p.x = Math.min(W - 36, p.x + 3.6 * dt); p.walk += 0.25 * dt; }
        }
        p.facing = c.x >= p.x ? 1 : -1;
        c.facing = p.x >= c.x ? 1 : -1;

        p.vy += 0.5 * dt;
        p.y += p.vy * dt;
        if (p.y >= FLOOR) { p.y = FLOOR; p.vy = 0; }
        if (p.atk > 0) p.atk -= dt;
        if (c.atk > 0) c.atk -= dt;

        // Projectiles
        st.projectiles = st.projectiles.filter((proj) => {
          proj.x += proj.vx * dt;
          if (proj.owner === 'p' && Math.abs(proj.x - c.x) < 22 && Math.abs(proj.y - (c.y - 38)) < 32) {
            c.hp = Math.max(0, c.hp - 18);
            st.score += 140;
            setScore(st.score);
            st.fx.burst(proj.x, proj.y, '#38bdf8', 16);
            sound.play('score');
            return false;
          }
          return proj.x > -20 && proj.x < W + 20;
        });

        // Smarter CPU opponent
        const dist = Math.abs(p.x - c.x);
        c.cooldown -= dt;
        // Sticky guard decision per player attack (no frame-by-frame flicker)
        if (p.atk > 8 && dist < 85) {
          if (c.blockFor === undefined || c.blockFor !== p.atkId) {
            c.blockFor = p.atkId;
            c.guard = Math.random() < 0.3 * dm;
          }
        } else if (p.atk <= 0) {
          c.guard = false;
        }
        c.block = Boolean(c.guard);
        if (!c.block && dist > 66) {
          c.x += Math.sign(p.x - c.x) * (2.1 + st.round * 0.25) * dm * dt;
          c.walk += 0.22 * dt;
        }
        // CPU attacks now have a visible wind-up, so they can be blocked, jumped or walked away from
        if (dist < 78 && c.cooldown <= 0 && !c.windup) {
          c.windup = Math.max(6, 12 / dm);
          c.atkType = Math.random() < 0.5 ? 'punch' : 'kick';
          c.cooldown = Math.max(22, (46 - st.round * 5) / dm);
        }
        if (c.windup) {
          c.windup -= dt;
          if (c.windup <= 0) {
            c.windup = 0;
            c.atk = 16;
            const reach = c.atkType === 'kick' ? 86 : 76;
            const airborne = p.y < FLOOR - 28;
            if (Math.abs(p.x - c.x) < reach && !(airborne && c.atkType === 'kick')) {
              const dmg = Math.round((p.block ? 3 : c.atkType === 'kick' ? 13 : 10) * (0.7 + 0.3 * dm));
              p.hp = Math.max(0, p.hp - dmg);
              st.fx.burst(p.x, p.y - 40, p.block ? '#38bdf8' : '#ef4444', 10);
              sound.play('hit');
            } else {
              sound.play('click');
            }
          }
        }

        if (c.hp <= 0) {
          nextRound(st, true);
          return;
        }
        if (p.hp <= 0) {
          nextRound(st, false);
          return;
        }
      }

      ctx.save();
      st.fx.applyShake(ctx);
      // Dojo / rooftop sunset backdrop
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#1e1b4b');
      grad.addColorStop(0.65, '#7c2d12');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Sun & dojo pillars
      ctx.fillStyle = 'rgba(251, 146, 60, 0.35)';
      ctx.beginPath();
      ctx.arc(W / 2, 165, 64, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, FLOOR, W, H - FLOOR);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, FLOOR, W, 3);

      // Twin Tekken-style HUD HP bars
      const drawBar = (x, w, hp, trail, alignRight) => {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x - 2, 18, w + 4, 20);
        const tW = (trail / 100) * w;
        const hW = (hp / 100) * w;
        ctx.fillStyle = '#facc15';
        ctx.fillRect(alignRight ? x + w - tW : x, 20, tW, 16);
        ctx.fillStyle = alignRight ? '#38bdf8' : '#22c55e';
        ctx.fillRect(alignRight ? x + w - hW : x, 20, hW, 16);
      };
      drawBar(22, 224, st.p.hp, st.p.trailHp, true);
      drawBar(334, 224, st.c.hp, st.c.trailHp, false);
      // Telegraph the CPU's incoming attack
      if (st.c.windup > 0) {
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 22px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('!', st.c.x, st.c.y - 96);
        ctx.textAlign = 'left';
      }

      // Center timer box
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(W / 2 - 26, 14, 52, 28);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(W / 2 - 26, 14, 52, 28);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(Math.ceil(st.timer)), W / 2, 34);
      ctx.textAlign = 'left';

      // Fighters
      drawFighter(ctx, st.p, true);
      drawFighter(ctx, st.c, false);

      // Hadouken energy blasts
      for (const proj of st.projectiles) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      if (st.combo >= 2) {
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 16px "Courier New", monospace';
        ctx.fillText(`${st.combo} HIT COMBO!`, 24, 64);
      }

      if (st.bannerTimer > 0) {
        ctx.fillStyle = 'rgba(15,23,42,0.8)';
        ctx.fillRect(W / 2 - 140, 120, 280, 44);
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 20px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(st.bannerText, W / 2, 149);
        ctx.textAlign = 'left';
      }

      st.fx.updateAndDraw(ctx, dt);
      ctx.restore();
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  const setTouch = (k, v) => { keysRef.current[k] = v; };

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => setTouch('touchLeft', true)} onPointerUp={() => setTouch('touchLeft', false)} onPointerLeave={() => setTouch('touchLeft', false)}>LEFT</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>RIGHT</button>
          <button className="touch-btn" onPointerDown={() => { if (stateRef.current.p.y >= FLOOR) stateRef.current.p.vy = -10; }}>JUMP</button>
        </div>
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => attack('punch', 11, 74)}>PUNCH</button>
          <button className="touch-btn" onPointerDown={() => attack('kick', 16, 84)}>KICK</button>
          <button className="touch-btn" onPointerDown={specialBlast}>BLAST</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchBlock', true)} onPointerUp={() => setTouch('touchBlock', false)} onPointerLeave={() => setTouch('touchBlock', false)}>BLOCK</button>
        </div>
      </div>
    </div>
  );
}
