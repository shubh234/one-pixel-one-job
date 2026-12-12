import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';
import { drawSprite, SPRITES, PALETTE } from '../../utils/pixelDraw';

const W = 440;
const H = 460;
const SKIER_Y = 128;

export function SkiFreeGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    px: W / 2,
    lean: 0, // -2, -1, 0, 1, 2
    tuck: false,
    air: 0,
    flip: 0,
    tracks: [],
    obstacles: [],
    gates: [],
    movers: [], // dogs & other skiers
    yeti: { active: false, x: W / 2, y: -60, anim: 0 },
    spawnT: 14,
    gateT: 90,
    dist: 0,
    bonus: 0,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: '0m' });
  }, [setHudInfo]);

  const doTrickOrJump = () => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    if (st.air > 0 && st.flip === 0) {
      st.flip = 1;
      st.bonus += 150;
      sound.play('powerUp');
      st.fx.burst(st.px, SKIER_Y - 12, '#facc15', 14);
    } else if (st.air <= 0) {
      st.air = 18;
      sound.play('jump');
    }
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if (e.code === 'Space' && !paused) {
        e.preventDefault();
        doTrickOrJump();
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

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        const left = keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft;
        const right = keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight;
        st.tuck = !!(keysRef.current.ArrowDown || keysRef.current.s || keysRef.current.f || keysRef.current.touchTuck);
        const brake = !!(keysRef.current.ArrowUp || keysRef.current.w);

        if (left) {
          st.lean = st.tuck ? -1 : -2;
          st.px -= (st.tuck ? 3.2 : 4.2) * dt;
        } else if (right) {
          st.lean = st.tuck ? 1 : 2;
          st.px += (st.tuck ? 3.2 : 4.2) * dt;
        } else {
          st.lean = 0;
        }
        st.px = Math.max(22, Math.min(W - 22, st.px));

        const baseSpd = 3.2 + Math.min(2.2, st.dist / 900);
        const speed = st.tuck ? baseSpd * 1.45 : brake ? baseSpd * 0.65 : baseSpd;

        if (st.air > 0) {
          st.air = Math.max(0, st.air - dt);
          if (st.air === 0) st.flip = 0;
        } else {
          st.tracks.push({ x: st.px, y: SKIER_Y + 10, lean: st.lean });
        }

        // Scroll ski tracks up
        st.tracks = st.tracks
          .map((t) => ({ ...t, y: t.y - speed * dt }))
          .filter((t) => t.y > -10);

        st.dist += speed * 0.4 * dt;
        st.score = Math.floor(st.dist) + st.bonus;
        setScore(st.score);
        setHudInfo({ level: `${Math.floor(st.dist)}m` });

        // Abominable Snowman appears at 500m and periodically chases!
        if (st.dist > 500 && !st.yeti.active) {
          st.yeti = { active: true, x: st.px < W / 2 ? W - 30 : 30, y: -32, anim: 0 };
          sound.play('powerUp');
        }
        if (st.yeti.active) {
          st.yeti.anim += 0.2 * dt;
          const chaseX = st.px - st.yeti.x;
          st.yeti.x += Math.sign(chaseX) * Math.min(Math.abs(chaseX), 2.8 * dt);
          // Yeti catches up if you don't tuck, falls behind if you tuck!
          const yetiRelY = st.tuck ? -1.4 : 0.75;
          st.yeti.y += yetiRelY * dt;
          if (Math.hypot(st.yeti.x - st.px, st.yeti.y - SKIER_Y) < 20 && st.air <= 0) {
            st.ended = true;
            st.fx.burst(st.px, SKIER_Y, '#ef4444', 24);
            sound.play('hit');
            onGameOver(st.score, `Eaten by the Abominable Snowman at ${Math.floor(st.dist)}m!`);
            return;
          }
          if (st.yeti.y < -120) {
            // Outran the Yeti! Bonus & reset for next ambush
            st.bonus += 250;
            st.yeti.y = -50;
            st.yeti.x = Math.random() < 0.5 ? 24 : W - 24;
          }
        }

        // Spawn obstacles
        st.spawnT -= dt;
        if (st.spawnT <= 0) {
          st.spawnT = 13 + Math.random() * 14;
          const r = Math.random();
          const type = r < 0.14 ? 'ramp' : r < 0.28 ? 'mogul' : r < 0.48 ? 'rock' : r < 0.56 ? 'deadtree' : 'tree';
          st.obstacles.push({ x: 24 + Math.random() * (W - 48), y: H + 24, type });
          if (Math.random() < 0.16) {
            st.movers.push({
              kind: Math.random() < 0.5 ? 'dog' : 'skier',
              x: Math.random() < 0.5 ? 10 : W - 10,
              y: H + 20,
              vx: Math.random() < 0.5 ? 1.8 : -1.8,
            });
          }
        }

        // Spawn Slalom Gates
        st.gateT -= dt;
        if (st.gateT <= 0) {
          st.gateT = 110;
          const gx = 70 + Math.random() * (W - 140);
          st.gates.push({ x: gx, y: H + 24, w: 68, passed: false, color: Math.random() < 0.5 ? '#ef4444' : '#2563eb' });
        }

        // Update Gates
        st.gates = st.gates.filter((g) => {
          g.y -= speed * dt;
          if (!g.passed && Math.abs(g.y - SKIER_Y) < 12) {
            g.passed = true;
            if (Math.abs(st.px - g.x) < g.w / 2) {
              st.bonus += 100;
              sound.play('collect');
              st.fx.burst(st.px, SKIER_Y, '#22c55e', 10);
            }
          }
          return g.y > -24;
        });

        // Update Movers (Dogs & Skiers)
        st.movers = st.movers.filter((m) => {
          m.x += m.vx * dt;
          m.y -= (m.kind === 'skier' ? speed * 0.5 : speed) * dt;
          if (st.air <= 0 && Math.abs(m.x - st.px) < 14 && Math.abs(m.y - SKIER_Y) < 14) {
            st.ended = true;
            st.fx.burst(st.px, SKIER_Y, '#ef4444', 18);
            sound.play('hit');
            onGameOver(st.score, `Collided with a ${m.kind} at ${Math.floor(st.dist)}m!`);
          }
          return m.y > -24 && m.x > -20 && m.x < W + 20;
        });

        // Update Obstacles
        st.obstacles = st.obstacles.filter((o) => {
          o.y -= speed * dt;
          if (Math.abs(o.x - st.px) < 15 && Math.abs(o.y - SKIER_Y) < 14) {
            if (o.type === 'ramp') {
              st.air = 30;
              st.bonus += 50;
              st.fx.burst(st.px, SKIER_Y, '#facc15', 12);
              sound.play('jump');
              return false;
            } else if (o.type === 'mogul') {
              if (st.air <= 0) {
                st.air = 12;
                sound.play('click');
              }
            } else if (st.air <= 0) {
              st.ended = true;
              st.fx.burst(st.px, SKIER_Y, '#ef4444', 18);
              sound.play('hit');
              onGameOver(st.score, `Crashed into a ${o.type} at ${Math.floor(st.dist)}m!`);
            }
          }
          return o.y > -30;
        });
      }

      // Render crisp snowy slope
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, W, H);

      // Ski tracks
      ctx.fillStyle = '#cbd5e1';
      st.tracks.forEach((t) => {
        ctx.fillRect(t.x - 5 + t.lean * 1.5, t.y, 2, 4);
        ctx.fillRect(t.x + 3 + t.lean * 1.5, t.y, 2, 4);
      });

      // Slalom Gates
      st.gates.forEach((g) => {
        const lx = g.x - g.w / 2;
        const rx = g.x + g.w / 2;
        ctx.fillStyle = g.color;
        ctx.fillRect(lx - 2, g.y - 18, 3, 20);
        ctx.fillRect(rx - 2, g.y - 18, 3, 20);
        ctx.fillRect(lx, g.y - 18, 10, 7);
        ctx.fillRect(rx, g.y - 18, 10, 7);
      });

      // Obstacles
      st.obstacles.forEach((o) => {
        if (o.type === 'tree') {
          ctx.fillStyle = '#14532d';
          ctx.beginPath(); ctx.moveTo(o.x, o.y - 22); ctx.lineTo(o.x + 12, o.y); ctx.lineTo(o.x - 12, o.y); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#15803d';
          ctx.beginPath(); ctx.moveTo(o.x, o.y - 14); ctx.lineTo(o.x + 14, o.y + 8); ctx.lineTo(o.x - 14, o.y + 8); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#78350f';
          ctx.fillRect(o.x - 2, o.y + 8, 4, 6);
        } else if (o.type === 'deadtree') {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(o.x - 2, o.y - 14, 4, 24);
          ctx.fillRect(o.x - 8, o.y - 8, 6, 3);
          ctx.fillRect(o.x + 2, o.y - 4, 6, 3);
        } else if (o.type === 'rock') {
          ctx.fillStyle = '#64748b';
          ctx.fillRect(o.x - 10, o.y - 5, 20, 12);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(o.x - 7, o.y - 7, 12, 6);
        } else if (o.type === 'mogul') {
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(o.x, o.y + 4, 12, Math.PI, 0);
          ctx.stroke();
        } else {
          // Rainbow Jump Ramp
          ctx.fillStyle = '#ef4444'; ctx.fillRect(o.x - 16, o.y - 5, 32, 3);
          ctx.fillStyle = '#facc15'; ctx.fillRect(o.x - 16, o.y - 2, 32, 3);
          ctx.fillStyle = '#38bdf8'; ctx.fillRect(o.x - 16, o.y + 1, 32, 3);
        }
      });

      // Dogs & Other Skiers
      st.movers.forEach((m) => {
        if (m.kind === 'dog') {
          ctx.fillStyle = '#92400e';
          ctx.fillRect(m.x - 7, m.y - 4, 14, 8);
          ctx.fillRect(m.x + (m.vx > 0 ? 5 : -9), m.y - 8, 6, 6);
        } else {
          ctx.fillStyle = '#16a34a';
          ctx.fillRect(m.x - 5, m.y - 8, 10, 12);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(m.x - 6, m.y + 4, 3, 8);
          ctx.fillRect(m.x + 3, m.y + 4, 3, 8);
        }
      });

      // Abominable Snowman (Yeti 2-frame pixel sprite)
      if (st.yeti.active) {
        const yFrame = Math.floor(st.yeti.anim) % 2 === 0 ? SPRITES.yeti1 : SPRITES.yeti2;
        drawSprite(ctx, yFrame, PALETTE, st.yeti.x, st.yeti.y, 3);
      }

      // Skier Sprite (pixel-art skier with lean & flip)
      const airLift = st.air > 0 ? Math.sin((st.air / 30) * Math.PI) * 22 : 0;
      const sy = SKIER_Y - airLift;
      if (airLift > 0) {
        ctx.fillStyle = 'rgba(15,23,42,0.18)';
        ctx.fillRect(st.px - 8, SKIER_Y + 10, 16, 4);
      }
      const rot = st.flip > 0 ? (1 - st.air / 30) * Math.PI * 2 : 0;
      const spr = st.lean === 0 ? SPRITES.skierStraight : SPRITES.skierLean;
      drawSprite(ctx, spr, PALETTE, st.px, sy, 2.5, st.lean > 0, rot);

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  const setTouch = (k, v) => { keysRef.current[k] = v; };

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => setTouch('touchLeft', true)} onPointerUp={() => setTouch('touchLeft', false)} onPointerLeave={() => setTouch('touchLeft', false)}>LEFT</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchTuck', true)} onPointerUp={() => setTouch('touchTuck', false)} onPointerLeave={() => setTouch('touchTuck', false)}>TUCK</button>
          <button className="touch-btn" onPointerDown={doTrickOrJump}>JUMP/FLIP</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>RIGHT</button>
        </div>
      </div>
    </div>
  );
}
