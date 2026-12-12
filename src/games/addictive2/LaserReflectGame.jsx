import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const LEVELS = [
  {
    emitter: { r: 1, c: 0, dir: 1 },
    target: { r: 4, c: 5 },
    mirrors: [
      { r: 1, c: 4, type: 1 },
      { r: 4, c: 4, type: 2 },
    ],
    walls: [{ r: 2, c: 2 }, { r: 3, c: 2 }],
  },
  {
    emitter: { r: 0, c: 1, dir: 2 },
    target: { r: 2, c: 5 },
    mirrors: [
      { r: 4, c: 1, type: 1 },
      { r: 4, c: 4, type: 2 },
      { r: 2, c: 4, type: 1 },
    ],
    walls: [{ r: 1, c: 3 }, { r: 2, c: 2 }],
  },
  {
    emitter: { r: 5, c: 0, dir: 1 },
    target: { r: 0, c: 5 },
    mirrors: [
      { r: 5, c: 3, type: 1 },
      { r: 2, c: 3, type: 2 },
      { r: 2, c: 5, type: 1 },
    ],
    walls: [{ r: 3, c: 1 }, { r: 1, c: 4 }],
  },
];

const SIZE = 6;
const CELL = 58;
const W = SIZE * CELL;
const H = SIZE * CELL;
// dir: 0=up, 1=right, 2=down, 3=left
const DR = [-1, 0, 1, 0];
const DC = [0, 1, 0, -1];

export function LaserReflectGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    lvlIdx: 0,
    mirrors: LEVELS[0].mirrors.map((m) => ({ ...m })),
    score: 0,
    solvedCooldown: 0,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  const traceBeam = (st) => {
    const lvl = LEVELS[st.lvlIdx];
    const pts = [];
    let r = lvl.emitter.r;
    let c = lvl.emitter.c;
    let dir = lvl.emitter.dir;
    pts.push({ x: c * CELL + CELL / 2, y: r * CELL + CELL / 2 });

    let hitTarget = false;
    for (let step = 0; step < 30; step++) {
      r += DR[dir];
      c += DC[dir];
      if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) {
        pts.push({ x: (c - DC[dir] * 0.5) * CELL + CELL / 2, y: (r - DR[dir] * 0.5) * CELL + CELL / 2 });
        break;
      }
      pts.push({ x: c * CELL + CELL / 2, y: r * CELL + CELL / 2 });
      if (lvl.walls.some((w) => w.r === r && w.c === c)) break;
      if (r === lvl.target.r && c === lvl.target.c) {
        hitTarget = true;
        break;
      }
      const m = st.mirrors.find((mr) => mr.r === r && mr.c === c);
      if (m) {
        // type 1 = '/', type 2 = '\'
        if (m.type === 1) dir = [1, 0, 3, 2][dir];
        else dir = [3, 2, 1, 0][dir];
      }
    }
    return { pts, hitTarget };
  };

  const clickBoard = (e) => {
    const st = stateRef.current;
    if (paused || st.solvedCooldown > 0) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const c = Math.floor((((e.clientX - rect.left) / rect.width) * W) / CELL);
    const r = Math.floor((((e.clientY - rect.top) / rect.height) * H) / CELL);
    const m = st.mirrors.find((mr) => mr.r === r && mr.c === c);
    if (m) {
      m.type = m.type === 1 ? 2 : 1;
      sound.play('click');
      const { hitTarget } = traceBeam(st);
      if (hitTarget) {
        st.solvedCooldown = 36;
        st.score += 150;
        setScore(st.score);
        const lvl = LEVELS[st.lvlIdx];
        st.fx.burst(lvl.target.c * CELL + CELL / 2, lvl.target.r * CELL + CELL / 2, '#facc15', 22);
        sound.play('levelUp');
      }
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (!paused && st.solvedCooldown > 0) {
        st.solvedCooldown -= dt;
        if (st.solvedCooldown <= 0) {
          if (st.lvlIdx + 1 >= LEVELS.length) {
            onGameOver(st.score + 200, 'Solved all laser mirror chambers!', 'MASTER OF OPTICS!');
            return;
          }
          st.lvlIdx += 1;
          st.mirrors = LEVELS[st.lvlIdx].mirrors.map((m) => ({ ...m }));
          setHudInfo({ level: st.lvlIdx + 1 });
        }
      }

      ctx.fillStyle = '#090d1a';
      ctx.fillRect(0, 0, W, H);
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          ctx.strokeStyle = '#1e293b';
          ctx.strokeRect(c * CELL, r * CELL, CELL, CELL);
        }
      }

      const lvl = LEVELS[st.lvlIdx];
      // Walls
      lvl.walls.forEach((w) => {
        ctx.fillStyle = '#475569';
        ctx.fillRect(w.c * CELL + 4, w.r * CELL + 4, CELL - 8, CELL - 8);
      });

      // Emitter & Target Crystal
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(lvl.emitter.c * CELL + CELL / 2, lvl.emitter.r * CELL + CELL / 2, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      const tx = lvl.target.c * CELL + CELL / 2;
      const ty = lvl.target.r * CELL + CELL / 2;
      ctx.beginPath();
      ctx.moveTo(tx, ty - 16); ctx.lineTo(tx + 14, ty); ctx.lineTo(tx, ty + 16); ctx.lineTo(tx - 14, ty);
      ctx.closePath();
      ctx.fill();

      // Laser Beam
      const { pts } = traceBeam(st);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();

      // Mirrors
      st.mirrors.forEach((m) => {
        const mx = m.c * CELL + CELL / 2;
        const my = m.r * CELL + CELL / 2;
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 5;
        ctx.beginPath();
        if (m.type === 1) { ctx.moveTo(mx - 18, my + 18); ctx.lineTo(mx + 18, my - 18); }
        else { ctx.moveTo(mx - 18, my - 18); ctx.lineTo(mx + 18, my + 18); }
        ctx.stroke();
      });

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={clickBoard} />
    </div>
  );
}
