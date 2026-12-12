import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 520;
const H = 360;

const HOLES = [
  { ball: { x: 80, y: 180 }, cup: { x: 430, y: 180 }, walls: [{ x: 240, y: 100, w: 22, h: 120 }] },
  { ball: { x: 80, y: 290 }, cup: { x: 430, y: 80 }, walls: [{ x: 200, y: 160, w: 140, h: 22 }, { x: 320, y: 60, w: 22, h: 120 }] },
  { ball: { x: 80, y: 180 }, cup: { x: 440, y: 180 }, walls: [{ x: 210, y: 40, w: 22, h: 140 }, { x: 320, y: 180, w: 22, h: 140 }] },
];

export function MiniGolfGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    holeIdx: 0,
    ball: { ...HOLES[0].ball, vx: 0, vy: 0 },
    drag: null,
    strokes: 0,
    holeStrokes: 0,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: '1/3', levelLabel: 'HOLE', lives: 0, livesLabel: 'STROKES' });
  }, [setHudInfo]);

  const toCanvas = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H,
    };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const finishHole = (st) => {
      if (st.holeIdx + 1 >= HOLES.length) {
        st.ended = true;
        onGameOver(st.score, `Completed all 3 holes in ${st.strokes} strokes (par 9).`, 'COURSE COMPLETE!');
        return;
      }
      st.holeIdx += 1;
      st.holeStrokes = 0;
      st.ball = { ...HOLES[st.holeIdx].ball, vx: 0, vy: 0 };
      setHudInfo({ level: `${st.holeIdx + 1}/3`, levelLabel: 'HOLE', lives: 0, livesLabel: 'STROKES' });
    };

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      const hole = HOLES[st.holeIdx];
      const b = st.ball;

      if (!paused && (Math.abs(b.vx) > 0.05 || Math.abs(b.vy) > 0.05)) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= Math.pow(0.97, dt);
        b.vy *= Math.pow(0.97, dt);
        if (Math.hypot(b.vx, b.vy) < 0.08) { b.vx = 0; b.vy = 0; }

        if (b.x < 24) { b.x = 24; b.vx = Math.abs(b.vx); sound.play('click'); }
        if (b.x > W - 24) { b.x = W - 24; b.vx = -Math.abs(b.vx); sound.play('click'); }
        if (b.y < 24) { b.y = 24; b.vy = Math.abs(b.vy); sound.play('click'); }
        if (b.y > H - 24) { b.y = H - 24; b.vy = -Math.abs(b.vy); sound.play('click'); }

        hole.walls.forEach((w) => {
          if (b.x + 8 > w.x && b.x - 8 < w.x + w.w && b.y + 8 > w.y && b.y - 8 < w.y + w.h) {
            const pl = b.x + 8 - w.x;
            const pr = w.x + w.w - (b.x - 8);
            const pt = b.y + 8 - w.y;
            const pb = w.y + w.h - (b.y - 8);
            // Push out of the wall face that was hit, then reflect once (no sticking inside obstacles)
            if (Math.min(pl, pr) < Math.min(pt, pb)) {
              if (pl < pr) { b.x = w.x - 8; b.vx = -Math.abs(b.vx) * 0.9; }
              else { b.x = w.x + w.w + 8; b.vx = Math.abs(b.vx) * 0.9; }
            } else if (pt < pb) { b.y = w.y - 8; b.vy = -Math.abs(b.vy) * 0.9; }
            else { b.y = w.y + w.h + 8; b.vy = Math.abs(b.vy) * 0.9; }
            sound.play('click');
          }
        });

        const cupD = Math.hypot(b.x - hole.cup.x, b.y - hole.cup.y);
        const spd = Math.hypot(b.vx, b.vy);
        if (cupD < 13 && spd > 7.5) {
          // Too hot: the ball lips out and is deflected instead of dropping
          b.vx += (b.x - hole.cup.x) * 0.08;
          b.vy += (b.y - hole.cup.y) * 0.08;
        } else if (cupD < 13 || (cupD < 16 && spd < 3)) {
          const holePts = Math.max(50, 300 - (st.holeStrokes - 1) * 60);
          st.score += holePts;
          setScore(st.score);
          st.fx.burst(hole.cup.x, hole.cup.y, '#facc15', 22);
          st.fx.popup(hole.cup.x, hole.cup.y - 20, st.holeStrokes === 1 ? 'HOLE IN ONE!' : `+${holePts}`, '#facc15');
          sound.play('levelUp');
          finishHole(st);
          return;
        }
      }

      // Stroke limit: pick up after 8 shots on a hole
      if (!paused && st.holeStrokes >= 8 && b.vx === 0 && b.vy === 0 && !st.ended) {
        st.fx.popup(b.x, b.y - 16, 'PICKED UP', '#ef4444');
        finishHole(st);
        return;
      }

      // Lush mowed green course
      ctx.fillStyle = '#14532d';
      ctx.fillRect(0, 0, W, H);
      for (let x = 16; x < W - 16; x += 32) {
        ctx.fillStyle = Math.floor(x / 32) % 2 === 0 ? '#16a34a' : '#15803d';
        ctx.fillRect(x, 16, Math.min(32, W - 16 - x), H - 32);
      }
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 10;
      ctx.strokeRect(16, 16, W - 32, H - 32);

      // Obstacles
      hole.walls.forEach((w) => {
        ctx.fillStyle = '#b45309';
        ctx.fillRect(w.x, w.y, w.w, w.h);
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 2;
        ctx.strokeRect(w.x, w.y, w.w, w.h);
      });

      // Cup & Flag
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(hole.cup.x, hole.cup.y, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(hole.cup.x - 1, hole.cup.y - 38, 2, 38);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(hole.cup.x + 1, hole.cup.y - 38);
      ctx.lineTo(hole.cup.x + 18, hole.cup.y - 31);
      ctx.lineTo(hole.cup.x + 1, hole.cup.y - 24);
      ctx.closePath(); ctx.fill();

      // Drag aim arrow
      if (st.drag) {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x + (b.x - st.drag.x), b.y + (b.y - st.drag.y));
        ctx.stroke();
      }

      // Golf Ball
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, Math.PI * 2); ctx.fill();

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  useEffect(() => {
    const onMove = (e) => {
      if (stateRef.current.drag && canvasRef.current) stateRef.current.drag = toCanvas(e);
    };
    const onUp = () => {
      const st = stateRef.current;
      if (!st.drag) return;
      const dx = st.ball.x - st.drag.x;
      const dy = st.ball.y - st.drag.y;
      const len = Math.hypot(dx, dy);
      if (len > 6) {
        const pow = Math.min(10, len * 0.085);
        st.ball.vx = (dx / len) * pow;
        st.ball.vy = (dy / len) * pow;
        st.strokes += 1;
        st.holeStrokes += 1;
        setHudInfo({ level: `${st.holeIdx + 1}/3`, levelLabel: 'HOLE', lives: st.holeStrokes, livesLabel: 'STROKES' });
        sound.play('shoot');
      }
      st.drag = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="game-canvas"
        onPointerDown={(e) => {
          const st = stateRef.current;
          if (paused || Math.hypot(st.ball.vx, st.ball.vy) > 0.1) return;
          st.drag = toCanvas(e);
        }}
      />
    </div>
  );
}
