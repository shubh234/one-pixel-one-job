import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { diffMult } from '../../utils/difficulty';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 400;
const H = 480;
const GOAL_HALF = 58;

export function AirHockeyGame({ setScore, paused, onGameOver, setHudInfo, difficulty = 'normal' }) {
  const canvasRef = useRef(null);
  const dm = diffMult(difficulty);
  const keysRef = useRef({});
  const stateRef = useRef({
    player: { x: W / 2, y: H - 74, r: 22, vx: 0, vy: 0 },
    cpu: { x: W / 2, y: 74, r: 22, vx: 0, vy: 0 },
    puck: { x: W / 2, y: H / 2, r: 14, vx: 2.5, vy: 3.4, trail: [] },
    pGoals: 0,
    cGoals: 0,
    goalFreeze: 0,
    stuckTimer: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 5, level: 1 });
  }, [setHudInfo]);

  const movePlayer = (clientX, clientY) => {
    if (paused || stateRef.current.ended || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * W;
    const ny = ((clientY - rect.top) / rect.height) * H;
    const pl = stateRef.current.player;
    // Store a target; the game loop sweeps the mallet toward it in small sub-steps so fast
    // flicks can't tunnel through the puck, and velocity naturally drops to 0 when the pointer rests.
    pl.tx = Math.max(pl.r + 12, Math.min(W - pl.r - 12, nx));
    pl.ty = Math.max(H / 2 + pl.r + 4, Math.min(H - pl.r - 12, ny));
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const collideMallet = (mallet, isPlayer) => {
      const p = stateRef.current.puck;
      const dx = p.x - mallet.x;
      const dy = p.y - mallet.y;
      const dist = Math.hypot(dx, dy) || 0.01;
      const minD = p.r + mallet.r;
      if (dist < minD) {
        const nx = dx / dist;
        const ny = dy / dist;
        p.x = mallet.x + nx * (minD + 1);
        p.y = mallet.y + ny * (minD + 1);
        const speed = Math.min(10.5, Math.max(5.4, Math.hypot(p.vx, p.vy) * 1.06 + Math.hypot(mallet.vx, mallet.vy) * 0.4));
        p.vx = nx * speed + mallet.vx * 0.28;
        p.vy = ny * speed + mallet.vy * 0.28;
        stateRef.current.fx.burst(p.x, p.y, isPlayer ? '#ef4444' : '#38bdf8', 10);
        sound.play(isPlayer ? 'collect' : 'move');
      }
    };

    const drawMallet = (x, y, r, color, rim) => {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.arc(x + 2, y + 4, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = rim;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, r - 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
    };

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        if (st.goalFreeze > 0) {
          st.goalFreeze -= dt;
          // Let the player reposition freely during the post-goal pause (puck is at centre, out of reach)
          if (st.player.tx !== undefined) {
            st.player.x = st.player.tx;
            st.player.y = st.player.ty;
          }
          st.player.vx = 0;
          st.player.vy = 0;
        } else {
          const cpu = st.cpu;
          const p = st.puck;
          const targetX = p.y < H / 2 ? p.x : W / 2 + (p.x - W / 2) * 0.4;
          const puckInCorner = (p.x < 45 || p.x > W - 45) && p.y < 55;
          const targetY = puckInCorner ? 88 : (p.y < H / 2 && p.vy < 0 && p.y > cpu.y ? Math.max(46, Math.min(H / 2 - 30, p.y - 12)) : 74);
          const dxC = targetX - cpu.x;
          const dyC = targetY - cpu.y;
          cpu.vx = Math.sign(dxC) * Math.min(Math.abs(dxC), 3.6 * dm * dt);
          cpu.vy = Math.sign(dyC) * Math.min(Math.abs(dyC), 2.8 * dm * dt);
          cpu.x = Math.max(cpu.r + 12, Math.min(W - cpu.r - 12, cpu.x + cpu.vx));
          cpu.y = Math.max(cpu.r + 12, Math.min(H / 2 - cpu.r - 4, cpu.y + cpu.vy));

          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > 7) p.trail.shift();

          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= Math.pow(0.996, dt);
          p.vy *= Math.pow(0.996, dt);

          // Sweep the player's mallet toward the pointer target in sub-steps (anti-tunnelling)
          const pl = st.player;
          const k = keysRef.current;
          const kx = (k.ArrowRight || k.d ? 1 : 0) - (k.ArrowLeft || k.a ? 1 : 0);
          const ky = (k.ArrowDown || k.s ? 1 : 0) - (k.ArrowUp || k.w ? 1 : 0);
          if (kx || ky) {
            const kl = Math.hypot(kx, ky);
            pl.tx = Math.max(pl.r + 12, Math.min(W - pl.r - 12, (pl.tx ?? pl.x) + (kx / kl) * 6.5 * dt));
            pl.ty = Math.max(H / 2 + pl.r + 4, Math.min(H - pl.r - 12, (pl.ty ?? pl.y) + (ky / kl) * 6.5 * dt));
          }
          const tx = pl.tx ?? pl.x;
          const ty = pl.ty ?? pl.y;
          const mdx = tx - pl.x;
          const mdy = ty - pl.y;
          const mDist = Math.hypot(mdx, mdy);
          const steps = Math.max(1, Math.ceil(mDist / 8));
          pl.vx = mdx / Math.max(dt, 0.5);
          pl.vy = mdy / Math.max(dt, 0.5);
          for (let i = 0; i < steps; i++) {
            pl.x += mdx / steps;
            pl.y += mdy / steps;
            collideMallet(pl, true);
          }
          collideMallet(st.cpu, false);

          // Hard cap so a wild flick can't launch the puck through the CPU mallet or walls
          const capSpd = Math.hypot(p.vx, p.vy);
          if (capSpd > 13) { p.vx = (p.vx / capSpd) * 13; p.vy = (p.vy / capSpd) * 13; }

          // Minimum puck speed floor so puck never stalls mid-rink
          const curSpd = Math.hypot(p.vx, p.vy);
          if (curSpd > 0.01 && curSpd < 2.2) {
            p.vx = (p.vx / curSpd) * 2.2;
            p.vy = (p.vy / curSpd) * 2.2;
          } else if (curSpd <= 0.01) {
            p.vx = 2.0;
            p.vy = 2.0;
          }

          if (p.x < p.r + 10) { p.x = p.r + 10; p.vx = Math.abs(p.vx); sound.play('click'); }
          if (p.x > W - p.r - 10) { p.x = W - p.r - 10; p.vx = -Math.abs(p.vx); sound.play('click'); }

          const inGoalX = Math.abs(p.x - W / 2) < GOAL_HALF;
          if (p.y < p.r + 10) {
            if (inGoalX) {
              st.pGoals += 1;
              setScore(st.pGoals * 100);
              setHudInfo({ lives: Math.max(0, 5 - st.cGoals), level: st.pGoals + 1 });
              st.fx.burst(p.x, 16, '#ef4444', 22);
              sound.play('score');
              if (st.pGoals >= 5) {
                st.ended = true;
                onGameOver(st.pGoals * 100 + 200, `You won Air Hockey ${st.pGoals}–${st.cGoals}!`, 'CHAMPION!');
                return;
              }
              p.x = W / 2; p.y = H / 2; p.vx = 0; p.vy = 2.8; p.trail = [];
              st.goalFreeze = 25;
            } else {
              p.y = p.r + 10; p.vy = Math.abs(p.vy); sound.play('click');
            }
          } else if (p.y > H - p.r - 10) {
            if (inGoalX) {
              st.cGoals += 1;
              setHudInfo({ lives: Math.max(0, 5 - st.cGoals), level: st.pGoals + 1 });
              st.fx.burst(p.x, H - 16, '#38bdf8', 22);
              sound.play('hit');
              if (st.cGoals >= 5) {
                st.ended = true;
                onGameOver(st.pGoals * 100, `CPU won ${st.cGoals}–${st.pGoals}.`);
                return;
              }
              p.x = W / 2; p.y = H / 2; p.vx = 0; p.vy = -2.8; p.trail = [];
              st.goalFreeze = 25;
            } else {
              p.y = H - p.r - 10; p.vy = -Math.abs(p.vy); sound.play('click');
            }
          }

          // Anti-pinch / stuck-corner escape
          const nearWall = p.x <= p.r + 14 || p.x >= W - p.r - 14 || p.y <= p.r + 14 || p.y >= H - p.r - 14;
          const pinchedByMallet =
            Math.hypot(p.x - st.player.x, p.y - st.player.y) < p.r + st.player.r + 4 ||
            Math.hypot(p.x - st.cpu.x, p.y - st.cpu.y) < p.r + st.cpu.r + 4;
          if (nearWall && pinchedByMallet) {
            st.stuckTimer += dt;
            if (st.stuckTimer > 15) {
              const dxMid = W / 2 - p.x;
              const dyMid = H / 2 - p.y;
              const len = Math.hypot(dxMid, dyMid) || 1;
              p.vx = (dxMid / len) * 5.2;
              p.vy = (dyMid / len) * 5.2;
              p.x += p.vx * 2;
              p.y += p.vy * 2;
              st.stuckTimer = 0;
            }
          } else {
            st.stuckTimer = 0;
          }
        }
      }

      // Outer cabinet frame + bright rink surface
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(10, 10, W - 20, H - 20);

      // Center line, center circle & faceoff circles
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(10, H / 2); ctx.lineTo(W - 10, H / 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(W / 2, H / 2, 46, 0, Math.PI * 2); ctx.stroke();

      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(W / 2, 10, GOAL_HALF + 8, 0, Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(W / 2, H - 10, GOAL_HALF + 8, Math.PI, Math.PI * 2); ctx.stroke();

      // Goal slots
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(W / 2 - GOAL_HALF, 4, GOAL_HALF * 2, 10);
      ctx.fillRect(W / 2 - GOAL_HALF, H - 14, GOAL_HALF * 2, 10);

      // Score watermark
      ctx.fillStyle = 'rgba(30, 58, 138, 0.18)';
      ctx.font = 'bold 42px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${st.cGoals}`, W / 2, H / 2 - 70);
      ctx.fillText(`${st.pGoals}`, W / 2, H / 2 + 100);
      ctx.textAlign = 'left';

      // Puck trail & puck
      st.puck.trail.forEach((t, i) => {
        ctx.fillStyle = `rgba(37, 99, 235, ${(i + 1) * 0.06})`;
        ctx.beginPath(); ctx.arc(t.x, t.y, st.puck.r * 0.85, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(st.puck.x, st.puck.y, st.puck.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(st.puck.x, st.puck.y, st.puck.r - 5, 0, Math.PI * 2); ctx.fill();

      drawMallet(st.cpu.x, st.cpu.y, st.cpu.r, '#2563eb', '#1e40af');
      drawMallet(st.player.x, st.player.y, st.player.r, '#ef4444', '#991b1b');
      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  useEffect(() => {
    const down = (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
      keysRef.current[e.key] = true;
    };
    const up = (e) => { keysRef.current[e.key] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  useEffect(() => {
    const onWinMove = (e) => movePlayer(e.clientX, e.clientY);
    window.addEventListener('pointermove', onWinMove);
    return () => window.removeEventListener('pointermove', onWinMove);
  }, [paused]);

  return (
    <div className="game-stage-wrap">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="game-canvas"
        onPointerDown={(e) => movePlayer(e.clientX, e.clientY)}
      />
    </div>
  );
}
