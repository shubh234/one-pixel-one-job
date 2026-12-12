import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { ParticleFX } from '../../utils/canvasFX';

const W = 480;
const H = 360;

export function BeatBoxerGame({ setScore, paused, onGameOver, setHudInfo }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({
    enemyHp: 100,
    playerHp: 100,
    round: 1,
    enemyTell: 0, // >0 = winding up punch
    enemySide: 'left',
    playerDodge: 0, // -1 left, 1 right, 0 center
    playerPunch: 0, // >0 = jabbing
    dodgeTimer: 0,
    combo: 0,
    score: 0,
    ended: false,
    fx: new ParticleFX(),
  });

  useEffect(() => {
    setHudInfo({ lives: 3, level: 1 });
  }, [setHudInfo]);

  const dodge = (dir) => {
    const st = stateRef.current;
    if (paused || st.ended) return;
    st.playerDodge = dir;
    st.dodgeTimer = 18;
    sound.play('click');
  };

  const punch = () => {
    const st = stateRef.current;
    if (paused || st.ended || st.playerPunch > 0) return;
    st.playerPunch = 14;
    sound.play('shoot');
    if (st.enemyTell <= 0) {
      const dmg = 10 + Math.min(10, st.combo * 2);
      st.enemyHp = Math.max(0, st.enemyHp - dmg);
      st.combo += 1;
      st.score += 30 + st.combo * 5;
      setScore(st.score);
      st.fx.burst(W / 2, 130, '#facc15', 14);
      sound.play('score');

      if (st.enemyHp <= 0) {
        st.round += 1;
        st.enemyHp = 100;
        st.playerHp = Math.min(100, st.playerHp + 25);
        st.score += 250;
        setScore(st.score);
        setHudInfo({ lives: Math.ceil(st.playerHp / 34), level: st.round });
        sound.play('levelUp');
      }
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); dodge(-1); }
      else if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); dodge(1); }
      else if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') { e.preventDefault(); punch(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let attackCooldown = 70;

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;

      if (!paused) {
        if (st.playerPunch > 0) st.playerPunch = Math.max(0, st.playerPunch - dt);
        if (st.dodgeTimer > 0) {
          st.dodgeTimer = Math.max(0, st.dodgeTimer - dt);
          if (st.dodgeTimer <= 0) st.playerDodge = 0;
        }

        if (st.enemyTell > 0) {
          st.enemyTell -= dt;
          if (st.enemyTell <= 0) {
            const dodged = (st.enemySide === 'left' && st.playerDodge === 1) || (st.enemySide === 'right' && st.playerDodge === -1);
            if (dodged) {
              st.combo += 1;
              st.score += 40;
              setScore(st.score);
              sound.play('collect');
            } else {
              st.playerHp = Math.max(0, st.playerHp - 25);
              st.combo = 0;
              setHudInfo({ lives: Math.max(0, Math.ceil(st.playerHp / 34)), level: st.round });
              st.fx.burst(W / 2, 240, '#ef4444', 18);
              sound.play('hit');
              if (st.playerHp <= 0) {
                st.ended = true;
                onGameOver(st.score, 'Knocked out in the ring! Dodge away from the flashing glove.');
                return;
              }
            }
            attackCooldown = Math.max(32, 72 - st.round * 8);
          }
        } else {
          attackCooldown -= dt;
          if (attackCooldown <= 0) {
            st.enemyTell = Math.max(22, 38 - st.round * 3);
            st.enemySide = Math.random() < 0.5 ? 'left' : 'right';
          }
        }
      }

      // Boxing ring backdrop & ropes
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(0, 210, W, H - 210);
      [140, 170, 200].forEach((ry, i) => {
        ctx.fillStyle = i === 1 ? '#ffffff' : '#ef4444';
        ctx.fillRect(0, ry, W, 4);
      });

      // Opponent Boxer
      const shake = st.playerPunch > 8 ? (Math.random() - 0.5) * 10 : 0;
      const ex = W / 2 + shake;
      const ey = 148;
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(ex - 28, ey - 24, 56, 62);
      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(ex - 18, ey - 58, 36, 32);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(ex - 10, ey - 46, 6, 5);
      ctx.fillRect(ex + 4, ey - 46, 6, 5);

      // Enemy Gloves (flash yellow on telegraph!)
      const leftFlash = st.enemyTell > 0 && st.enemySide === 'left';
      const rightFlash = st.enemyTell > 0 && st.enemySide === 'right';
      ctx.fillStyle = leftFlash ? '#facc15' : '#dc2626';
      ctx.beginPath(); ctx.arc(ex - 42, ey - (leftFlash ? 16 : 0), 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = rightFlash ? '#facc15' : '#dc2626';
      ctx.beginPath(); ctx.arc(ex + 42, ey - (rightFlash ? 16 : 0), 18, 0, Math.PI * 2); ctx.fill();

      // Player Boxer (Punch-Out foreground silhouette + gloves)
      const px = W / 2 + st.playerDodge * 58;
      const py = 282 - (st.playerPunch > 0 ? 46 : 0);
      // Shoulders & torso
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(px - 34, 294, 68, 52);
      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(px - 22, 266, 44, 34);
      // Head & hair/headband
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(px - 22, 256, 44, 14);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(px - 22, 266, 44, 5);
      // Animated boxing gloves
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(px - 44, py, 22, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(px + 44, py, 22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px - 44, py, 22, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(px + 44, py, 22, 0, Math.PI * 2); ctx.stroke();

      // HP Bars
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(20, 14, 180, 14);
      ctx.fillRect(W - 200, 14, 180, 14);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(20, 14, (st.playerHp / 100) * 180, 14);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(W - 200, 14, (st.enemyHp / 100) * 180, 14);

      st.fx.updateAndDraw(ctx, dt);
    });
  }, [paused, onGameOver, setScore, setHudInfo]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" onPointerDown={punch} />
      <div className="touch-pad">
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => dodge(-1)}>DODGE L</button>
          <button className="touch-btn wide" onPointerDown={punch}>JAB (SPACE)</button>
          <button className="touch-btn" onPointerDown={() => dodge(1)}>DODGE R</button>
        </div>
      </div>
    </div>
  );
}
