import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { diffMult } from '../../utils/difficulty';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 560;
const H = 360;
const PITCH_L = 28;
const PITCH_R = W - 28;
const PITCH_T = 38;
const PITCH_B = H - 24;
const MID_Y = (PITCH_T + PITCH_B) / 2;
const GOAL_TOP = MID_Y - 46;
const GOAL_BOT = MID_Y + 46;

function resetPositions(st) {
  st.ball = { x: W / 2, y: MID_Y, vx: 0, vy: 0, spin: 0, owner: null };
  st.teamA = [
    { x: 165, y: MID_Y, vx: 0, vy: 0, role: 'fwd', homeX: 220, homeY: MID_Y },
    { x: 120, y: MID_Y - 68, vx: 0, vy: 0, role: 'wing', homeX: 185, homeY: MID_Y - 72 },
    { x: 120, y: MID_Y + 68, vx: 0, vy: 0, role: 'wing', homeX: 185, homeY: MID_Y + 72 },
  ];
  st.teamB = [
    { x: W - 165, y: MID_Y, vx: 0, vy: 0, role: 'fwd', homeX: W - 220, homeY: MID_Y },
    { x: W - 120, y: MID_Y - 68, vx: 0, vy: 0, role: 'def', homeX: W - 145, homeY: MID_Y - 62 },
    { x: W - 120, y: MID_Y + 68, vx: 0, vy: 0, role: 'def', homeX: W - 145, homeY: MID_Y + 62 },
  ];
  st.gkA = { x: PITCH_L + 14, y: MID_Y };
  st.gkB = { x: PITCH_R - 14, y: MID_Y };
  st.activeIdx = 0;
}

export function NokiaFootballGame({ setScore, paused, onGameOver, setHudInfo, difficulty = 'normal' }) {
  const canvasRef = useRef(null);
  const dm = diffMult(difficulty);
  const keysRef = useRef({});
  const stateRef = useRef(null);

  if (!stateRef.current) {
    stateRef.current = {
      level: 1,
      scoreA: 0,
      scoreB: 0,
      totalScore: 0,
      clock: 75,
      goalPause: 0,
      kickLock: 0,
      cpuKickCd: 0,
      banner: 'KICKOFF! QUARTERFINAL',
      bannerTimer: 75,
      ended: false,
      fx: new ParticleFX(),
    };
    resetPositions(stateRef.current);
  }

  useEffect(() => {
    setHudInfo({ level: 'CUP 1' });
  }, [setHudInfo]);

  const shootBall = () => {
    const st = stateRef.current;
    if (paused || st.ended || st.goalPause > 0) return;
    const p = st.teamA[st.activeIdx];
    const dist = Math.hypot(st.ball.x - p.x, st.ball.y - p.y);
    if (dist < 32) {
      const aimY = (keysRef.current.ArrowUp || keysRef.current.w) ? GOAL_TOP + 12
        : (keysRef.current.ArrowDown || keysRef.current.s) ? GOAL_BOT - 12
        : MID_Y + (Math.random() - 0.5) * 24;
      const dx = PITCH_R - st.ball.x;
      const dy = aimY - st.ball.y;
      const len = Math.hypot(dx, dy) || 1;
      st.ball.vx = (dx / len) * 7.8;
      st.ball.vy = (dy / len) * 7.8;
      st.ball.x += (dx / len) * 14;
      st.ball.y += (dy / len) * 14;
      st.ball.owner = null;
      st.kickLock = 16;
      sound.play('shoot');
    } else {
      // Switch to closest teammate to ball
      let best = 0;
      let bestD = Infinity;
      st.teamA.forEach((m, i) => {
        const d = Math.hypot(m.x - st.ball.x, m.y - st.ball.y);
        if (d < bestD) { bestD = d; best = i; }
      });
      st.activeIdx = best;
    }
  };

  const passBall = () => {
    const st = stateRef.current;
    if (paused || st.ended || st.goalPause > 0) return;
    const p = st.teamA[st.activeIdx];
    const dist = Math.hypot(st.ball.x - p.x, st.ball.y - p.y);
    // Find best teammate
    let targetIdx = (st.activeIdx + 1) % st.teamA.length;
    let bestScore = -Infinity;
    st.teamA.forEach((m, i) => {
      if (i === st.activeIdx) return;
      const sc = m.x - Math.hypot(m.x - p.x, m.y - p.y) * 0.3;
      if (sc > bestScore) { bestScore = sc; targetIdx = i; }
    });

    if (dist < 32) {
      const mate = st.teamA[targetIdx];
      const dx = mate.x - st.ball.x;
      const dy = mate.y - st.ball.y;
      const len = Math.hypot(dx, dy) || 1;
      st.ball.vx = (dx / len) * 5.8;
      st.ball.vy = (dy / len) * 5.8;
      st.ball.x += (dx / len) * 12;
      st.ball.y += (dy / len) * 12;
      st.ball.owner = null;
      st.kickLock = 14;
      st.activeIdx = targetIdx;
      sound.play('click');
    } else {
      st.activeIdx = targetIdx;
    }
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if (paused) return;
      if (e.code === 'Space' || e.key === 'k' || e.key === 'K' || e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        shootBall();
      } else if (e.key === 'x' || e.key === 'X' || e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        passBall();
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

    const drawPlayer = (x, y, kit, isActive, isGK, clock) => {
      if (isActive) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(x, y + 7, 11, 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.ellipse(x, y + 7, 7, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      const legStep = Math.sin(clock * 14 + x * 0.2) * 2;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x - 4, y + 3 + legStep, 3, 5);
      ctx.fillRect(x + 1, y + 3 - legStep, 3, 5);
      ctx.fillStyle = kit;
      ctx.fillRect(x - 5, y - 6, 10, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 2, y - 5, 4, 8);
      if (isGK) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(x - 8, y - 4, 3, 4);
        ctx.fillRect(x + 5, y - 4, 3, 4);
      }
      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(x - 4, y - 12, 8, 6);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x - 4, y - 14, 8, 3);
    };

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        if (st.bannerTimer > 0) st.bannerTimer = Math.max(0, st.bannerTimer - dt);

        if (st.goalPause > 0) {
          st.goalPause -= dt;
          if (st.goalPause <= 0) resetPositions(st);
        } else {
          st.clock = Math.max(0, st.clock - dt / 60);

          if (st.clock <= 0) {
            if (st.scoreA > st.scoreB) {
              st.level += 1;
              st.totalScore += 400;
              setScore(st.totalScore);
              st.scoreA = 0;
              st.scoreB = 0;
              st.clock = 75;
              const stageName = st.level === 2 ? 'SEMIFINAL' : st.level === 3 ? 'CUP FINAL' : `CHAMPION DEFENSE ${st.level}`;
              st.banner = `NEXT ROUND: ${stageName}`;
              st.bannerTimer = 90;
              setHudInfo({ level: `CUP ${st.level}` });
              resetPositions(st);
              sound.play('levelUp');
            } else if (st.scoreA === st.scoreB) {
              st.clock = 15;
              st.banner = 'GOLDEN GOAL EXTRA TIME!';
              st.bannerTimer = 80;
            } else {
              st.ended = true;
              sound.play('gameOver');
              onGameOver(st.totalScore, `Full time: Red ${st.scoreA} - ${st.scoreB} Blue.`);
              return;
            }
          }

          // Active player movement
          const ap = st.teamA[st.activeIdx];
          const sprint = keysRef.current.Shift ? 1.32 : 1;
          const spd = 2.75 * sprint * dt;
          let mx = 0, my = 0;
          if (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft) mx -= 1;
          if (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight) mx += 1;
          if (keysRef.current.ArrowUp || keysRef.current.w || keysRef.current.touchUp) my -= 1;
          if (keysRef.current.ArrowDown || keysRef.current.s || keysRef.current.touchDown) my += 1;
          if (mx !== 0 || my !== 0) {
            const len = Math.hypot(mx, my);
            ap.x = Math.max(PITCH_L + 8, Math.min(PITCH_R - 8, ap.x + (mx / len) * spd));
            ap.y = Math.max(PITCH_T + 8, Math.min(PITCH_B - 8, ap.y + (my / len) * spd));
            ap.vx = (mx / len) * 2.5;
            ap.vy = (my / len) * 2.5;
          }

          // Teammate AI positioning
          st.teamA.forEach((m, i) => {
            if (i === st.activeIdx) return;
            const tx = Math.min(PITCH_R - 45, Math.max(PITCH_L + 50, m.homeX + (st.ball.x - W / 2) * 0.45));
            const ty = m.homeY + (st.ball.y - MID_Y) * 0.25;
            const dx = tx - m.x;
            const dy = ty - m.y;
            const d = Math.hypot(dx, dy);
            if (d > 6) {
              m.x += (dx / d) * 1.75 * dt;
              m.y += (dy / d) * 1.75 * dt;
            }
          });

          // CPU Team B AI
          let chaserIdx = 0;
          let chaserD = Infinity;
          st.teamB.forEach((b, i) => {
            const d = Math.hypot(b.x - st.ball.x, b.y - st.ball.y);
            if (d < chaserD) { chaserD = d; chaserIdx = i; }
          });

          const cpuSpeed = (1.65 + Math.min(0.75, (st.level - 1) * 0.18)) * dm * dt;
          st.teamB.forEach((b, i) => {
            const tx = i === chaserIdx ? st.ball.x : b.homeX + (st.ball.x - W / 2) * 0.35;
            const ty = i === chaserIdx ? st.ball.y : b.homeY + (st.ball.y - MID_Y) * 0.3;
            const dx = tx - b.x;
            const dy = ty - b.y;
            const d = Math.hypot(dx, dy);
            if (d > 4) {
              b.x += (dx / d) * cpuSpeed;
              b.y += (dy / d) * cpuSpeed;
            }
            // CPU tackle / shoot if close to ball (with cooldown so possession can actually change hands)
            if (st.cpuKickCd <= 0 && Math.hypot(b.x - st.ball.x, b.y - st.ball.y) < 13) {
              const goalDirX = PITCH_L - st.ball.x;
              const goalDirY = MID_Y + (Math.random() - 0.5) * 44 - st.ball.y;
              const gl = Math.hypot(goalDirX, goalDirY) || 1;
              const shotPow = st.ball.x < W * 0.42 ? 5.6 : 3.4;
              st.ball.vx = (goalDirX / gl) * shotPow;
              st.ball.vy = (goalDirY / gl) * shotPow;
              st.ball.x += (goalDirX / gl) * 6;
              st.ball.y += (goalDirY / gl) * 6;
              st.cpuKickCd = 22;
              st.kickLock = Math.max(st.kickLock, 14);
              sound.play('click');
            }
          });

          if (st.kickLock > 0) st.kickLock = Math.max(0, st.kickLock - dt);
          if (st.cpuKickCd > 0) st.cpuKickCd = Math.max(0, st.cpuKickCd - dt);

          // Auto-select the teammate closest to a loose ball (classic arcade football behaviour)
          if (st.kickLock <= 0) {
            const curD = Math.hypot(ap.x - st.ball.x, ap.y - st.ball.y);
            if (curD > 40) {
              let best = st.activeIdx;
              let bestD = curD;
              st.teamA.forEach((m, i) => {
                const d = Math.hypot(m.x - st.ball.x, m.y - st.ball.y);
                if (d < bestD - 35) { bestD = d; best = i; }
              });
              st.activeIdx = best;
            }
          }

          // Player dribble pickup
          const apNow = st.teamA[st.activeIdx];
          if (st.kickLock <= 0 && Math.hypot(apNow.x - st.ball.x, apNow.y - st.ball.y) < 16) {
            const ap = apNow;
            st.ball.x = ap.x + Math.sign(ap.vx || 1) * 10;
            st.ball.y = ap.y + Math.sign(ap.vy || 0) * 6;
            st.ball.vx = ap.vx * 0.9;
            st.ball.vy = ap.vy * 0.9;
          }

          // Goalkeepers track ball Y inside goal box
          const trackGK = (gk, speed) => {
            const targetY = Math.max(GOAL_TOP + 8, Math.min(GOAL_BOT - 8, st.ball.y));
            const incoming = (gk === st.gkB ? st.ball.vx : -st.ball.vx) > 4 && Math.abs(st.ball.x - gk.x) < 120;
            const v = incoming ? speed * 1.6 : speed; // dive at a shot
            gk.y += Math.sign(targetY - gk.y) * Math.min(Math.abs(targetY - gk.y), v * dt);
          };
          trackGK(st.gkA, 2.2);
          trackGK(st.gkB, (2.1 + Math.min(0.8, (st.level - 1) * 0.2)) * dm);

          // Ball physics
          st.ball.x += st.ball.vx * dt;
          st.ball.y += st.ball.vy * dt;
          st.ball.vx *= Math.pow(0.965, dt);
          st.ball.vy *= Math.pow(0.965, dt);

          // GK saves
          if (Math.hypot(st.ball.x - st.gkB.x, st.ball.y - st.gkB.y) < 14 && st.ball.vx > 0) {
            st.ball.vx = -Math.abs(st.ball.vx) * 0.85 - 2.0;
            st.ball.vy += (Math.random() - 0.5) * 3.5;
            sound.play('hit');
          }
          if (Math.hypot(st.ball.x - st.gkA.x, st.ball.y - st.gkA.y) < 14 && st.ball.vx < 0) {
            st.ball.vx = Math.abs(st.ball.vx) * 0.85 + 2.0;
            st.ball.vy += (Math.random() - 0.5) * 3.5;
            sound.play('hit');
          }

          // Goals vs pitch walls
          const inGoalY = st.ball.y > GOAL_TOP && st.ball.y < GOAL_BOT;
          if (st.ball.x > PITCH_R && inGoalY) {
            st.scoreA += 1;
            st.totalScore += 250;
            setScore(st.totalScore);
            st.goalPause = 55;
            st.banner = 'GOOOAAAL!! RED SCORES!';
            st.bannerTimer = 55;
            st.fx.burst(PITCH_R, st.ball.y, '#facc15', 24);
            sound.play('levelUp');
          } else if (st.ball.x < PITCH_L && inGoalY) {
            st.scoreB += 1;
            st.goalPause = 55;
            st.banner = 'BLUE SCORES!';
            st.bannerTimer = 55;
            st.fx.burst(PITCH_L, st.ball.y, '#38bdf8', 20);
            sound.play('hit');
          } else {
            if (st.ball.x < PITCH_L) { st.ball.x = PITCH_L; st.ball.vx = Math.abs(st.ball.vx) * 0.8; }
            if (st.ball.x > PITCH_R) { st.ball.x = PITCH_R; st.ball.vx = -Math.abs(st.ball.vx) * 0.8; }
            if (st.ball.y < PITCH_T) { st.ball.y = PITCH_T; st.ball.vy = Math.abs(st.ball.vy) * 0.8; }
            if (st.ball.y > PITCH_B) { st.ball.y = PITCH_B; st.ball.vy = -Math.abs(st.ball.vy) * 0.8; }
          }
        }
      }

      // Draw vibrant stadium & mowed turf stripes
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);
      for (let x = PITCH_L; x < PITCH_R; x += 36) {
        ctx.fillStyle = (Math.floor((x - PITCH_L) / 36) % 2 === 0) ? '#15803d' : '#166534';
        ctx.fillRect(x, PITCH_T, Math.min(36, PITCH_R - x), PITCH_B - PITCH_T);
      }

      // Crisp white pitch lines
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2;
      ctx.strokeRect(PITCH_L, PITCH_T, PITCH_R - PITCH_L, PITCH_B - PITCH_T);
      ctx.beginPath();
      ctx.moveTo(W / 2, PITCH_T); ctx.lineTo(W / 2, PITCH_B);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W / 2, MID_Y, 40, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeRect(PITCH_L, MID_Y - 68, 56, 136);
      ctx.strokeRect(PITCH_R - 56, MID_Y - 68, 56, 136);

      // Goal nets with mesh
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(PITCH_L - 16, GOAL_TOP, 16, GOAL_BOT - GOAL_TOP);
      ctx.fillRect(PITCH_R, GOAL_TOP, 16, GOAL_BOT - GOAL_TOP);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1;
      for (let ny = GOAL_TOP + 10; ny < GOAL_BOT; ny += 12) {
        ctx.beginPath();
        ctx.moveTo(PITCH_L - 16, ny); ctx.lineTo(PITCH_L, ny);
        ctx.moveTo(PITCH_R, ny); ctx.lineTo(PITCH_R + 16, ny);
        ctx.stroke();
      }
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(PITCH_L - 16, GOAL_TOP, 16, GOAL_BOT - GOAL_TOP);
      ctx.strokeRect(PITCH_R, GOAL_TOP, 16, GOAL_BOT - GOAL_TOP);

      // Players & Goalkeepers
      drawPlayer(st.gkA.x, st.gkA.y, '#f59e0b', false, true, st.clock);
      drawPlayer(st.gkB.x, st.gkB.y, '#a855f7', false, true, st.clock);
      st.teamA.forEach((m, i) => drawPlayer(m.x, m.y, '#ef4444', i === st.activeIdx, false, st.clock));
      st.teamB.forEach((b) => drawPlayer(b.x, b.y, '#3b82f6', false, false, st.clock));

      // Ball
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(st.ball.x, st.ball.y + 5, 5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(st.ball.x, st.ball.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(st.ball.x - 1.5, st.ball.y - 1.5, 3, 3);

      // Top broadcast scoreboard bar
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(10, 6, W - 20, 24);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(10, 6, W - 20, 24);
      ctx.font = 'bold 13px "Courier New", monospace';
      ctx.fillStyle = '#ef4444';
      ctx.fillText(`RED ${st.scoreA}`, 24, 22);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(`-`, 80, 22);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`${st.scoreB} BLUE`, 96, 22);
      ctx.fillStyle = '#facc15';
      ctx.fillText(`TIME ${Math.ceil(st.clock)}s`, W / 2 - 36, 22);
      ctx.fillStyle = '#4ade80';
      ctx.fillText(`CUP RD ${st.level}`, W - 102, 22);

      if (st.bannerTimer > 0) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(W / 2 - 150, MID_Y - 24, 300, 44);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.strokeRect(W / 2 - 150, MID_Y - 24, 300, 44);
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 16px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(st.banner, W / 2, MID_Y + 4);
        ctx.textAlign = 'left';
      }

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
          <button className="touch-btn" onPointerDown={() => setTouch('touchUp', true)} onPointerUp={() => setTouch('touchUp', false)} onPointerLeave={() => setTouch('touchUp', false)}>UP</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchDown', true)} onPointerUp={() => setTouch('touchDown', false)} onPointerLeave={() => setTouch('touchDown', false)}>DOWN</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>RIGHT</button>
        </div>
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={passBall}>PASS (X)</button>
          <button className="touch-btn wide" onPointerDown={shootBall}>SHOOT (SPACE)</button>
        </div>
      </div>
    </div>
  );
}
