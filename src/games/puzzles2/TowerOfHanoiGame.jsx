import React, { useState } from 'react';
import { sound } from '../../utils/sound';

const DISK_COLORS = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8'];

export function TowerOfHanoiGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [pegs, setPegs] = useState([[4, 3, 2, 1], [], []]);
  const [selPeg, setSelPeg] = useState(null);
  const [moves, setMoves] = useState(0);

  const clickPeg = (idx) => {
    if (paused) return;
    if (selPeg === null) {
      if (pegs[idx].length === 0) return;
      setSelPeg(idx);
      sound.play('click');
      return;
    }
    if (selPeg === idx) {
      setSelPeg(null);
      return;
    }

    const src = pegs[selPeg];
    const dst = pegs[idx];
    const disk = src[src.length - 1];
    if (dst.length === 0 || dst[dst.length - 1] > disk) {
      const next = pegs.map((p) => [...p]);
      next[selPeg].pop();
      next[idx].push(disk);
      const nm = moves + 1;
      setPegs(next);
      setMoves(nm);
      setSelPeg(null);
      setScore(score + 20);
      setHudInfo?.({ level: `MOVES ${nm}` });
      sound.play('move');
      if (next[2].length === 4) {
        sound.play('levelUp');
        onGameOver(Math.max(100, 600 - nm * 15), `Solved Tower of Hanoi in ${nm} moves!`, 'PUZZLE SOLVED!');
      }
    } else {
      sound.play('hit');
      setSelPeg(null);
    }
  };

  return (
    <div className="board-panel" style={{ background: '#1e1b4b', color: '#fff', minWidth: 340 }}>
      <div style={{ fontFamily: 'var(--pixel-font)', fontSize: 12, color: '#facc15' }}>
        MOVES: {moves} · MOVE STACK TO RIGHT PEG
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, width: '100%', paddingTop: 18 }}>
        {pegs.map((peg, pi) => (
          <button
            key={pi}
            onClick={() => clickPeg(pi)}
            style={{
              height: 170,
              background: selPeg === pi ? 'rgba(250, 204, 21, 0.14)' : 'rgba(255,255,255,0.04)',
              border: selPeg === pi ? '2px solid #facc15' : '2px solid #475569',
              borderRadius: 8,
              display: 'flex',
              flexDirection: 'column-reverse',
              alignItems: 'center',
              padding: 8,
              gap: 4,
              position: 'relative',
              cursor: 'pointer',
            }}
          >
            <div style={{ width: '90%', height: 8, background: '#94a3b8', borderRadius: 4 }} />
            {peg.map((d) => (
              <div
                key={d}
                style={{
                  width: `${d * 22}%`,
                  height: 22,
                  background: DISK_COLORS[d - 1],
                  border: '2px solid #0f172a',
                  borderRadius: 6,
                }}
              />
            ))}
          </button>
        ))}
      </div>
    </div>
  );
}
