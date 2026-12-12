import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 400;
const H = 460;
const COLS = 10;
const R = 18;
const COLORS = ['#ef4444', '#38bdf8', '#22c55e', '#facc15', '#a855f7'];

function makeRows() {
  return Array.from({ length: 4 }, () =>
    Array.from({ length: COLS }, () => COLORS[Math.floor(Math.random() * COLORS.length)])
  );
}

export function BubbleShooterGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    grid: makeRows(),
    aimAngle: -Math.PI / 2,
    curColor: COLORS[0],
    nextColor: COLORS[1],
    shot: null,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ level: 1 });
  }, [setHudInfo]);

  const fire = () => {
    const st = stateRef.current;
    if (paused || st.ended || st.shot) return;
    st.shot = {
      x: W / 2,
      y: H - 34,
      vx: Math.cos(st.aimAngle) * 8.4,
      vy: Math.sin(st.aimAngle) * 8.4,
      color: st.curColor,
    };
    st.curColor = st.nextColor;
    st.nextColor = COLORS[Math.floor(Math.random() * COLORS.length)];
    sound.play('shoot');
  };

  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      if (e.key === 'ArrowLeft' || e.key === 'a') stateRef.current.aimAngle = Math.max(-Math.PI + 0.25, stateRef.current.aimAngle - 0.08);
      else if (e.key === 'ArrowRight' || e.key === 'd') stateRef.current.aimAngle = Math.min(-0.25, stateRef.current.aimAngle + 0.08);
      else if (e.code === 'Space') { e.preventDefault(); fire(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const cellPos = (r, c) => ({
      x: 22 + c * 36 + (r % 2 === 1 ? 16 : 0),
      y: 26 + r * 32,
    });

    const popCluster = (st, r0, c0, color) => {
      const seen = new Set();
      const stack = [[r0, c0]];
      const cluster = [];
      while (stack.length) {
        const [r, c] = stack.pop();
        const k = `${r},${c}`;
        if (seen.has(k)) continue;
        if (!st.grid[r] || st.grid[r][c] !== color) continue;
        seen.add(k);
        cluster.push([r, c]);
        [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, r % 2 ? 1 : -1], [1, r % 2 ? 1 : -1]].forEach(([dr, dc]) => {
          stack.push([r + dr, c + dc]);
        });
      }
      if (cluster.length >= 3) {
        cluster.forEach(([r, c]) => {
          const p = cellPos(r, c);
          st.fx.burst(p.x, p.y, color, 8);
          st.grid[r][c] = null;
        });

        // Drop any floating bubbles not connected to ceiling row 0
        const connected = new Set();
        const q = [];
        for (let c = 0; c < COLS; c++) {
          if (st.grid[0]?.[c]) {
            connected.add(`0,${c}`);
            q.push([0, c]);
          }
        }
        while (q.length) {
          const [cr, cc] = q.shift();
          [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, cr % 2 ? 1 : -1], [1, cr % 2 ? 1 : -1]].forEach(([dr, dc]) => {
            const nr = cr + dr;
            const nc = cc + dc;
            const key = `${nr},${nc}`;
            if (st.grid[nr]?.[nc] && !connected.has(key)) {
              connected.add(key);
              q.push([nr, nc]);
            }
          });
        }
        let dropped = 0;
        for (let r = 0; r < st.grid.length; r++) {
          for (let c = 0; c < COLS; c++) {
            if (st.grid[r][c] && !connected.has(`${r},${c}`)) {
              const p = cellPos(r, c);
              st.fx.burst(p.x, p.y, st.grid[r][c], 10);
              st.grid[r][c] = null;
              dropped++;
            }
          }
        }

        const totalPts = cluster.length * 30 + dropped * 40;
        st.score += totalPts;
        if (dropped > 0) st.fx.popup(W / 2, H / 2, `DROP +${dropped * 40}!`, '#facc15');
        setScore(st.score);
        setHudInfo({ level: Math.floor(st.score / 300) + 1 });
        sound.play(dropped > 0 ? 'levelUp' : 'score');
      }
    };

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused && st.shot) {
        const s = st.shot;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.x < R) { s.x = R; s.vx = Math.abs(s.vx); sound.play('click'); }
        if (s.x > W - R) { s.x = W - R; s.vx = -Math.abs(s.vx); sound.play('click'); }

        let snapped = s.y <= 26;
        if (!snapped) {
          outer: for (let r = 0; r < st.grid.length; r++) {
            for (let c = 0; c < COLS; c++) {
              if (!st.grid[r][c]) continue;
              const p = cellPos(r, c);
              if (Math.hypot(s.x - p.x, s.y - p.y) < R * 1.85) {
                snapped = true;
                break outer;
              }
            }
          }
        }

        if (snapped) {
          let r = Math.max(0, Math.round((s.y - 26) / 32));
          while (st.grid.length <= r + 1) st.grid.push(Array(COLS).fill(null));
          let c = Math.max(0, Math.min(COLS - 1, Math.round((s.x - 22 - (r % 2 ? 16 : 0)) / 36)));
          if (st.grid[r][c]) {
            // Find nearest empty neighbor
            const nbs = [[1, 0], [0, -1], [0, 1], [1, r % 2 ? 1 : -1], [-1, 0]];
            for (const [dr, dc] of nbs) {
              const nr = Math.max(0, r + dr);
              const nc = Math.max(0, Math.min(COLS - 1, c + dc));
              if (!st.grid[nr]?.[nc]) { r = nr; c = nc; break; }
            }
          }
          st.grid[r][c] = s.color;
          st.shot = null;
          popCluster(st, r, c, s.color);
          if (st.grid.length >= 12) {
            st.ended = true;
            sound.play('hit');
            onGameOver(st.score, 'Bubbles reached the bottom line!');
          } else if (st.grid.every((row) => row.every((v) => !v))) {
            st.grid = makeRows();
            st.score += 200;
            setScore(st.score);
            sound.play('levelUp');
          }
        }
      }

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);

      for (let r = 0; r < st.grid.length; r++) {
        for (let c = 0; c < COLS; c++) {
          const col = st.grid[r][c];
          if (!col) continue;
          const p = cellPos(r, c);
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(p.x, p.y, R - 1, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.beginPath(); ctx.arc(p.x - 5, p.y - 5, 5, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Dotted aim line
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(W / 2, H - 34);
      ctx.lineTo(W / 2 + Math.cos(st.aimAngle) * 140, H - 34 + Math.sin(st.aimAngle) * 140);
      ctx.stroke();
      ctx.setLineDash([]);

      // Cannon + Next bubble
      ctx.fillStyle = st.curColor;
      ctx.beginPath(); ctx.arc(W / 2, H - 34, R - 1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = st.nextColor;
      ctx.beginPath(); ctx.arc(44, H - 28, 12, 0, Math.PI * 2); ctx.fill();

      if (st.shot) {
        ctx.fillStyle = st.shot.color;
        ctx.beginPath(); ctx.arc(st.shot.x, st.shot.y, R - 1, 0, Math.PI * 2); ctx.fill();
      }

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  useEffect(() => {
    const onMove = (e) => {
      if (paused || !canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * W;
      const y = ((e.clientY - rect.top) / rect.height) * H;
      stateRef.current.aimAngle = Math.max(-Math.PI + 0.2, Math.min(-0.2, Math.atan2(y - (H - 34), x - W / 2)));
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [paused]);

  return (
    <div className="game-stage-wrap">
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="game-canvas"
        onPointerDown={fire}
      />
    </div>
  );
}
