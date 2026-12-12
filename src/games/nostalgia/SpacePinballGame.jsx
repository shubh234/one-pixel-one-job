import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 400;
const H = 520;
const LANE_W = 32;
const PLAY_L = 18;
const PLAY_R = W - LANE_W - 18; // 350
const SHOOTER_X = W - LANE_W / 2 - 9; // 375

const BUMPERS = [
  { x: 128, y: 152, r: 22, color: '#ef4444', ring: '#fca5a5', pts: 100 },
  { x: 240, y: 152, r: 22, color: '#38bdf8', ring: '#bae6fd', pts: 100 },
  { x: 184, y: 224, r: 25, color: '#a855f7', ring: '#e9d5ff', pts: 150 },
];

const TARGETS = [
  { x: 24, y: 185, w: 9, h: 28, label: 'A' },
  { x: 24, y: 225, w: 9, h: 28, label: 'B' },
  { x: PLAY_R - 15, y: 185, w: 9, h: 28, label: 'C' },
  { x: PLAY_R - 15, y: 225, w: 9, h: 28, label: 'D' },
];

function closestPointOnSeg(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
  return { x: ax + vx * t, y: ay + vy * t };
}

export function SpacePinballGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({ left: false, right: false, launch: false });
  const stateRef = useRef({
    inShooter: true,
    plungerPull: 0,
    ball: { x: SHOOTER_X, y: H - 50, vx: 0, vy: 0, trail: [] },
    leftAng: 0.44,
    rightAng: 0.44,
    flash: [0, 0, 0],
    litTargets: [false, false, false, false],
    rollovers: [false, false, false],
    ballSave: 0,
    nudgeCd: 0,
    mult: 1,
    spinnerAngle: 0,
    spinnerVel: 0,
    popups: [],
    lives: 3,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 3, level: '1X' });
  }, [setHudInfo]);

  const launchBall = () => {
    const st = stateRef.current;
    if (paused || st.ended || !st.inShooter) return;
    st.inShooter = false;
    st.ball.vx = -0.35;
    st.ball.vy = -13.8 - Math.min(3.5, st.plungerPull * 0.22);
    st.plungerPull = 0;
    st.ballSave = 360; // 6 seconds ball save
    sound.play('shoot');
  };

  const nudgeTable = () => {
    const st = stateRef.current;
    if (paused || st.ended || st.inShooter || st.nudgeCd > 0) return;
    st.nudgeCd = 45;
    st.ball.vx += (Math.random() - 0.5) * 2.8;
    st.ball.vy -= 1.6;
    st.fx.triggerShake(5);
    sound.play('click');
  };

  useEffect(() => {
    const down = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'z') keysRef.current.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === '/') keysRef.current.right = true;
      if ((e.key === 'ArrowUp' || e.key === 'w') && !paused) { e.preventDefault(); nudgeTable(); }
      if (e.code === 'Space' || e.key === 'ArrowDown') {
        e.preventDefault();
        keysRef.current.launch = true;
      }
    };
    const up = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'z') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === '/') keysRef.current.right = false;
      if (e.code === 'Space' || e.key === 'ArrowDown') {
        keysRef.current.launch = false;
        launchBall();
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

    const L_PIVOT = { x: 108, y: H - 60 };
    const R_PIVOT = { x: 260, y: H - 60 };
    const FLIP_LEN = 66;

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        st.flash = st.flash.map((f) => Math.max(0, f - dt));
        if (st.ballSave > 0) st.ballSave = Math.max(0, st.ballSave - dt);
        if (st.nudgeCd > 0) st.nudgeCd = Math.max(0, st.nudgeCd - dt);
        if (st.spinnerVel > 0.01) {
          st.spinnerAngle += st.spinnerVel * dt;
          st.spinnerVel *= Math.pow(0.95, dt);
        }

        const targetL = keysRef.current.left ? -0.54 : 0.44;
        const targetR = keysRef.current.right ? -0.54 : 0.44;
        const prevL = st.leftAng;
        const prevR = st.rightAng;
        st.leftAng += (targetL - st.leftAng) * 0.48 * dt;
        st.rightAng += (targetR - st.rightAng) * 0.48 * dt;
        const snapL = prevL - st.leftAng;
        const snapR = prevR - st.rightAng;

        const b = st.ball;
        if (st.inShooter) {
          if (keysRef.current.launch) st.plungerPull = Math.min(22, st.plungerPull + 1.0 * dt);
          b.x = SHOOTER_X;
          b.y = H - 50 + st.plungerPull * 1.1;
        } else {
          b.trail.push({ x: b.x, y: b.y });
          if (b.trail.length > 8) b.trail.shift();

          const SUB = 4;
          const sdt = dt / SUB;
          for (let s = 0; s < SUB; s++) {
            b.vy += 0.22 * sdt;
            b.x += b.vx * sdt;
            b.y += b.vy * sdt;

            // Left outer cabinet wall & one-way shooter divider (always active below y=115)
            if (b.x < PLAY_L + 9 && b.y >= 140) { b.x = PLAY_L + 9; b.vx = Math.abs(b.vx) * 0.85; }
            if (b.y > 115 && b.x < PLAY_R + 6 && b.x > PLAY_R - 9 && b.vx > 0) {
              b.x = PLAY_R - 9;
              b.vx = -Math.abs(b.vx) * 0.85;
            }
            if (b.y >= 140 && b.x >= PLAY_R + 6 && b.x > W - 22) {
              b.x = W - 22;
              b.vx = -Math.abs(b.vx) * 0.8;
            }
            if (b.y < 140) {
              const cx = W / 2;
              const cy = 140;
              const archR = W / 2 - 14;
              const dist = Math.hypot(b.x - cx, b.y - cy);
              if (dist > archR - 9) {
                const nx = (b.x - cx) / dist;
                const ny = (b.y - cy) / dist;
                b.x = cx + nx * (archR - 9);
                b.y = cy + ny * (archR - 9);
                const dot = b.vx * nx + b.vy * ny;
                if (dot > 0) {
                  b.vx -= 1.85 * dot * nx;
                  b.vy -= 1.85 * dot * ny;
                }
              }
            }

            const segCollide = (ax, ay, bx, by, kick = 0, bounce = 0.82) => {
              const cp = closestPointOnSeg(b.x, b.y, ax, ay, bx, by);
              const dx = b.x - cp.x;
              const dy = b.y - cp.y;
              const d = Math.hypot(dx, dy);
              if (d < 9.5 && d > 0.001) {
                const nx = dx / d;
                const ny = dy / d;
                b.x = cp.x + nx * 9.8;
                b.y = cp.y + ny * 9.8;
                const dot = b.vx * nx + b.vy * ny;
                if (dot < 0) {
                  b.vx -= (1 + bounce) * dot * nx;
                  b.vy -= (1 + bounce) * dot * ny;
                }
                if (kick > 0) {
                  b.vx += nx * kick;
                  b.vy += ny * kick;
                }
                return true;
              }
              return false;
            };

            // Smooth Inlane guides leading straight onto flippers!
            segCollide(PLAY_L, H - 132, L_PIVOT.x, L_PIVOT.y, 0, 0.4);
            segCollide(PLAY_R - 2, H - 132, R_PIVOT.x, R_PIVOT.y, 0, 0.4);

            // Left & Right Slingshot kickers
            if (segCollide(46, H - 180, 92, H - 114, 3.4, 0.9)) {
              st.score += 40 * st.mult;
              setScore(st.score);
              st.fx.burst(68, H - 146, '#38bdf8', 10);
              sound.play('collect');
            }
            if (segCollide(PLAY_R - 28, H - 180, PLAY_R - 74, H - 114, 3.4, 0.9)) {
              st.score += 40 * st.mult;
              setScore(st.score);
              st.fx.burst(PLAY_R - 50, H - 146, '#38bdf8', 10);
              sound.play('collect');
            }

            // Pop Bumpers
            BUMPERS.forEach((bmp, i) => {
              const dx = b.x - bmp.x;
              const dy = b.y - bmp.y;
              const d = Math.hypot(dx, dy);
              if (d < bmp.r + 9 && d > 0.001) {
                const nx = dx / d;
                const ny = dy / d;
                b.x = bmp.x + nx * (bmp.r + 10);
                b.y = bmp.y + ny * (bmp.r + 10);
                b.vx = nx * 6.8;
                b.vy = ny * 6.8;
                st.flash[i] = 10;
                const pts = bmp.pts * st.mult;
                st.score += pts;
                setScore(st.score);
                st.popups.push({ x: bmp.x, y: bmp.y - 26, text: `+${pts}`, life: 28 });
                st.fx.burst(bmp.x, bmp.y, bmp.color, 14);
                sound.play('score');
              }
            });

            // Rotating Flippers
            const lTip = {
              x: L_PIVOT.x + Math.cos(st.leftAng) * FLIP_LEN,
              y: L_PIVOT.y + Math.sin(st.leftAng) * FLIP_LEN,
            };
            const rTip = {
              x: R_PIVOT.x - Math.cos(st.rightAng) * FLIP_LEN,
              y: R_PIVOT.y + Math.sin(st.rightAng) * FLIP_LEN,
            };
            if (segCollide(L_PIVOT.x, L_PIVOT.y, lTip.x, lTip.y, snapL > 0.015 ? 9.5 : 0.4, 0.7)) {
              if (snapL > 0.015) st.fx.triggerShake(3);
              sound.play('collect');
            }
            if (segCollide(R_PIVOT.x, R_PIVOT.y, rTip.x, rTip.y, snapR > 0.015 ? 9.5 : 0.4, 0.7)) {
              if (snapR > 0.015) st.fx.triggerShake(3);
              sound.play('collect');
            }

            // Top S-P-A Rollover Lanes
            [132, 184, 236].forEach((lx, idx) => {
              if (Math.abs(b.x - lx) < 12 && Math.abs(b.y - 68) < 10 && !st.rollovers[idx]) {
                st.rollovers[idx] = true;
                st.score += 75 * st.mult;
                setScore(st.score);
                st.fx.burst(lx, 68, '#38bdf8', 8);
                sound.play('collect');
                if (st.rollovers.every(Boolean)) {
                  st.rollovers = [false, false, false];
                  st.mult = Math.min(5, st.mult + 1);
                  st.score += 300;
                  setScore(st.score);
                  st.popups.push({ x: 184, y: 92, text: `${st.mult}X MULTIPLIER!`, life: 40 });
                  setHudInfo({ lives: st.lives, level: `${st.mult}X` });
                  sound.play('levelUp');
                }
              }
            });

            // Spinner gate at upper-left lane
            if (Math.abs(b.x - 68) < 18 && Math.abs(b.y - 110) < 10 && Math.abs(b.vy) > 1.5) {
              st.spinnerVel = 0.65;
              st.score += 50 * st.mult;
              setScore(st.score);
              sound.play('click');
            }

            // Side Drop Targets
            TARGETS.forEach((t, i) => {
              if (b.x + 8 > t.x && b.x - 8 < t.x + t.w && b.y + 8 > t.y && b.y - 8 < t.y + t.h) {
                // Push the ball out of the target face it struck and reflect once (no jitter / sticking)
                const cxT = t.x + t.w / 2;
                if (b.x < cxT) { b.x = t.x - 8.5; b.vx = -Math.abs(b.vx) * 0.9 - 0.4; }
                else { b.x = t.x + t.w + 8.5; b.vx = Math.abs(b.vx) * 0.9 + 0.4; }
                if (!st.litTargets[i]) {
                  st.litTargets[i] = true;
                  st.score += 100 * st.mult;
                  if (st.litTargets.every(Boolean)) {
                    st.mult = Math.min(5, st.mult + 1);
                    st.litTargets = [false, false, false, false];
                    st.popups.push({ x: 184, y: 310, text: `${st.mult}X BONUS!`, life: 42 });
                    setHudInfo({ lives: st.lives, level: `${st.mult}X` });
                    sound.play('levelUp');
                  } else {
                    sound.play('collect');
                  }
                  setScore(st.score);
                  st.fx.burst(t.x + 4, t.y + 14, '#facc15', 10);
                }
              }
            });
          }

          // Clamp max speed
          const spd = Math.hypot(b.vx, b.vy);
          if (spd > 14) { b.vx = (b.vx / spd) * 14; b.vy = (b.vy / spd) * 14; }

          // Weak shot that rolled back down the shooter lane: return it to the plunger, no ball lost
          if (b.x > PLAY_R + 4 && b.y > H - 52 && b.vy > 0) {
            st.inShooter = true;
            b.trail = [];
            b.vx = 0;
            b.vy = 0;
            return;
          }

          if (b.y > H + 16) {
            if (st.ballSave > 0) {
              // Ball Saved! Relaunch automatically
              b.x = SHOOTER_X;
              b.y = H - 50;
              b.vx = -0.35;
              b.vy = -14.2;
              b.trail = [];
              st.ballSave = 0;
              st.popups.push({ x: 184, y: H - 100, text: 'BALL SAVED!', life: 45 });
              sound.play('powerUp');
              return;
            }
            if (!st.replayGiven && st.score >= 25000) { st.replayGiven = true; st.lives += 1; st.popups.push({ x: 184, y: H - 130, text: 'REPLAY! EXTRA BALL', life: 60 }); }
            st.lives -= 1;
            st.mult = 1;
            setHudInfo({ lives: st.lives, level: '1X' });
            sound.play('hit');
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, `Pinball game over! Final score: ${st.score}`);
              return;
            }
            st.inShooter = true;
            b.trail = [];
            b.vx = 0;
            b.vy = 0;
          }
        }
      }

      // Metallic Outer Cabinet + Deep Indigo Playfield
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 0, W, H);
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#09061a');
      grad.addColorStop(0.55, '#1e1b4b');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(10, 10, W - 20, H - 10);

      // Decorative Center Mission Ring & Multiplier Arrows
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(184, 315, 42, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = st.mult >= 2 ? '#facc15' : '#334155';
      ctx.font = 'bold 14px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${st.mult}X BONUS`, 184, 320);
      ctx.textAlign = 'left';

      // Top Arch & Shooter Lane Divider
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(PLAY_L, H);
      ctx.lineTo(PLAY_L, 140);
      ctx.arc(W / 2, 140, W / 2 - 14, Math.PI, 0);
      ctx.lineTo(W - 14, H);
      ctx.stroke();

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(PLAY_R, 115);
      ctx.lineTo(PLAY_R, H);
      ctx.stroke();

      // One-way gate indicator at top of shooter lane
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(PLAY_R, 115);
      ctx.lineTo(PLAY_R + 12, 82);
      ctx.stroke();

      // Spinner Gate
      ctx.save();
      ctx.translate(68, 110);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-14, -2 * Math.cos(st.spinnerAngle), 28, 4 * Math.abs(Math.cos(st.spinnerAngle)) + 2);
      ctx.restore();

      // Inlane Guides & Slingshots
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(PLAY_L, H - 132); ctx.lineTo(L_PIVOT.x, L_PIVOT.y);
      ctx.moveTo(PLAY_R - 2, H - 132); ctx.lineTo(R_PIVOT.x, R_PIVOT.y);
      ctx.stroke();

      ctx.fillStyle = '#1e3a8a';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(46, H - 180); ctx.lineTo(92, H - 114); ctx.lineTo(46, H - 114); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(PLAY_R - 28, H - 180); ctx.lineTo(PLAY_R - 74, H - 114); ctx.lineTo(PLAY_R - 28, H - 114); ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Top S-P-A Rollover Lanes
      [132, 184, 236].forEach((lx, idx) => {
        ctx.fillStyle = st.rollovers[idx] ? '#facc15' : '#1e293b';
        ctx.beginPath(); ctx.arc(lx, 68, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = st.rollovers[idx] ? '#0f172a' : '#94a3b8';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(['S', 'P', 'A'][idx], lx, 72);
        ctx.textAlign = 'left';
      });

      // Drop Targets
      TARGETS.forEach((t, i) => {
        ctx.fillStyle = st.litTargets[i] ? '#facc15' : '#475569';
        ctx.fillRect(t.x, t.y, t.w, t.h);
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1;
        ctx.strokeRect(t.x, t.y, t.w, t.h);
      });

      // 3D-Shaded Pop Bumpers
      BUMPERS.forEach((bmp, i) => {
        const hit = st.flash[i] > 0;
        ctx.fillStyle = hit ? '#ffffff' : bmp.color;
        ctx.beginPath(); ctx.arc(bmp.x, bmp.y, bmp.r + (hit ? 3 : 0), 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = bmp.ring;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(bmp.x, bmp.y, bmp.r * 0.5, 0, Math.PI * 2); ctx.fill();
      });

      // Plunger Spring
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(SHOOTER_X - 6, H - 36 + st.plungerPull * 1.1, 12, 36);

      // Metallic Flippers with Pivot Screws
      const drawFlipper = (px, py, ang, dir) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(dir > 0 ? ang : -ang);
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-6, -6, (FLIP_LEN + 6) * dir, 12, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      };
      drawFlipper(L_PIVOT.x, L_PIVOT.y, st.leftAng, 1);
      drawFlipper(R_PIVOT.x, R_PIVOT.y, st.rightAng, -1);

      // Glossy Steel Ball
      st.ball.trail.forEach((t, i) => {
        ctx.fillStyle = `rgba(56, 189, 248, ${(i + 1) * 0.08})`;
        ctx.beginPath(); ctx.arc(t.x, t.y, 7, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath(); ctx.arc(st.ball.x, st.ball.y, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(st.ball.x - 2.5, st.ball.y - 2.5, 3.2, 0, Math.PI * 2); ctx.fill();

      if (st.inShooter) {
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 11px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('HOLD & RELEASE SPACE TO LAUNCH', 184, H - 18);
        ctx.textAlign = 'left';
      }

      st.fx.updateAndDraw(ctx, dt);
      st.popups = st.popups.filter((pop) => {
        pop.y -= 0.7 * dt;
        pop.life -= dt;
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 12px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.textAlign = 'left';
        return pop.life > 0;
      });
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="game-canvas"
        onPointerDown={(e) => {
          // Tap left / right half of the table to flip on touch screens; tap shooter lane to launch
          const rect = canvasRef.current.getBoundingClientRect();
          const rx = (e.clientX - rect.left) / rect.width;
          if (stateRef.current.inShooter && rx > 0.75) { launchBall(); return; }
          const side = rx < 0.5 ? 'left' : 'right';
          keysRef.current[side] = true;
          const release = () => {
            keysRef.current[side] = false;
            window.removeEventListener('pointerup', release);
            window.removeEventListener('pointercancel', release);
          };
          window.addEventListener('pointerup', release);
          window.addEventListener('pointercancel', release);
        }}
      />
      <div className="touch-pad">
        <div className="touch-row">
          <button
            className="touch-btn wide"
            onPointerDown={() => (keysRef.current.left = true)}
            onPointerUp={() => (keysRef.current.left = false)}
            onPointerLeave={() => (keysRef.current.left = false)}
          >
            LEFT FLIP
          </button>
          <button className="touch-btn" onPointerDown={launchBall}>LAUNCH</button>
          <button
            className="touch-btn wide"
            onPointerDown={() => (keysRef.current.right = true)}
            onPointerUp={() => (keysRef.current.right = false)}
            onPointerLeave={() => (keysRef.current.right = false)}
          >
            RIGHT FLIP
          </button>
        </div>
      </div>
    </div>
  );
}
