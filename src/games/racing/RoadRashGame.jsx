import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { drawSkyBackdrop, ParticleFX } from '../../utils/canvasFX';

const W = 500;
const H = 360;
const HORIZON = 144;

function drawMotoGraphic(ctx, x, y, scale, bodyColor, lean = 0, punchDir = 0, nitroOn = false) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  const s = scale;
  const lx = Math.round(lean * 4 * s);

  // Drop shadow on asphalt
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(-14 * s, -2 * s, 28 * s, 5 * s);

  // Rear tire
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-5 * s, -16 * s, 10 * s, 16 * s);
  ctx.fillStyle = '#334155';
  ctx.fillRect(-3 * s, -14 * s, 6 * s, 12 * s);

  // Twin chrome exhausts
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-11 * s, -12 * s, 4 * s, 9 * s);
  ctx.fillRect(7 * s, -12 * s, 4 * s, 9 * s);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(-10 * s, -12 * s, 2 * s, 7 * s);
  ctx.fillRect(8 * s, -12 * s, 2 * s, 7 * s);

  if (nitroOn) {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-11 * s, -3 * s, 4 * s, 9 * s);
    ctx.fillRect(7 * s, -3 * s, 4 * s, 9 * s);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(-10 * s, -3 * s, 2 * s, 5 * s);
    ctx.fillRect(8 * s, -3 * s, 2 * s, 5 * s);
  }

  // Fairing & Tail light
  ctx.fillStyle = bodyColor;
  ctx.fillRect(-9 * s + lx * 0.4, -26 * s, 18 * s, 12 * s);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-5 * s + lx * 0.4, -22 * s, 10 * s, 4 * s); // brake light / stripe

  // Handlebars
  ctx.fillStyle = '#475569';
  ctx.fillRect(-14 * s + lx * 0.6, -28 * s, 28 * s, 3 * s);

  // Rider leather jacket
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-8 * s + lx * 0.8, -40 * s, 16 * s, 15 * s);
  ctx.fillStyle = bodyColor;
  ctx.fillRect(-8 * s + lx * 0.8, -38 * s, 3 * s, 10 * s);
  ctx.fillRect(5 * s + lx * 0.8, -38 * s, 3 * s, 10 * s);

  // Helmet & dark visor
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(-5 * s + lx, -50 * s, 10 * s, 10 * s);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-4 * s + lx, -47 * s, 8 * s, 4 * s);
  ctx.fillStyle = bodyColor;
  ctx.fillRect(-2 * s + lx, -50 * s, 4 * s, 3 * s);

  // Punching arm
  if (punchDir !== 0) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(punchDir > 0 ? 8 * s + lx : -22 * s + lx, -38 * s, 14 * s, 5 * s);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(punchDir > 0 ? 20 * s + lx : -26 * s + lx, -39 * s, 6 * s, 7 * s);
  }

  ctx.restore();
}

export function RoadRashGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const keysRef = useRef({});
  const stateRef = useRef({
    px: 0,
    lean: 0,
    speed: 52, // Comfortable cruising MPH
    nitro: 100,
    nitroOn: false,
    hp: 100,
    trackZ: 0,
    punchT: 0,
    punchDir: 1,
    invuln: 0,
    rivals: [
      { lane: -0.42, z: 0.32, hp: 2, color: '#38bdf8', fallen: 0 },
      { lane: 0.42, z: 0.68, hp: 2, color: '#22c55e', fallen: 0 },
    ],
    cars: [
      { lane: -0.36, z: 0.88, color: '#f8fafc' },
      { lane: 0.36, z: 0.52, color: '#facc15' },
    ],
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1, lives: 3 });
  }, [setHudInfo]);

  const swingAttack = () => {
    const st = stateRef.current;
    if (paused || st.ended || st.punchT > 0) return;
    st.punchT = 18;
    let closest = null;
    let minD = 999;
    st.rivals.forEach((r) => {
      if (r.fallen <= 0 && r.z < 0.32) {
        const d = Math.abs(r.lane - st.px);
        if (d < minD) { minD = d; closest = r; }
      }
    });
    st.punchDir = closest && closest.lane < st.px ? -1 : 1;
    sound.play('shoot');

    if (closest && minD < 0.42 && closest.z > 0.03 && closest.z < 0.28) {
      closest.hp -= 1;
      st.fx.burst(W / 2 + st.punchDir * 34, H - 72, '#facc15', 14);
      sound.play('hit');
      if (closest.hp <= 0) {
        closest.fallen = 48;
        st.score += 250;
        st.nitro = Math.min(100, st.nitro + 30);
        setScore(Math.floor(st.score));
        sound.play('score');
      }
    }
  };

  useEffect(() => {
    const down = (e) => {
      keysRef.current[e.key] = true;
      keysRef.current[e.code] = true;
      if (e.code === 'Space' && !paused) { e.preventDefault(); swingAttack(); }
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

      const curve = Math.sin(st.trackZ * 0.0025) * 0.55;

      if (!paused) {
        if (st.punchT > 0) st.punchT = Math.max(0, st.punchT - dt);
        if (st.invuln > 0) st.invuln = Math.max(0, st.invuln - dt);

        const throttle = keysRef.current.ArrowUp || keysRef.current.w;
        const brake = keysRef.current.ArrowDown || keysRef.current.s;
        const wantNitro = (keysRef.current.x || keysRef.current.X || keysRef.current.touchNitro) && st.nitro > 2;
        st.nitroOn = wantNitro;
        if (st.nitroOn) st.nitro = Math.max(0, st.nitro - 0.5 * dt);
        else st.nitro = Math.min(100, st.nitro + 0.08 * dt);

        // Smooth, controllable speeds (cruising 55, throttle 85, nitro 115)
        const targetSpeed = st.nitroOn ? 115 : throttle ? 85 : 55;
        if (brake) st.speed = Math.max(28, st.speed - 1.2 * dt);
        else st.speed += (targetSpeed - st.speed) * 0.045 * dt;

        st.lean = 0;
        if (keysRef.current.ArrowLeft || keysRef.current.a || keysRef.current.touchLeft) {
          st.px -= 0.022 * dt;
          st.lean = -1;
        }
        if (keysRef.current.ArrowRight || keysRef.current.d || keysRef.current.touchRight) {
          st.px += 0.022 * dt;
          st.lean = 1;
        }
        st.px -= curve * (st.speed / 160) * 0.005 * dt;
        st.px = Math.max(-1.0, Math.min(1.0, st.px));

        st.trackZ += (st.speed / 24) * dt;
        st.score += (st.speed / 260) * dt;
        setScore(Math.floor(st.score));
        setHudInfo({ level: Math.floor(st.score / 400) + 1, lives: Math.max(1, Math.ceil(st.hp / 34)) });

        // Rivals stay near you for fun combat
        st.rivals.forEach((r) => {
          if (r.fallen > 0) {
            r.fallen -= dt;
            r.z -= 0.01 * dt;
            if (r.fallen <= 0 || r.z < -0.1) {
              r.z = 0.92;
              r.lane = (Math.random() - 0.5) * 1.1;
              r.hp = 2;
              r.fallen = 0;
            }
            return;
          }
          r.z -= ((st.speed - 52) / 4200) * dt;
          r.lane += Math.sin(st.trackZ * 0.03 + r.z * 5) * 0.004 * dt;
          if (r.z < 0.02) {
            r.z = 0.92;
            r.lane = (Math.random() - 0.5) * 1.1;
            r.hp = 2;
          } else if (r.z > 1.02) {
            r.z = 0.14;
          }
        });

        // Traffic cars at fair, readable speed
        st.cars.forEach((c) => {
          c.z -= ((st.speed + 10) / 3600) * dt;
          if (c.z < 0.02) {
            c.z = 0.98;
            c.lane = Math.random() < 0.5 ? -0.42 + Math.random() * 0.18 : 0.24 + Math.random() * 0.18;
          }
          if (st.invuln <= 0 && c.z > 0.08 && c.z < 0.15 && Math.abs(c.lane - st.px) < 0.22) {
            st.hp -= 34;
            st.invuln = 60;
            st.speed = 32;
            st.fx.burst(W / 2, H - 72, '#ef4444', 22);
            sound.play('hit');
            if (st.hp <= 0) {
              st.ended = true;
              onGameOver(Math.floor(st.score), 'Wrecked your superbike in traffic!');
            }
          }
        });
      }

      // Sunset sky & distant mountain silhouette
      drawSkyBackdrop(ctx, W, HORIZON, '#1e1b4b', '#f97316');
      ctx.fillStyle = '#312e81';
      ctx.beginPath();
      ctx.moveTo(0, HORIZON);
      ctx.lineTo(80, HORIZON - 28);
      ctx.lineTo(170, HORIZON - 10);
      ctx.lineTo(270, HORIZON - 36);
      ctx.lineTo(380, HORIZON - 12);
      ctx.lineTo(500, HORIZON - 26);
      ctx.lineTo(500, HORIZON);
      ctx.closePath();
      ctx.fill();

      // Smooth 2px Pseudo-3D Road Strips
      const roadH = H - HORIZON;
      for (let y = 0; y < roadH; y += 2) {
        const p = y / roadH;
        const z = 1 / (p + 0.08);
        const worldZ = st.trackZ + z * 7;
        const stripe = Math.floor(worldZ / 8) % 2 === 0;

        const centerX = W / 2 + curve * Math.pow(1 - p, 2) * 130 - st.px * p * 110;
        const halfW = 18 + p * 195;

        ctx.fillStyle = stripe ? '#15803d' : '#166534';
        ctx.fillRect(0, HORIZON + y, W, 2);

        ctx.fillStyle = stripe ? '#dc2626' : '#f8fafc';
        ctx.fillRect(centerX - halfW - 8 * p, HORIZON + y, halfW * 2 + 16 * p, 2);

        ctx.fillStyle = stripe ? '#334155' : '#3f4e64';
        ctx.fillRect(centerX - halfW, HORIZON + y, halfW * 2, 2);

        if (stripe) {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(centerX - 2 * p, HORIZON + y, Math.max(1, 4 * p), 2);
        }
      }

      // Roadside palm trees
      for (let i = 0; i < 6; i++) {
        const tz = ((i * 0.17 - (st.trackZ * 0.012) % 0.17) + 1) % 1;
        const p = 1 - tz;
        if (p < 0.05) continue;
        const y = HORIZON + p * roadH;
        const centerX = W / 2 + curve * Math.pow(1 - p, 2) * 130 - st.px * p * 110;
        const halfW = 18 + p * 195;
        const sc = 0.25 + p * 0.9;
        [-1, 1].forEach((side) => {
          const tx = Math.round(centerX + side * (halfW + 34 * p));
          ctx.fillStyle = '#78350f';
          ctx.fillRect(tx - Math.round(3 * sc), Math.round(y - 34 * sc), Math.round(6 * sc), Math.round(34 * sc));
          ctx.fillStyle = '#16a34a';
          ctx.fillRect(tx - Math.round(16 * sc), Math.round(y - 42 * sc), Math.round(32 * sc), Math.round(10 * sc));
        });
      }

      const project = (lane, z) => {
        const p = Math.max(0.02, 1 - z);
        const y = HORIZON + p * roadH;
        const centerX = W / 2 + curve * Math.pow(1 - p, 2) * 130 - st.px * p * 110;
        const halfW = 18 + p * 195;
        return { x: centerX + lane * halfW * 0.82, y, sc: 0.3 + p * 0.95 };
      };

      // Traffic cars (crisp shaded pixel-art sedans)
      st.cars
        .slice()
        .sort((a, b) => b.z - a.z)
        .forEach((c) => {
          const { x, y, sc } = project(c.lane, c.z);
          const cw = Math.round(48 * sc);
          const ch = Math.round(28 * sc);
          const cx = Math.round(x);
          const cy = Math.round(y);
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          ctx.fillRect(cx - cw / 2 - 2, cy - 3, cw + 4, 5);
          ctx.fillStyle = c.color;
          ctx.fillRect(cx - cw / 2, cy - ch, cw, ch);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(cx - cw * 0.36, cy - ch * 1.25, cw * 0.72, ch * 0.35);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(cx - cw * 0.32, cy - ch * 1.15, cw * 0.64, ch * 0.28);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(cx - cw * 0.44, cy - ch * 0.45, cw * 0.22, ch * 0.22);
          ctx.fillRect(cx + cw * 0.22, cy - ch * 0.45, cw * 0.22, ch * 0.22);
        });

      // Rival Bikers
      st.rivals
        .slice()
        .sort((a, b) => b.z - a.z)
        .forEach((r) => {
          const { x, y, sc } = project(r.lane, r.z);
          ctx.save();
          if (r.fallen > 0) {
            ctx.translate(x, y);
            ctx.rotate(1.2);
            drawMotoGraphic(ctx, 0, 0, Math.max(0.45, sc * 0.85), r.color, 0, 0, false);
          } else {
            drawMotoGraphic(ctx, x, y, Math.max(0.45, sc * 0.85), r.color, 0, 0, false);
          }
          ctx.restore();
        });

      // Player Superbike
      if (st.invuln <= 0 || Math.floor(st.invuln / 4) % 2 === 0) {
        drawMotoGraphic(
          ctx,
          W / 2,
          H - 18,
          1.35,
          '#dc2626',
          st.lean,
          st.punchT > 0 ? st.punchDir : 0,
          st.nitroOn
        );
      }

      // Dashboard HUD
      ctx.fillStyle = 'rgba(15,23,42,0.82)';
      ctx.fillRect(10, 10, 178, 48);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(`${Math.floor(st.speed)} MPH`, 18, 28);
      ctx.fillStyle = '#334155';
      ctx.fillRect(88, 19, 86, 8);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(88, 19, (86 * st.nitro) / 100, 8);
      ctx.fillStyle = '#334155';
      ctx.fillRect(18, 38, 156, 8);
      ctx.fillStyle = st.hp > 40 ? '#22c55e' : '#ef4444';
      ctx.fillRect(18, 38, Math.max(0, (156 * st.hp) / 100), 8);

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
          <button className="touch-btn wide" onPointerDown={swingAttack}>PUNCH</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchNitro', true)} onPointerUp={() => setTouch('touchNitro', false)} onPointerLeave={() => setTouch('touchNitro', false)}>NITRO</button>
          <button className="touch-btn" onPointerDown={() => setTouch('touchRight', true)} onPointerUp={() => setTouch('touchRight', false)} onPointerLeave={() => setTouch('touchRight', false)}>RIGHT</button>
        </div>
      </div>
    </div>
  );
}
