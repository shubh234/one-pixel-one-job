import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 400;
const H = 440;
const LANE_COLORS = ['#ef4444', '#facc15', '#38bdf8', '#22c55e'];
const LANE_KEYS = ['D', 'F', 'J', 'K'];
const HIT_Y = H - 64;

export function RhythmTapGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    notes: [],
    spawnT: 20,
    combo: 0,
    lives: 5,
    flash: [0, 0, 0, 0],
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 5, level: 1 });
  }, [setHudInfo]);

  const hitLane = (lane) => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    st.flash[lane] = 10;
    const idx = st.notes.findIndex((n) => n.lane === lane && Math.abs(n.y - HIT_Y) < 34);
    if (idx !== -1) {
      const note = st.notes[idx];
      const perfect = Math.abs(note.y - HIT_Y) < 14;
      st.notes.splice(idx, 1);
      st.combo += 1;
      st.score += (perfect ? 50 : 25) + Math.min(50, st.combo * 3);
      setScore(st.score);
      setHudInfo({ lives: st.lives, level: Math.floor(st.score / 300) + 1 });
      st.fx.burst(lane * 100 + 50, HIT_Y, LANE_COLORS[lane], 12);
      sound.play(perfect ? 'score' : 'collect');
    } else {
      st.combo = 0;
      sound.play('click');
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      const k = e.key.toUpperCase();
      const idx = LANE_KEYS.indexOf(k);
      if (idx !== -1) {
        e.preventDefault();
        hitLane(idx);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        st.flash = st.flash.map((f) => Math.max(0, f - dt));
        st.spawnT -= dt;
        if (st.spawnT <= 0) {
          st.spawnT = Math.max(18, 36 - st.score / 80);
          st.notes.push({ lane: Math.floor(Math.random() * 4), y: -16 });
        }

        const speed = Math.min(6.4, 3.2 + st.score / 350);
        st.notes = st.notes.filter((n) => {
          n.y += speed * dt;
          if (n.y > H + 12) {
            st.lives -= 1;
            st.combo = 0;
            setHudInfo({ lives: st.lives, level: Math.floor(st.score / 300) + 1 });
            sound.play('hit');
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, 'Missed too many beats!');
            }
            return false;
          }
          return true;
        });
      }

      ctx.fillStyle = '#090d1a';
      ctx.fillRect(0, 0, W, H);

      // 4 Neon Highway Lanes
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = st.flash[i] > 0 ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.03)';
        ctx.fillRect(i * 100 + 2, 0, 96, H);
        ctx.strokeStyle = LANE_COLORS[i];
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(i * 100 + 50, HIT_Y, 22, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 14px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(LANE_KEYS[i], i * 100 + 50, HIT_Y + 5);
      }
      ctx.textAlign = 'left';

      // Falling Notes
      st.notes.forEach((n) => {
        const cx = n.lane * 100 + 50;
        ctx.fillStyle = LANE_COLORS[n.lane];
        ctx.beginPath(); ctx.arc(cx, n.y, 18, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(cx, n.y, 7, 0, Math.PI * 2); ctx.fill();
      });

      if (st.combo >= 3) {
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 16px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${st.combo}x COMBO!`, W / 2, 34);
        ctx.textAlign = 'left';
      }

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" />
      <div className="touch-pad">
        <div className="touch-row">
          {LANE_KEYS.map((k, idx) => (
            <button key={k} className="touch-btn" onPointerDown={() => hitLane(idx)}>{k}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
