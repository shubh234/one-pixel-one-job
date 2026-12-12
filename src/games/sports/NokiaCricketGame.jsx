import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { diffMult } from '../../utils/difficulty';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 540;
const H = 380;
const CX = W / 2;
const CREASE_Y = 294;
const BOWL_Y = 122;

const FIELDERS_BASE = [
  { x: 105, y: 155 }, { x: 435, y: 155 },
  { x: 75, y: 230 }, { x: 465, y: 230 },
  { x: 120, y: 315 }, { x: 420, y: 315 },
  { x: 195, y: 112 }, { x: 345, y: 112 },
];

const DELIVERY_TYPES = [
  { name: 'FAST', speed: 4.5, curve: 0, bounceY: 238, color: '#ffffff' },
  { name: 'OUTSWING', speed: 4.0, curve: 0.045, bounceY: 244, color: '#fde047' },
  { name: 'INSWING', speed: 4.0, curve: -0.045, bounceY: 244, color: '#38bdf8' },
  { name: 'YORKER', speed: 4.9, curve: 0, bounceY: 276, color: '#f97316' },
  { name: 'SPIN', speed: 3.1, curve: 0.065, bounceY: 228, color: '#c084fc' },
];

export function NokiaCricketGame({ setScore, paused, onGameOver, setHudInfo, difficulty = 'normal' }) {
  const canvasRef = useRef(null);
  const dm = diffMult(difficulty);
  const stateRef = useRef({
    phase: 'ready', // 'ready' | 'runup' | 'bowl' | 'hit' | 'outAnim' | 'levelClear'
    level: 1,
    target: 24,
    runs: 0,
    wickets: 0,
    maxWickets: 5,
    ballsLeft: 18,
    totalScore: 0,
    bowlerY: 82,
    delivery: DELIVERY_TYPES[0],
    ball: { x: CX, y: 118, z: 16, vx: 0, vy: 0, vz: 0, bounced: false, trail: [] },
    batSwing: 0,
    batDir: 'straight', // 'pull' | 'straight' | 'cut' | 'block'
    batInputLock: 0,
    stumpBreak: 0,
    fielders: FIELDERS_BASE.map((f) => ({ ...f, hx: f.x, hy: f.y })),
    banner: { text: 'CHASE 24 IN 3 OVERS', sub: 'TIME YOUR SHOT AS THE BALL REACHES THE CREASE', timer: 120 },
    phaseTimer: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 5, livesLabel: 'WICKETS', level: 'MATCH 1' });
  }, [setHudInfo]);

  const startDelivery = (st) => {
    const d = DELIVERY_TYPES[Math.floor(Math.random() * DELIVERY_TYPES.length)];
    st.delivery = { ...d, speed: (d.speed + (st.level - 1) * 0.35) * (0.6 + 0.4 * dm) };
    st.phase = 'runup';
    st.bowlerY = 76;
    st.stumpBreak = 0;
    st.fielders = FIELDERS_BASE.map((f) => ({ ...f, hx: f.x, hy: f.y }));
    st.ball = {
      x: CX + (Math.random() - 0.5) * 14,
      y: BOWL_Y,
      z: 18,
      vx: (Math.random() - 0.5) * 0.35,
      vy: st.delivery.speed,
      vz: 0,
      bounced: false,
      trail: [],
    };
  };

  const swingBat = (dir) => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    if (st.phase === 'ready') {
      startDelivery(st);
      return;
    }
    if (st.batSwing > 0 || st.batInputLock > 0) return;
    st.batDir = dir;
    st.batSwing = 16;
    st.batInputLock = 18;
    sound.play('click');

    // Check contact if ball is in hitting zone
    if (st.phase === 'bowl' && st.ball.y >= CREASE_Y - 34 && st.ball.y <= CREASE_Y + 18) {
      const timingError = Math.abs(st.ball.y - (CREASE_Y - 8)); // 0 = perfect!
      const quality = Math.max(0, 1 - timingError / 28);
      st.phase = 'hit';

      let angle = -Math.PI / 2;
      if (dir === 'pull') angle = -Math.PI * 0.78 + (Math.random() - 0.5) * 0.25;
      else if (dir === 'cut') angle = -Math.PI * 0.22 + (Math.random() - 0.5) * 0.25;
      else if (dir === 'straight') angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.22;
      else angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.4;

      const power = dir === 'block' ? 1.8 : 3.4 + quality * 4.4;
      st.ball.vx = Math.cos(angle) * power;
      st.ball.vy = Math.sin(angle) * power;
      st.ball.vz = dir === 'block' ? 1.2 : 2.6 + quality * 4.2;
      st.ball.lofted = dir !== 'block' && quality > 0.62;
      st.ball.trail = [];
      st.fx.burst(st.ball.x, st.ball.y, '#fde047', 10);
      sound.play(quality > 0.65 ? 'score' : 'collect');
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w' || e.key === '5') {
        e.preventDefault();
        swingBat('straight');
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === '4') {
        e.preventDefault();
        swingBat('pull');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === '6') {
        e.preventDefault();
        swingBat('cut');
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === '2') {
        e.preventDefault();
        swingBat('block');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const finishBall = (st, runsAdded, bannerText, bannerSub = '') => {
      st.runs += runsAdded;
      st.totalScore += runsAdded * 25;
      st.ballsLeft -= 1;
      setScore(st.totalScore);
      const need = Math.max(0, st.target - st.runs);
      st.banner = { text: bannerText, sub: bannerSub || (need > 0 && st.ballsLeft > 0 ? `NEED ${need} OFF ${st.ballsLeft} BALLS` : ''), timer: 62 };

      if (st.runs >= st.target) {
        st.level += 1;
        st.totalScore += 300;
        setScore(st.totalScore);
        st.runs = 0;
        st.wickets = 0;
        st.ballsLeft = 18;
        st.target = 24 + (st.level - 1) * 12;
        setHudInfo({ lives: st.maxWickets, livesLabel: 'WICKETS', level: `MATCH ${st.level}` });
        st.banner = { text: `MATCH WON! LEVEL ${st.level}`, sub: `NEW TARGET: ${st.target} RUNS`, timer: 95 };
        sound.play('levelUp');
        st.phase = 'ready';
        return;
      }

      if (st.wickets >= st.maxWickets || st.ballsLeft <= 0) {
        st.ended = true;
        sound.play('gameOver');
        onGameOver(
          st.totalScore,
          st.wickets >= st.maxWickets
            ? `All out for ${st.runs}! Target was ${st.target}.`
            : `Innings over! Scored ${st.runs}/${st.wickets} (needed ${st.target}).`
        );
        return;
      }

      st.phase = 'levelClear';
      st.phaseTimer = 42;
    };

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        // Give the player a moment to read the match banner before the next over begins
        if (st.phase === 'ready' && st.banner.timer <= 30) {
          startDelivery(st);
        }
        if (st.batSwing > 0) st.batSwing = Math.max(0, st.batSwing - dt);
        if (st.batInputLock > 0) st.batInputLock = Math.max(0, st.batInputLock - dt);
        if (st.banner.timer > 0) st.banner.timer = Math.max(0, st.banner.timer - dt);

        if (st.phase === 'levelClear') {
          st.phaseTimer -= dt;
          if (st.phaseTimer <= 0) startDelivery(st);
        } else if (st.phase === 'runup') {
          st.bowlerY += 2.1 * dt;
          if (st.bowlerY >= BOWL_Y - 6) {
            st.phase = 'bowl';
            sound.play('click');
          }
        } else if (st.phase === 'bowl') {
          const b = st.ball;
          b.trail.push({ x: b.x, y: b.y - b.z });
          if (b.trail.length > 7) b.trail.shift();

          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (!b.bounced && b.y >= st.delivery.bounceY) {
            b.bounced = true;
            b.vx += st.delivery.curve * 22;
            b.vz = 2.1;
          } else if (b.bounced) {
            b.vx += st.delivery.curve * dt;
            b.vz -= 0.16 * dt;
            b.z = Math.max(2, b.z + b.vz * dt);
          }

          // Check Bowled!
          if (b.y >= CREASE_Y + 6) {
            const hitStumps = Math.abs(b.x - CX) < 13;
            if (hitStumps) {
              st.wickets += 1;
              st.stumpBreak = 1;
              setHudInfo({ lives: st.maxWickets - st.wickets, livesLabel: 'WICKETS', level: `MATCH ${st.level}` });
              st.fx.burst(CX, CREASE_Y + 8, '#ef4444', 18);
              sound.play('hit');
              finishBall(st, 0, 'BOWLED HIM!', `${st.delivery.name} shattered the stumps!`);
            } else {
              finishBall(st, 0, 'DOT BALL', 'Good leave outside off!');
            }
          }
        } else if (st.phase === 'hit') {
          const b = st.ball;
          b.trail.push({ x: b.x, y: b.y - b.z });
          if (b.trail.length > 9) b.trail.shift();

          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.vz -= 0.18 * dt;
          b.z += b.vz * dt;
          if (b.z <= 0) {
            b.z = 0;
            b.vz = Math.abs(b.vz) * 0.45;
            b.vx *= 0.88;
            b.vy *= 0.88;
            b.lofted = false;
          }

          // Fielders chase ball
          let caughtOrStopped = false;
          for (const f of st.fielders) {
            const dx = b.x - f.x;
            const dy = b.y - f.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 4) {
              f.x += (dx / dist) * 1.95 * dt;
              f.y += (dy / dist) * 1.95 * dt;
            }
            if (dist < 13 && b.z < 18) {
              caughtOrStopped = true;
              if (b.lofted && b.z > 4) {
                st.wickets += 1;
                setHudInfo({ lives: st.maxWickets - st.wickets, livesLabel: 'WICKETS', level: `MATCH ${st.level}` });
                sound.play('hit');
                finishBall(st, 0, 'CAUGHT OUT!', 'Fielder takes a sharp catch!');
              } else {
                const distHit = Math.hypot(b.x - CX, b.y - CREASE_Y);
                const run = distHit > 125 ? 2 : distHit > 55 ? 1 : 0;
                if (run > 0) sound.play('collect');
                finishBall(st, run, run === 2 ? 'TWO RUNS!' : run === 1 ? 'QUICK SINGLE!' : 'DEFENDED', 'Fielded cleanly.');
              }
              break;
            }
          }

          if (!caughtOrStopped) {
            const distFromCenter = Math.hypot((b.x - CX) / 236, (b.y - 200) / 154);
            if (distFromCenter >= 1) {
              if (b.z > 6 || b.lofted) {
                st.fx.burst(b.x, b.y - b.z, '#facc15', 24);
                sound.play('levelUp');
                finishBall(st, 6, 'MAXIMUM SIX! +6', 'Smashed into the stadium crowd!');
              } else {
                st.fx.burst(b.x, b.y, '#38bdf8', 16);
                sound.play('score');
                finishBall(st, 4, 'CRACKING FOUR! +4', 'Raced across the turf to the rope!');
              }
            } else if (Math.hypot(b.vx, b.vy) < 0.35 && b.z < 1) {
              const distHit = Math.hypot(b.x - CX, b.y - CREASE_Y);
              const run = distHit > 90 ? 2 : 1;
              sound.play('collect');
              finishBall(st, run, run === 2 ? 'GOOD RUNNING +2' : 'SINGLE +1', '');
            }
          }
        }
      }

      // Draw vibrant stadium backdrop
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, W, H);

      // Stadium crowd dots around oval
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2;
        const sx = CX + Math.cos(a) * 252;
        const sy = 200 + Math.sin(a) * 168;
        ctx.fillStyle = ['#ef4444', '#facc15', '#38bdf8', '#f8fafc', '#4ade80'][i % 5];
        ctx.fillRect(sx - 3, sy - 3, 6, 6);
      }

      // Lush green outfield oval with mowed stripes
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(CX, 200, 240, 158, 0, 0, Math.PI * 2);
      ctx.clip();
      for (let y = 30; y < H; y += 22) {
        ctx.fillStyle = (Math.floor(y / 22) % 2 === 0) ? '#16a34a' : '#15803d';
        ctx.fillRect(0, y, W, 22);
      }
      ctx.restore();

      // White boundary rope
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(CX, 200, 236, 154, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 22-yard tan pitch, creases & 30-yard inner circle
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(CX, 205, 138, 98, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#d6b37c';
      ctx.fillRect(CX - 28, BOWL_Y - 12, 56, CREASE_Y - BOWL_Y + 34);
      ctx.fillStyle = '#c29b61';
      ctx.fillRect(CX - 24, BOWL_Y + 20, 48, 8);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(CX - 36, BOWL_Y + 4); ctx.lineTo(CX + 36, BOWL_Y + 4);
      ctx.moveTo(CX - 38, CREASE_Y - 4); ctx.lineTo(CX + 38, CREASE_Y - 4);
      ctx.stroke();

      // Pitch Bounce Target Marker during bowl
      if (st.phase === 'bowl' && !st.ball.bounced) {
        ctx.strokeStyle = st.delivery.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(st.ball.x, st.delivery.bounceY, 8, 4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Sweet-spot Timing Ring at crease
      if (st.phase === 'bowl') {
        const inZone = st.ball.y >= CREASE_Y - 34 && st.ball.y <= CREASE_Y + 12;
        ctx.strokeStyle = inZone ? '#22c55e' : 'rgba(250,204,21,0.35)';
        ctx.lineWidth = inZone ? 3 : 1.5;
        ctx.beginPath();
        ctx.ellipse(CX, CREASE_Y - 8, 18, 7, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Bowler end stumps
      ctx.fillStyle = '#fef08a';
      [-6, 0, 6].forEach((ox) => ctx.fillRect(CX + ox - 1, BOWL_Y - 10, 2, 12));

      // Striker end stumps
      if (st.stumpBreak > 0) {
        ctx.save();
        ctx.translate(CX, CREASE_Y + 12);
        ctx.rotate(-0.5);
        ctx.fillRect(-10, -14, 3, 14);
        ctx.rotate(1.1);
        ctx.fillRect(6, -14, 3, 14);
        ctx.restore();
      } else {
        ctx.fillStyle = '#fef08a';
        [-7, 0, 7].forEach((ox) => ctx.fillRect(CX + ox - 1, CREASE_Y + 4, 2, 14));
      }

      // Fielders (Blue kit with caps & legs)
      st.fielders.forEach((f) => {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath(); ctx.ellipse(f.x, f.y + 10, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(f.x - 4, f.y + 5, 3, 5);
        ctx.fillRect(f.x + 1, f.y + 5, 3, 5);
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(f.x - 5, f.y - 4, 10, 10);
        ctx.fillStyle = '#fed7aa';
        ctx.fillRect(f.x - 4, f.y - 10, 8, 6);
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(f.x - 4, f.y - 12, 8, 3);
      });

      // Wicket-Keeper crouching behind stumps
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(CX - 5, CREASE_Y + 24, 10, 9);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(CX - 4, CREASE_Y + 18, 8, 6);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(CX - 8, CREASE_Y + 24, 3, 4);
      ctx.fillRect(CX + 5, CREASE_Y + 24, 3, 4);

      // Bowler (Blue kit + animated bowling arm)
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(CX - 4, st.bowlerY + 4, 3, 6);
      ctx.fillRect(CX + 1, st.bowlerY + 4, 3, 6);
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(CX - 6, st.bowlerY - 8, 12, 12);
      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(CX - 4, st.bowlerY - 15, 8, 7);
      if (st.phase === 'runup') {
        ctx.fillStyle = '#fed7aa';
        ctx.fillRect(CX + 6, st.bowlerY - 14 + Math.sin(st.bowlerY * 0.4) * 5, 3, 8);
      }

      // Batsman (Red/Gold kit with pads, helmet visor & willow bat)
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(CX - 18, CREASE_Y - 16, 12, 14);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(CX - 17, CREASE_Y - 2, 4, 10);
      ctx.fillRect(CX - 11, CREASE_Y - 2, 4, 10);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(CX - 17, CREASE_Y - 24, 10, 8);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(CX - 13, CREASE_Y - 21, 6, 3);

      ctx.save();
      ctx.translate(CX - 8, CREASE_Y - 6);
      const swingProg = st.batSwing > 0 ? Math.sin((st.batSwing / 16) * Math.PI) : 0;
      const baseAngle = st.batDir === 'pull' ? -0.9 : st.batDir === 'cut' ? 0.9 : 0.25;
      ctx.rotate(baseAngle * swingProg);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-2, -6, 4, 8);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-3, 2, 6, 18);
      ctx.restore();

      // Ball shadow & ball
      if (st.phase === 'bowl' || st.phase === 'hit') {
        const b = st.ball;
        b.trail.forEach((t, i) => {
          ctx.fillStyle = `rgba(255,255,255,${(i + 1) * 0.08})`;
          ctx.beginPath(); ctx.arc(t.x, t.y, 3, 0, Math.PI * 2); ctx.fill();
        });
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath(); ctx.ellipse(b.x, b.y, 5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(b.x, b.y - b.z, 5 + Math.min(3, b.z * 0.08), 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(b.x - 2, b.y - b.z - 1, 4, 1.5);
      }

      // Top Scoreboard Pill
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(10, 8, W - 20, 28);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(10, 8, W - 20, 28);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 13px "Courier New", monospace';
      const oversDone = `${Math.floor((18 - st.ballsLeft) / 6)}.${(18 - st.ballsLeft) % 6}`;
      ctx.fillText(`SCORE: ${st.runs}/${st.wickets}`, 22, 26);
      ctx.fillStyle = '#facc15';
      ctx.fillText(`TARGET: ${st.target}`, 185, 26);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`OVERS: ${oversDone}/3.0`, 340, 26);
      ctx.fillStyle = st.delivery.color;
      ctx.fillText(st.delivery.name, 460, 26);

      // Banner
      if (st.banner.timer > 0) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.fillRect(CX - 165, 48, 330, 50);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.strokeRect(CX - 165, 48, 330, 50);
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 17px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(st.banner.text, CX, 70);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px "Courier New", monospace';
        ctx.fillText(st.banner.sub || 'TIME YOUR SHOT AS BALL REACHES CREASE', CX, 88);
        ctx.textAlign = 'left';
      }

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={() => swingBat('straight')} />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => swingBat('pull')}>PULL (A)</button>
          <button className="touch-btn wide" onPointerDown={() => swingBat('straight')}>LOFT (SPACE)</button>
          <button className="touch-btn" onPointerDown={() => swingBat('cut')}>CUT (D)</button>
        </div>
        <div className="touch-row">
          <button className="touch-btn wide" onPointerDown={() => swingBat('block')}>BLOCK (S)</button>
        </div>
      </div>
    </div>
  );
}
