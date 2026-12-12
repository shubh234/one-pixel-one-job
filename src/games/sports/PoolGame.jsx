import React, { useEffect, useRef, useState } from 'react';
import { sound } from '../../utils/sound';
import { ParticleFX } from '../../utils/canvasFX';
import { startNormalizedLoop } from '../../utils/gameLoop';

// ---------------- 8-ball pool vs CPU ----------------
const W = 600;
const H = 340;
const RAIL = 24; // cushion line
const R = 8.5;
const HEAD_X = RAIL + (W - 2 * RAIL) * 0.25;
const FOOT_X = RAIL + (W - 2 * RAIL) * 0.72;
const POCKETS = [
  { x: RAIL - 3, y: RAIL - 3, r: 15 }, { x: W / 2, y: RAIL - 7, r: 13 }, { x: W - RAIL + 3, y: RAIL - 3, r: 15 },
  { x: RAIL - 3, y: H - RAIL + 3, r: 15 }, { x: W / 2, y: H - RAIL + 7, r: 13 }, { x: W - RAIL + 3, y: H - RAIL + 3, r: 15 },
];
const BALL_COLORS = {
  1: '#facc15', 2: '#2563eb', 3: '#ef4444', 4: '#7c3aed', 5: '#f97316', 6: '#16a34a', 7: '#7f1d1d', 8: '#111827',
};
const colorOf = (n) => BALL_COLORS[n > 8 ? n - 8 : n];
const groupOf = (n) => (n === 8 ? 'eight' : n < 8 ? 'solids' : 'stripes');
const AIM_ERR = { easy: 0.05, normal: 0.022, hard: 0.008 }; // radians of CPU aiming noise

function rack() {
  const balls = [{ n: 0, x: HEAD_X, y: H / 2, vx: 0, vy: 0, sunk: false }];
  // Legal rack: 8 in the middle of the third row, one solid & one stripe in the back corners
  const order = [];
  const solids = [1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - 0.5);
  const stripes = [9, 10, 11, 12, 13, 14, 15].sort(() => Math.random() - 0.5);
  const cornerSolid = solids.pop();
  const cornerStripe = stripes.pop();
  const rest = [...solids, ...stripes].sort(() => Math.random() - 0.5);
  let k = 0;
  for (let col = 0; col < 5; col++) {
    for (let row = 0; row <= col; row++) {
      let n;
      if (col === 2 && row === 1) n = 8;
      else if (col === 4 && row === 0) n = Math.random() < 0.5 ? cornerSolid : cornerStripe;
      else if (col === 4 && row === 4) n = balls.some((b) => b.n === cornerSolid) || order.includes(cornerSolid) ? cornerStripe : cornerSolid;
      else n = rest[k++];
      order.push(n);
      balls.push({
        n,
        x: FOOT_X + col * (R * 2 * 0.875),
        y: H / 2 - col * R + row * R * 2 + (Math.random() - 0.5) * 0.2,
        vx: 0, vy: 0, sunk: false,
      });
    }
  }
  // the corner logic above can leave one of the corner balls unused; put it back if so
  const used = new Set(balls.map((b) => b.n));
  const missing = [cornerSolid, cornerStripe].filter((n) => !used.has(n));
  balls.forEach((b) => {
    if (b.n === undefined && missing.length) b.n = missing.shift();
  });
  return balls;
}

const segDist = (px, py, ax, ay, bx, by) => {
  const vx = bx - ax;
  const vy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
};

export function PoolGame({ setScore, paused, onGameOver, setHudInfo, difficulty = 'normal' }) {
  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const [, rerender] = useState(0);
  if (!stateRef.current) {
    stateRef.current = {
      balls: rack(),
      turn: 'player',
      groups: { player: null, cpu: null },
      ballInHand: false,
      breakShot: true,
      moving: false,
      shot: null, // { shooter, firstHit, potted: [], scratch }
      aim: null, // player aim { x, y } pointer
      placing: false,
      cpuPlan: null,
      cpuTimer: 0,
      message: 'Your break! Drag anywhere to aim, release to shoot.',
      score: 0,
      ended: false,
      fx: new ParticleFX(),
    };
  }

  const legalTargets = (st, who) => {
    const g = st.groups[who];
    const live = st.balls.filter((b) => b.n !== 0 && !b.sunk);
    if (!g) return live.filter((b) => b.n !== 8);
    const own = live.filter((b) => groupOf(b.n) === g);
    return own.length ? own : live.filter((b) => b.n === 8);
  };

  const updateHud = (st) => {
    const g = st.groups.player;
    const left = g ? st.balls.filter((b) => !b.sunk && groupOf(b.n) === g).length : 7;
    setHudInfo({
      levelLabel: 'YOUR BALLS',
      level: g ? `${g.toUpperCase()} · ${left} LEFT` : 'OPEN TABLE',
      livesLabel: 'TURN',
      lives: st.turn === 'player' ? 'YOU' : 'CPU',
    });
  };

  useEffect(() => {
    updateHud(stateRef.current);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const strike = (st, angle, power) => {
    const cue = st.balls[0];
    cue.vx = Math.cos(angle) * power;
    cue.vy = Math.sin(angle) * power;
    st.moving = true;
    st.shot = { shooter: st.turn, firstHit: null, potted: [], scratch: false, cushionAfterHit: false };
    st.ballInHand = false;
    st.aim = null;
    sound.play('shoot');
  };

  // ---------- CPU brain: ghost-ball aiming over every legal ball × pocket ----------
  const pathClear = (st, ax, ay, bx, by, ignore) =>
    st.balls.every((o) => o.sunk || ignore.includes(o) || segDist(o.x, o.y, ax, ay, bx, by) > R * 2 - 0.5);

  const bestShot = (st, cueX, cueY) => {
    const cue = st.balls[0];
    let best = null;
    for (const t of legalTargets(st, 'cpu')) {
      for (const p of POCKETS) {
        const dx = p.x - t.x;
        const dy = p.y - t.y;
        const dl = Math.hypot(dx, dy);
        const gx = t.x - (dx / dl) * R * 2;
        const gy = t.y - (dy / dl) * R * 2;
        const ax = gx - cueX;
        const ay = gy - cueY;
        const al = Math.hypot(ax, ay);
        if (al < 1) continue;
        const cut = Math.acos(Math.max(-1, Math.min(1, (ax * dx + ay * dy) / (al * dl))));
        if (cut > 1.35) continue;
        if (!pathClear(st, cueX, cueY, gx, gy, [cue, t])) continue;
        if (!pathClear(st, t.x, t.y, p.x, p.y, [cue, t])) continue;
        const quality = Math.cos(cut) ** 2 / (1 + (al + dl) / 260);
        if (!best || quality > best.quality) {
          best = { quality, angle: Math.atan2(ay, ax), power: Math.min(12, 3.2 + (al + dl * 1.6) / 52), target: t };
        }
      }
    }
    return best;
  };

  const planCpu = (st) => {
    const cue = st.balls[0];
    if (st.ballInHand) {
      // try spots on a grid and keep the one with the easiest shot
      let bestSpot = null;
      for (let x = RAIL + 20; x < W - RAIL - 20; x += 24) {
        for (let y = RAIL + 20; y < H - RAIL - 20; y += 24) {
          if (st.balls.some((b) => b.n !== 0 && !b.sunk && Math.hypot(b.x - x, b.y - y) < R * 2.4)) continue;
          const s = bestShot(st, x, y);
          if (s && (!bestSpot || s.quality > bestSpot.s.quality)) bestSpot = { x, y, s };
        }
      }
      if (bestSpot) { cue.x = bestSpot.x; cue.y = bestSpot.y; }
      cue.sunk = false;
    }
    let shot = bestShot(st, cue.x, cue.y);
    if (!shot) {
      // no clean pot: at least make a legal hit on the nearest own ball
      const targets = legalTargets(st, 'cpu');
      const t = targets.sort((a, b) => Math.hypot(a.x - cue.x, a.y - cue.y) - Math.hypot(b.x - cue.x, b.y - cue.y))[0];
      shot = { angle: Math.atan2(t.y - cue.y, t.x - cue.x), power: 7 };
    }
    const err = (Math.random() * 2 - 1) * (AIM_ERR[difficulty] ?? 0.022);
    st.cpuPlan = { angle: shot.angle + err, power: shot.power, shown: 0 };
    st.cpuTimer = 70;
  };

  const resolveShot = (st) => {
    const sh = st.shot;
    st.shot = null;
    const who = sh.shooter;
    const other = who === 'player' ? 'cpu' : 'player';
    const myGroupBefore = st.groups[who];
    const groupClearedBefore = myGroupBefore && sh.potted.filter((n) => groupOf(n) === myGroupBefore).length ===
      st.balls.filter((b) => b.sunk && groupOf(b.n) === myGroupBefore).length &&
      st.balls.filter((b) => groupOf(b.n) === myGroupBefore).every((b) => b.sunk) &&
      false;
    // own-group balls still on the table before this shot
    const ownLeftBefore = myGroupBefore
      ? st.balls.filter((b) => groupOf(b.n) === myGroupBefore && (!b.sunk || sh.potted.includes(b.n))).length
      : 7;

    let foul = sh.scratch || sh.firstHit === null;
    if (!foul && myGroupBefore) {
      const onEight = ownLeftBefore === 0;
      foul = onEight ? sh.firstHit !== 8 : groupOf(sh.firstHit) !== myGroupBefore;
    } else if (!foul && !myGroupBefore && sh.firstHit === 8 && !st.breakShot) {
      foul = true;
    }
    const wasBreak = st.breakShot;
    st.breakShot = false;

    // 8-ball decides the game
    if (sh.potted.includes(8)) {
      const legalWin = !foul && myGroupBefore && ownLeftBefore === 0 && !groupClearedBefore;
      st.ended = true;
      const playerWins = (who === 'player') === Boolean(legalWin);
      if (playerWins) {
        st.score += 1500;
        setScore(st.score);
        onGameOver(st.score, who === 'player' ? 'You sank the 8-ball to win the rack!' : 'CPU fouled on the 8-ball — you win!', 'YOU WIN!');
      } else {
        onGameOver(st.score, who === 'player' ? (wasBreak ? 'Potted the 8 on the break with a foul!' : 'You sank the 8-ball too early!') : 'CPU cleared its group and sank the 8-ball.');
      }
      return;
    }

    // Assign groups on the first legal pot from an open table
    if (!myGroupBefore && !foul) {
      const firstGroupPot = sh.potted.find((n) => n !== 8);
      if (firstGroupPot) {
        st.groups[who] = groupOf(firstGroupPot);
        st.groups[other] = st.groups[who] === 'solids' ? 'stripes' : 'solids';
        st.fx.popup(W / 2, H / 2 - 30, `${who === 'player' ? 'YOU' : 'CPU'}: ${st.groups[who].toUpperCase()}`, '#facc15');
      }
    }

    // Player scoring
    sh.potted.forEach((n) => {
      if (st.groups.player && groupOf(n) === st.groups.player) st.score += 100;
    });
    setScore(st.score);

    const myGroup = st.groups[who];
    const pottedOwn = sh.potted.some((n) => (myGroup ? groupOf(n) === myGroup : n !== 8));
    let keepTurn = !foul && pottedOwn;

    if (foul) {
      st.ballInHand = true;
      const cue = st.balls[0];
      if (cue.sunk) { cue.sunk = false; cue.x = HEAD_X; cue.y = H / 2; cue.vx = 0; cue.vy = 0; }
      st.message = `${who === 'player' ? 'Foul' : 'CPU foul'}${sh.scratch ? ' (scratch)' : sh.firstHit === null ? ' (no ball hit)' : ' (wrong ball first)'} — ${other === 'player' ? 'ball in hand: drag the cue ball to place it' : 'CPU has ball in hand'}.`;
      keepTurn = false;
      sound.play('hit');
    } else if (keepTurn) {
      st.message = who === 'player' ? 'Nice pot — shoot again!' : 'CPU potted and shoots again…';
    } else {
      st.message = other === 'player' ? 'Your shot.' : 'CPU is lining up…';
    }
    st.turn = keepTurn ? who : other;
    if (st.turn === 'cpu') planCpu(st);
    updateHud(st);
    rerender((x) => x + 1);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');

    const drawBall = (b) => {
      const { x, y, n } = b;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.arc(x + 1.5, y + 2, R, 0, Math.PI * 2); ctx.fill();
      if (n === 0) {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
      } else if (n > 8) {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
        ctx.save();
        ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = colorOf(n);
        ctx.fillRect(x - R, y - R * 0.55, R * 2, R * 1.1);
        ctx.restore();
      } else {
        ctx.fillStyle = colorOf(n);
        ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
      }
      if (n !== 0) {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#111827';
        ctx.font = 'bold 6px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(n), x, y + 2.2);
        ctx.textAlign = 'left';
      }
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(x - 3, y - 3, 2, 0, Math.PI * 2); ctx.fill();
    };

    const predictLine = (st, angle) => {
      // ghost-ball aiming guide: first ball the cue ball would hit + that ball's direction
      const cue = st.balls[0];
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      let hit = null;
      let tHit = 700;
      for (const b of st.balls) {
        if (b.n === 0 || b.sunk) continue;
        const fx = b.x - cue.x;
        const fy = b.y - cue.y;
        const proj = fx * dx + fy * dy;
        if (proj <= 0) continue;
        const perp2 = fx * fx + fy * fy - proj * proj;
        if (perp2 > (2 * R) ** 2) continue;
        const t = proj - Math.sqrt((2 * R) ** 2 - perp2);
        if (t < tHit) { tHit = t; hit = b; }
      }
      // clamp to the cushion if nothing is hit
      const maxX = dx > 0 ? (W - RAIL - R - cue.x) / dx : dx < 0 ? (RAIL + R - cue.x) / dx : Infinity;
      const maxY = dy > 0 ? (H - RAIL - R - cue.y) / dy : dy < 0 ? (RAIL + R - cue.y) / dy : Infinity;
      const wallT = Math.min(maxX, maxY);
      if (!hit || wallT < tHit) return { gx: cue.x + dx * wallT, gy: cue.y + dy * wallT, hit: null };
      const gx = cue.x + dx * tHit;
      const gy = cue.y + dy * tHit;
      return { gx, gy, hit, ox: hit.x - gx, oy: hit.y - gy };
    };

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        // CPU turn
        if (st.turn === 'cpu' && !st.moving && st.cpuPlan) {
          st.cpuTimer -= dt;
          st.cpuPlan.shown = Math.min(1, st.cpuPlan.shown + 0.03 * dt);
          if (st.cpuTimer <= 0) {
            const plan = st.cpuPlan;
            st.cpuPlan = null;
            strike(st, plan.angle, plan.power);
          }
        }

        if (st.moving) {
          const SUB = 6;
          const sdt = dt / SUB;
          for (let s = 0; s < SUB; s++) {
            const live = st.balls.filter((b) => !b.sunk);
            live.forEach((b) => { b.x += b.vx * sdt; b.y += b.vy * sdt; });
            for (let i = 0; i < live.length; i++) {
              for (let j = i + 1; j < live.length; j++) {
                const a = live[i];
                const b = live[j];
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const d = Math.hypot(dx, dy);
                if (d < R * 2 && d > 0) {
                  const nx = dx / d;
                  const ny = dy / d;
                  const ov = R * 2 - d;
                  a.x -= nx * ov / 2; a.y -= ny * ov / 2;
                  b.x += nx * ov / 2; b.y += ny * ov / 2;
                  const p = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
                  if (p > 0) {
                    const imp = p * 0.96;
                    a.vx -= imp * nx; a.vy -= imp * ny;
                    b.vx += imp * nx; b.vy += imp * ny;
                    if (st.shot && st.shot.firstHit === null) {
                      if (a.n === 0) st.shot.firstHit = b.n;
                      else if (b.n === 0) st.shot.firstHit = a.n;
                    }
                    if (p > 0.8) sound.play('move');
                  }
                }
              }
            }
            live.forEach((b) => {
              for (const pk of POCKETS) {
                if (Math.hypot(b.x - pk.x, b.y - pk.y) < pk.r) {
                  b.sunk = true; b.vx = 0; b.vy = 0;
                  st.fx.burst(pk.x, pk.y, b.n === 0 ? '#ffffff' : colorOf(b.n), 12);
                  if (b.n === 0) { st.shot && (st.shot.scratch = true); sound.play('hit'); }
                  else { st.shot && st.shot.potted.push(b.n); sound.play('score'); }
                  return;
                }
              }
              // cushions (pocket mouths are open: skip the bounce near a pocket)
              const nearPocket = POCKETS.some((pk) => Math.hypot(b.x - pk.x, b.y - pk.y) < pk.r + R + 4);
              if (nearPocket) return;
              if (b.x < RAIL + R) { b.x = RAIL + R; b.vx = Math.abs(b.vx) * 0.8; }
              if (b.x > W - RAIL - R) { b.x = W - RAIL - R; b.vx = -Math.abs(b.vx) * 0.8; }
              if (b.y < RAIL + R) { b.y = RAIL + R; b.vy = Math.abs(b.vy) * 0.8; }
              if (b.y > H - RAIL - R) { b.y = H - RAIL - R; b.vy = -Math.abs(b.vy) * 0.8; }
            });
            // safety: a ball that squeezed past a pocket mouth outside the table is pocketed
            live.forEach((b) => {
              if (!b.sunk && (b.x < 4 || b.x > W - 4 || b.y < 4 || b.y > H - 4)) {
                b.sunk = true; b.vx = 0; b.vy = 0;
                if (b.n === 0) { if (st.shot) st.shot.scratch = true; } else if (st.shot) st.shot.potted.push(b.n);
              }
            });
          }
          const f = Math.pow(0.986, dt);
          let any = false;
          st.balls.forEach((b) => {
            if (b.sunk) return;
            b.vx *= f; b.vy *= f;
            if (Math.hypot(b.vx, b.vy) < 0.06) { b.vx = 0; b.vy = 0; } else any = true;
          });
          if (!any) {
            st.moving = false;
            if (st.shot) resolveShot(st);
            if (st.ended) return;
          }
        }
      }

      // ---------- render ----------
      ctx.fillStyle = '#5b3416';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#7c4a1e';
      ctx.fillRect(6, 6, W - 12, H - 12);
      ctx.fillStyle = '#0f6b3a';
      ctx.fillRect(RAIL - 8, RAIL - 8, W - 2 * RAIL + 16, H - 2 * RAIL + 16);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(RAIL, RAIL, W - 2 * RAIL, H - 2 * RAIL);
      // head string + foot spot
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(HEAD_X, RAIL); ctx.lineTo(HEAD_X, H - RAIL); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.beginPath(); ctx.arc(FOOT_X, H / 2, 2, 0, Math.PI * 2); ctx.fill();
      // diamonds
      ctx.fillStyle = '#fde68a';
      for (let i = 1; i < 8; i++) {
        if (i === 4) continue;
        const x = RAIL + ((W - 2 * RAIL) / 8) * i;
        ctx.fillRect(x - 1.5, 10, 3, 3); ctx.fillRect(x - 1.5, H - 13, 3, 3);
      }
      for (let i = 1; i < 4; i++) {
        const y = RAIL + ((H - 2 * RAIL) / 4) * i;
        ctx.fillRect(10, y - 1.5, 3, 3); ctx.fillRect(W - 13, y - 1.5, 3, 3);
      }
      POCKETS.forEach((pk) => {
        ctx.fillStyle = '#020617';
        ctx.beginPath(); ctx.arc(pk.x, pk.y, pk.r, 0, Math.PI * 2); ctx.fill();
      });

      const cue = st.balls[0];
      // aim guide
      let aimAngle = null;
      let power = 0;
      if (st.turn === 'player' && st.aim && !st.moving && !st.placing) {
        const dx = st.aim.sx - st.aim.x;
        const dy = st.aim.sy - st.aim.y;
        const len = Math.hypot(dx, dy);
        if (len > 4) {
          aimAngle = Math.atan2(dy, dx);
          power = Math.min(1, len / 140);
        }
      } else if (st.turn === 'cpu' && st.cpuPlan && !st.moving) {
        aimAngle = st.cpuPlan.angle;
        power = st.cpuPlan.power / 13 * st.cpuPlan.shown;
      }
      if (aimAngle !== null && !cue.sunk) {
        const pr = predictLine(st, aimAngle);
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(cue.x, cue.y); ctx.lineTo(pr.gx, pr.gy); ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath(); ctx.arc(pr.gx, pr.gy, R, 0, Math.PI * 2); ctx.stroke();
        if (pr.hit && st.turn === 'player') {
          const ol = Math.hypot(pr.ox, pr.oy) || 1;
          ctx.strokeStyle = 'rgba(250,204,21,0.8)';
          ctx.beginPath(); ctx.moveTo(pr.hit.x, pr.hit.y); ctx.lineTo(pr.hit.x + (pr.ox / ol) * 60, pr.hit.y + (pr.oy / ol) * 60); ctx.stroke();
        }
        // cue stick
        const back = 14 + power * 40;
        ctx.strokeStyle = '#e7c08a';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cue.x - Math.cos(aimAngle) * back, cue.y - Math.sin(aimAngle) * back);
        ctx.lineTo(cue.x - Math.cos(aimAngle) * (back + 170), cue.y - Math.sin(aimAngle) * (back + 170));
        ctx.stroke();
        ctx.strokeStyle = '#1f2937';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cue.x - Math.cos(aimAngle) * back, cue.y - Math.sin(aimAngle) * back);
        ctx.lineTo(cue.x - Math.cos(aimAngle) * (back + 8), cue.y - Math.sin(aimAngle) * (back + 8));
        ctx.stroke();
        // power meter
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(W / 2 - 70, H - 14, 140, 7);
        ctx.fillStyle = power > 0.8 ? '#ef4444' : '#facc15';
        ctx.fillRect(W / 2 - 70, H - 14, 140 * power, 7);
      }

      st.balls.forEach((b) => { if (!b.sunk) drawBall(b); });
      if (st.ballInHand && st.turn === 'player' && !st.moving) {
        ctx.strokeStyle = '#facc15';
        ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.arc(cue.x, cue.y, R + 5, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }

      // potted-ball racks along the top rail
      const potted = st.balls.filter((b) => b.sunk && b.n !== 0);
      potted.forEach((b, i) => drawBall({ n: b.n, x: 40 + i * 19, y: 12 }));

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo, difficulty]); // eslint-disable-line react-hooks/exhaustive-deps

  const toCanvas = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * W, y: ((e.clientY - rect.top) / rect.height) * H };
  };

  useEffect(() => {
    const onMove = (e) => {
      const st = stateRef.current;
      if (!canvasRef.current) return;
      const p = toCanvas(e);
      if (st.placing) {
        const cue = st.balls[0];
        const nx = Math.max(RAIL + R, Math.min(W - RAIL - R, p.x));
        const ny = Math.max(RAIL + R, Math.min(H - RAIL - R, p.y));
        if (st.balls.every((b) => b.n === 0 || b.sunk || Math.hypot(b.x - nx, b.y - ny) > R * 2 + 0.5)) {
          cue.x = nx; cue.y = ny;
        }
      } else if (st.aim) {
        st.aim.x = p.x; st.aim.y = p.y;
      }
    };
    const onUp = () => {
      const st = stateRef.current;
      if (st.placing) { st.placing = false; return; }
      if (!st.aim) return;
      const dx = st.aim.sx - st.aim.x;
      const dy = st.aim.sy - st.aim.y;
      const len = Math.hypot(dx, dy);
      if (len > 8 && !st.moving && st.turn === 'player') strike(st, Math.atan2(dy, dx), Math.min(1, len / 140) * 13);
      st.aim = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const st = stateRef.current;
  return (
    <div className="game-wrap">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="game-canvas"
        style={{ touchAction: 'none' }}
        onPointerDown={(e) => {
          const s = stateRef.current;
          if (paused || s.moving || s.turn !== 'player' || s.ended) return;
          const p = toCanvas(e);
          const cue = s.balls[0];
          if (s.ballInHand && Math.hypot(p.x - cue.x, p.y - cue.y) < R * 2.6) {
            s.placing = true;
            return;
          }
          s.aim = { sx: p.x, sy: p.y, x: p.x, y: p.y };
        }}
      />
      <div className="game-status-bar">{st.message} Drag anywhere and pull back to aim · release to shoot.</div>
    </div>
  );
}
