import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { diffMult } from '../../utils/difficulty';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 460;
const H = 440;
const TABLE_TOP_Y = 76;
const TABLE_BOT_Y = 382;
const NET_Y = (TABLE_TOP_Y + TABLE_BOT_Y) / 2;
const TOP_HALF_W = 112;
const BOT_HALF_W = 178;

function tableHalfW(y) {
  const t = Math.max(0, Math.min(1, (y - TABLE_TOP_Y) / (TABLE_BOT_Y - TABLE_TOP_Y)));
  return TOP_HALF_W + (BOT_HALF_W - TOP_HALF_W) * t;
}

export function TableTennisGame({ setScore, paused, onGameOver, setHudInfo, difficulty = 'normal' }) {
  const canvasRef = useRef(null);
  const dm = diffMult(difficulty);
  const keysRef = useRef({});
  const stateRef = useRef({
    px: 0, // normalized -1..1 across table width
    cx: 0,
    pSwing: 0,
    cSwing: 0,
    // Ball in normalized table coords: x (-1.15..1.15), y (0=top..1=bot), z (height)
    ball: { x: 0, y: 0.5, z: 18, vx: 0.008, vy: 0.015, vz: 0.8, trail: [] },
    pPts: 0,
    cPts: 0,
    rally: 0,
    totalScore: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 7, level: 1 });
  }, [setHudInfo]);

  const serve = (dir) => {
    stateRef.current.ball = {
      x: (Math.random() - 0.5) * 0.4,
      y: 0.5,
      z: 22,
      vx: (Math.random() - 0.5) * 0.012,
      vy: dir * 0.014,
      vz: 1.0,
      trail: [],
    };
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      if (e.code === 'Space') e.preventDefault();
    };
    const up = (e) => { keysRef.current[e.key] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  const onPointerMove = (e) => {
    if (paused || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * W;
    const norm = (cx - W / 2) / BOT_HALF_W;
    stateRef.current.px = Math.max(-1.05, Math.min(1.05, norm));
  };

  useEffect(() => {
    window.addEventListener('pointermove', onPointerMove);
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const toScreen = (nx, ny) => {
      const sy = TABLE_TOP_Y + (TABLE_BOT_Y - TABLE_TOP_Y) * ny;
      const hw = tableHalfW(sy);
      return { x: W / 2 + nx * hw, y: sy };
    };

    const drawRacket = (sx, sy, isPlayer, swing) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate((isPlayer ? -1 : 1) * swing * 0.06);
      // Handle
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-3, isPlayer ? 10 : -22, 6, 14);
      // Blade rim + red/black rubber
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isPlayer ? '#ef4444' : '#1e293b';
      ctx.beginPath();
      ctx.ellipse(0, isPlayer ? -1 : 1, 15, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        if (st.pSwing > 0) st.pSwing = Math.max(0, st.pSwing - dt);
        if (st.cSwing > 0) st.cSwing = Math.max(0, st.cSwing - dt);

        if (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft) st.px -= 0.032 * dt;
        if (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight) st.px += 0.032 * dt;
        st.px = Math.max(-1.05, Math.min(1.05, st.px));

        // CPU tracks ball smoothly
        const cpuSpeed = (0.017 + Math.min(0.012, st.pPts * 0.0015)) * dm;
        st.cx += Math.sign(st.ball.x - st.cx) * Math.min(Math.abs(st.ball.x - st.cx), cpuSpeed * dt);
        st.cx = Math.max(-0.98, Math.min(0.98, st.cx));

        const b = st.ball;
        const pos = toScreen(b.x, b.y);
        b.trail.push({ x: pos.x, y: pos.y - b.z });
        if (b.trail.length > 7) b.trail.shift();

        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vz -= 0.14 * dt;
        b.z += b.vz * dt;

        // Table bounce when ball is over the tabletop
        if (b.z <= 0 && b.y >= 0 && b.y <= 1 && Math.abs(b.x) <= 1.02) {
          b.z = 0;
          b.vz = 2.6 + Math.min(1.1, Math.abs(b.vy) * 45);
          sound.play('click');
        }

        // Side cushion soft guide so rallies stay fun
        if (b.x < -1.04) { b.x = -1.04; b.vx = Math.abs(b.vx); }
        if (b.x > 1.04) { b.x = 1.04; b.vx = -Math.abs(b.vx); }

        // Player racket hit (near bottom edge y ~ 0.94..1.05)
        if (b.vy > 0 && b.y >= 0.92 && b.y <= 1.08 && Math.abs(b.x - st.px) < 0.24) {
          const smash = keysRef.current[' '] ? 1.24 : 1.0;
          b.vy = -Math.min(0.029, Math.abs(b.vy) * 1.04 * smash);
          b.vx = (b.x - st.px) * 0.055;
          b.vz = smash > 1 ? 2.1 : 2.8;
          st.pSwing = 12;
          st.rally += 1;
          st.totalScore += smash > 1 ? 20 : 10;
          setScore(st.totalScore);
          const pPos = toScreen(b.x, b.y);
          st.fx.burst(pPos.x, pPos.y - b.z, '#fde047', 10);
          sound.play('collect');
        }

        // CPU racket hit (far top edge y ~ -0.05..0.08)
        if (b.vy < 0 && b.y <= 0.08 && b.y >= -0.08 && Math.abs(b.x - st.cx) < 0.24) {
          b.vy = Math.min(0.027, Math.abs(b.vy) * 1.03);
          b.vx = (b.x - st.cx) * 0.048 + (Math.random() - 0.5) * 0.006;
          b.vz = 2.6;
          st.cSwing = 12;
          sound.play('move');
        }

        // Point scored
        if (b.y < -0.14) {
          st.pPts += 1;
          st.totalScore += 60;
          setScore(st.totalScore);
          setHudInfo({ lives: Math.max(0, 7 - st.cPts), level: st.pPts + 1 });
          sound.play('score');
          if (st.pPts >= 7) {
            st.ended = true;
            onGameOver(st.totalScore + 150, `Won Table Tennis ${st.pPts}–${st.cPts}!`, 'MATCH WON!');
            return;
          }
          serve(1);
        } else if (b.y > 1.15) {
          st.cPts += 1;
          setHudInfo({ lives: Math.max(0, 7 - st.cPts), level: st.pPts + 1 });
          sound.play('hit');
          if (st.cPts >= 7) {
            st.ended = true;
            onGameOver(st.totalScore, `CPU won ${st.cPts}–${st.pPts}.`);
            return;
          }
          serve(-1);
        }
      }

      // Gym Arena Floor
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(16, 16, W - 32, H - 32);

      // Table Shadow & Apron
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.moveTo(W / 2 - TOP_HALF_W, TABLE_TOP_Y + 14);
      ctx.lineTo(W / 2 + TOP_HALF_W, TABLE_TOP_Y + 14);
      ctx.lineTo(W / 2 + BOT_HALF_W + 6, TABLE_BOT_Y + 20);
      ctx.lineTo(W / 2 - BOT_HALF_W - 6, TABLE_BOT_Y + 20);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(W / 2 - BOT_HALF_W, TABLE_BOT_Y, BOT_HALF_W * 2, 12);

      // Royal Blue 3D Tabletop
      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath();
      ctx.moveTo(W / 2 - TOP_HALF_W, TABLE_TOP_Y);
      ctx.lineTo(W / 2 + TOP_HALF_W, TABLE_TOP_Y);
      ctx.lineTo(W / 2 + BOT_HALF_W, TABLE_BOT_Y);
      ctx.lineTo(W / 2 - BOT_HALF_W, TABLE_BOT_Y);
      ctx.closePath();
      ctx.fill();

      // White Edge Lines & Center Service Line
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2, TABLE_TOP_Y);
      ctx.lineTo(W / 2, TABLE_BOT_Y);
      ctx.stroke();

      // Far CPU Racket
      const cpuPos = toScreen(st.cx, 0.02);
      drawRacket(cpuPos.x, cpuPos.y - 6, false, st.cSwing);

      // 3D Net across middle
      const netHW = tableHalfW(NET_Y);
      ctx.fillStyle = '#334155';
      ctx.fillRect(W / 2 - netHW - 8, NET_Y - 14, 6, 16);
      ctx.fillRect(W / 2 + netHW + 2, NET_Y - 14, 6, 16);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.28)';
      ctx.fillRect(W / 2 - netHW - 2, NET_Y - 13, netHW * 2 + 4, 13);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2 - netHW - 2, NET_Y - 13);
      ctx.lineTo(W / 2 + netHW + 2, NET_Y - 13);
      ctx.stroke();

      // Ball shadow & 3-star orange ping-pong ball
      const bPos = toScreen(st.ball.x, st.ball.y);
      const scale = 0.72 + st.ball.y * 0.4;
      st.ball.trail.forEach((t, i) => {
        ctx.fillStyle = `rgba(251, 146, 60, ${(i + 1) * 0.08})`;
        ctx.beginPath(); ctx.arc(t.x, t.y, 4 * scale, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath(); ctx.ellipse(bPos.x, bPos.y, 6 * scale, 3 * scale, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath(); ctx.arc(bPos.x, bPos.y - Math.max(0, st.ball.z), 6.5 * scale, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath(); ctx.arc(bPos.x - 2, bPos.y - Math.max(0, st.ball.z) - 2, 2.2 * scale, 0, Math.PI * 2); ctx.fill();

      // Near Player Racket
      const pPos = toScreen(st.px, 0.98);
      drawRacket(pPos.x, pPos.y + 4, true, st.pSwing);

      // Scoreboard Header
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(W / 2 - 90, 22, 180, 32);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(W / 2 - 90, 22, 180, 32);
      ctx.font = 'bold 15px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ef4444';
      ctx.fillText(`YOU ${st.pPts}`, W / 2 - 44, 43);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(`-`, W / 2, 43);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`${st.cPts} CPU`, W / 2 + 44, 43);
      ctx.textAlign = 'left';

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  const setTouch = (k, v) => { keysRef.current[k] = v; };

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerMove={onPointerMove} />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => setTouch('touchLeft', true)} onPointerUp={() => setTouch('touchLeft', false)} onPointerLeave={() => setTouch('touchLeft', false)}>LEFT</button>
          <button className="touch-btn" onPointerDown={() => setTouch(' ', true)} onPointerUp={() => setTouch(' ', false)} onPointerLeave={() => setTouch(' ', false)}>SMASH</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>RIGHT</button>
        </div>
      </div>
    </div>
  );
}
