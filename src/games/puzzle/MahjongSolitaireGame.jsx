import React, { useMemo, useState } from 'react';
import { PixelIcon } from '../../components/PixelArt';
import { sound } from '../../utils/sound';

const SYMBOLS = ['snake', 'pacman', 'invaders', 'tetris', 'flappy', 'ghost', 'cookie', 'racer', 'golf', 'chess', 'bomber', 'treasure'];

function createMahjongTiles() {
  // 36 tiles = 18 pairs, 2 layers (24 base + 12 top)
  const pairs = [];
  for (let i = 0; i < 18; i++) {
    const sym = SYMBOLS[i % SYMBOLS.length];
    pairs.push(sym, sym);
  }
  pairs.sort(() => Math.random() - 0.5);

  const tiles = [];
  let idx = 0;
  // Layer 0: 4 rows x 6 cols
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 6; c++) {
      tiles.push({ id: idx, row: r, col: c, layer: 0, sym: pairs[idx], removed: false });
      idx++;
    }
  }
  // Layer 1: 3 rows x 4 cols centered
  for (let r = 0; r < 3; r++) {
    for (let c = 1; c <= 4; c++) {
      tiles.push({ id: idx, row: r + 0.5, col: c, layer: 1, sym: pairs[idx], removed: false });
      idx++;
    }
  }
  return tiles;
}

export function MahjongSolitaireGame({ score, setScore, paused, onGameOver }) {
  const [tiles, setTiles] = useState(() => createMahjongTiles());
  const [selected, setSelected] = useState(null);

  const isFree = useMemo(() => {
    const active = tiles.filter((t) => !t.removed);
    const map = new Map();
    active.forEach((t) => map.set(t.id, t));
    return (tile) => {
      if (tile.removed) return false;
      const blockedAbove = active.some(
        (o) =>
          o.layer > tile.layer &&
          Math.abs(o.row - tile.row) < 0.9 &&
          Math.abs(o.col - tile.col) < 0.9
      );
      if (blockedAbove) return false;
      const leftBlocked = active.some(
        (o) => o.layer === tile.layer && Math.abs(o.row - tile.row) < 0.5 && o.col === tile.col - 1
      );
      const rightBlocked = active.some(
        (o) => o.layer === tile.layer && Math.abs(o.row - tile.row) < 0.5 && o.col === tile.col + 1
      );
      return !leftBlocked || !rightBlocked;
    };
  }, [tiles]);

  const handleSelect = (tile) => {
    if (paused || !isFree(tile)) return;
    if (selected === null) {
      setSelected(tile.id);
      sound.play('click');
      return;
    }
    if (selected === tile.id) {
      setSelected(null);
      return;
    }
    const first = tiles.find((t) => t.id === selected);
    if (first && first.sym === tile.sym) {
      const next = tiles.map((t) =>
        t.id === first.id || t.id === tile.id ? { ...t, removed: true } : t
      );
      setTiles(next);
      setSelected(null);
      const nextScore = score + 40;
      setScore(nextScore);
      sound.play('score');
      if (next.every((t) => t.removed)) {
        onGameOver(nextScore + 200, 'Every Mahjong tile cleared!', 'MAHJONG CLEAR!');
      }
    } else {
      setSelected(tile.id);
      sound.play('move');
    }
  };

  const shuffleRemaining = () => {
    const remSyms = tiles.filter((t) => !t.removed).map((t) => t.sym).sort(() => Math.random() - 0.5);
    let k = 0;
    setTiles((prev) => prev.map((t) => (t.removed ? t : { ...t, sym: remSyms[k++] })));
    setSelected(null);
    sound.play('click');
  };

  return (
    <div className="board-panel">
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', fontFamily: 'var(--mono-font)', fontSize: 12 }}>
        <span>Remaining: <strong>{tiles.filter((t) => !t.removed).length}</strong></span>
        <button className="pixel-btn sm-btn" onClick={shuffleRemaining}>Shuffle</button>
      </div>
      <div style={{ position: 'relative', width: 348, height: 248, background: '#064e3b', border: '3px solid #24221d' }}>
        {tiles.map((t) => {
          if (t.removed) return null;
          const free = isFree(t);
          const sel = selected === t.id;
          return (
            <button
              key={t.id}
              onClick={() => handleSelect(t)}
              style={{
                position: 'absolute',
                left: 16 + t.col * 52 - t.layer * 4,
                top: 16 + t.row * 54 - t.layer * 4,
                width: 48,
                height: 50,
                border: sel ? '3px solid #facc15' : '2px solid #24221d',
                background: free ? '#fffbeb' : '#cbd5e1',
                boxShadow: '3px 3px 0 #022c22',
                display: 'grid',
                placeItems: 'center',
                opacity: free ? 1 : 0.72,
                cursor: free ? 'pointer' : 'not-allowed',
                zIndex: t.layer + 1,
                padding: 0,
              }}
            >
              <PixelIcon art={t.sym} size={28} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
