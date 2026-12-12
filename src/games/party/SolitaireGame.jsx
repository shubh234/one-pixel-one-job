import React, { useState } from 'react';
import { sound } from '../../utils/sound';

const SUITS = [
  { id: 'S', sym: '♠', red: false },
  { id: 'H', sym: '♥', red: true },
  { id: 'D', sym: '♦', red: true },
  { id: 'C', sym: '♣', red: false },
];
const SUIT_SYM = { S: '♠', H: '♥', D: '♦', C: '♣' };
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

function dealSolitaire() {
  const deck = [];
  SUITS.forEach((s) => {
    RANKS.forEach((r, idx) =>
      deck.push({
        id: `${r}${s.id}`,
        suit: s.id,
        sym: s.sym,
        rank: r,
        red: s.red,
        val: idx + 1,
        up: false,
      })
    );
  });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  const cols = Array.from({ length: 7 }, (_, c) => {
    const pile = deck.splice(0, c + 1);
    pile[pile.length - 1].up = true;
    return pile;
  });

  return {
    cols,
    stock: deck.map((c) => ({ ...c, up: true })),
    waste: [],
    foundations: { S: 0, H: 0, D: 0, C: 0 },
  };
}

function PlayingCard({ card, selected, onClick, onDoubleClick, style = {} }) {
  if (!card.up) {
    return (
      <div
        onClick={onClick}
        style={{
          width: '100%',
          height: 76,
          borderRadius: 6,
          border: '2px solid #f8fafc',
          background:
            'repeating-linear-gradient(45deg, #1e3a8a, #1e3a8a 4px, #1d4ed8 4px, #1d4ed8 8px)',
          boxShadow: '0 2px 4px rgba(0,0,0,0.45)',
          cursor: 'pointer',
          boxSizing: 'border-box',
          ...style,
        }}
      />
    );
  }

  const color = card.red ? '#dc2626' : '#0f172a';
  return (
    <button
      type="button"
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      style={{
        width: '100%',
        height: 76,
        borderRadius: 6,
        border: selected ? '2.5px solid #facc15' : '1.5px solid #334155',
        background: selected ? '#fefce8' : '#ffffff',
        color,
        boxShadow: selected
          ? '0 0 0 2px rgba(250,204,21,0.55), 0 4px 10px rgba(0,0,0,0.45)'
          : '0 2px 5px rgba(0,0,0,0.4)',
        padding: '4px 5px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        cursor: 'pointer',
        position: 'relative',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        boxSizing: 'border-box',
        textAlign: 'left',
        ...style,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', lineHeight: 1 }}>
        <span style={{ fontWeight: 800, fontSize: 13 }}>{card.rank}</span>
        <span style={{ fontSize: 13 }}>{card.sym}</span>
      </div>
      <div style={{ textAlign: 'center', fontSize: 22, lineHeight: 1, margin: 'auto 0' }}>
        {card.sym}
      </div>
    </button>
  );
}

function EmptySlot({ label, onClick, highlight }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        width: '100%',
        height: 76,
        borderRadius: 6,
        border: highlight ? '2px dashed #facc15' : '2px dashed rgba(255,255,255,0.38)',
        background: 'rgba(0,0,0,0.18)',
        color: highlight ? '#facc15' : 'rgba(255,255,255,0.55)',
        fontWeight: 800,
        fontSize: 18,
        display: 'grid',
        placeItems: 'center',
        cursor: 'pointer',
        boxSizing: 'border-box',
      }}
    >
      {label}
    </button>
  );
}

export function SolitaireGame({ score, setScore, paused, onGameOver, setHudInfo }) {
  const [state, setState] = useState(() => dealSolitaire());
  const [history, setHistory] = useState([]);
  const [sel, setSel] = useState(null); // { from: 'waste' | 'col', colIdx?, cardIdx? }

  const pushState = (next) => {
    setHistory((h) => [...h.slice(-19), state]);
    setState(next);
  };

  const undo = () => {
    if (paused || history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setState(prev);
    setSel(null);
    sound.play('click');
  };

  const drawStock = () => {
    if (paused) return;
    setSel(null);
    if (state.stock.length > 0) {
      const nextStock = [...state.stock];
      const card = nextStock.pop();
      pushState({ ...state, stock: nextStock, waste: [...state.waste, card] });
    } else if (state.waste.length > 0) {
      pushState({ ...state, stock: [...state.waste].reverse(), waste: [] });
    }
    sound.play('click');
  };

  const sendToFoundation = (card, removeSource) => {
    if (state.foundations[card.suit] !== card.val - 1) return false;
    const nextFound = { ...state.foundations, [card.suit]: card.val };
    const nextState = removeSource({ ...state, foundations: nextFound });
    pushState(nextState);
    setSel(null);
    const ns = score + 50;
    setScore(ns);
    const totalDone = Object.values(nextFound).reduce((a, b) => a + b, 0);
    setHudInfo?.({ level: `${totalDone}/52` });
    sound.play('score');
    if (Object.values(nextFound).every((v) => v === 13)) {
      onGameOver(ns + 500, 'Completed Klondike Solitaire!', 'SOLITAIRE WON!');
    }
    return true;
  };

  const clickFoundation = (suitId) => {
    if (paused || !sel) return;
    if (sel.from === 'waste') {
      const top = state.waste[state.waste.length - 1];
      if (top && top.suit === suitId) {
        sendToFoundation(top, (s) => ({ ...s, waste: s.waste.slice(0, -1) }));
      }
    } else if (sel.from === 'col') {
      const col = state.cols[sel.colIdx];
      if (sel.cardIdx === col.length - 1) {
        const card = col[sel.cardIdx];
        if (card.suit === suitId) {
          sendToFoundation(card, (s) => {
            const nextCols = s.cols.map((c) => [...c]);
            nextCols[sel.colIdx].pop();
            if (nextCols[sel.colIdx].length) nextCols[sel.colIdx][nextCols[sel.colIdx].length - 1].up = true;
            return { ...s, cols: nextCols };
          });
        }
      }
    }
  };

  const clickWaste = () => {
    if (paused || !state.waste.length) return;
    const top = state.waste[state.waste.length - 1];
    if (sel?.from === 'waste') {
      if (!sendToFoundation(top, (s) => ({ ...s, waste: s.waste.slice(0, -1) }))) {
        setSel(null);
      }
      return;
    }
    setSel({ from: 'waste', card: top });
    sound.play('click');
  };

  const clickCol = (colIdx, cardIdx) => {
    if (paused) return;
    const col = state.cols[colIdx];
    const card = col[cardIdx];

    if (sel) {
      if (sel.from === 'col' && sel.colIdx === colIdx && sel.cardIdx === cardIdx) {
        // Second click on top card tries foundation!
        if (cardIdx === col.length - 1) {
          if (
            sendToFoundation(card, (s) => {
              const nextCols = s.cols.map((c) => [...c]);
              nextCols[colIdx].pop();
              if (nextCols[colIdx].length) nextCols[colIdx][nextCols[colIdx].length - 1].up = true;
              return { ...s, cols: nextCols };
            })
          ) {
            return;
          }
        }
        setSel(null);
        return;
      }

      const targetTop = col[col.length - 1];
      const movingCard = sel.from === 'waste' ? sel.card : state.cols[sel.colIdx][sel.cardIdx];
      const canPlace = !targetTop
        ? movingCard.val === 13
        : targetTop.up && targetTop.red !== movingCard.red && targetTop.val === movingCard.val + 1;

      if (canPlace && !(sel.from === 'col' && sel.colIdx === colIdx)) {
        const nextCols = state.cols.map((c) => [...c]);
        let nextWaste = [...state.waste];
        if (sel.from === 'waste') {
          nextWaste.pop();
          nextCols[colIdx].push(movingCard);
        } else {
          const moved = nextCols[sel.colIdx].splice(sel.cardIdx);
          if (nextCols[sel.colIdx].length) {
            nextCols[sel.colIdx][nextCols[sel.colIdx].length - 1].up = true;
          }
          nextCols[colIdx].push(...moved);
        }
        pushState({ ...state, cols: nextCols, waste: nextWaste });
        setSel(null);
        setScore(score + 15);
        sound.play('move');
        return;
      }
      // Otherwise select the newly clicked card if valid
      if (card && card.up) {
        setSel({ from: 'col', colIdx, cardIdx });
        sound.play('click');
      } else {
        setSel(null);
      }
      return;
    }

    if (!card || !card.up) return;
    setSel({ from: 'col', colIdx, cardIdx });
    sound.play('click');
  };

  const wasteTop = state.waste[state.waste.length - 1];

  return (
    <div
      className="board-panel"
      style={{
        background: 'radial-gradient(circle at 50% 20%, #166534, #0f3d22)',
        color: '#fff',
        width: 'min(540px, 100%)',
        padding: 14,
        borderRadius: 12,
        border: '3px solid #24221d',
        boxSizing: 'border-box',
      }}
    >
      {/* Top Bar: Stock, Waste, Undo, and 4 Foundations */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          gap: 6,
          width: '100%',
          marginBottom: 14,
          alignItems: 'center',
        }}
      >
        {/* Stock */}
        <div style={{ position: 'relative' }}>
          {state.stock.length > 0 ? (
            <PlayingCard card={{ up: false }} onClick={drawStock} />
          ) : (
            <EmptySlot label="↺" onClick={drawStock} />
          )}
          <span
            style={{
              position: 'absolute',
              bottom: 4,
              right: 4,
              background: 'rgba(15,23,42,0.85)',
              color: '#facc15',
              fontSize: 10,
              fontWeight: 800,
              padding: '1px 4px',
              borderRadius: 4,
              pointerEvents: 'none',
            }}
          >
            {state.stock.length}
          </span>
        </div>

        {/* Waste */}
        <div>
          {wasteTop ? (
            <PlayingCard
              card={wasteTop}
              selected={sel?.from === 'waste'}
              onClick={clickWaste}
              onDoubleClick={() =>
                sendToFoundation(wasteTop, (s) => ({ ...s, waste: s.waste.slice(0, -1) }))
              }
            />
          ) : (
            <EmptySlot label="" onClick={() => {}} />
          )}
        </div>

        {/* Undo Spacer */}
        <div style={{ display: 'grid', placeItems: 'center' }}>
          <button
            type="button"
            className="pixel-btn sm-btn"
            onClick={undo}
            disabled={history.length === 0}
            style={{ padding: '6px 8px', fontSize: 10 }}
          >
            UNDO
          </button>
        </div>

        {/* 4 Foundation Piles */}
        {SUITS.map((s) => {
          const val = state.foundations[s.id];
          return val > 0 ? (
            <PlayingCard
              key={s.id}
              card={{ suit: s.id, sym: s.sym, rank: RANKS[val - 1], red: s.red, val, up: true }}
              onClick={() => clickFoundation(s.id)}
            />
          ) : (
            <EmptySlot
              key={s.id}
              label={SUIT_SYM[s.id]}
              highlight={Boolean(sel)}
              onClick={() => clickFoundation(s.id)}
            />
          );
        })}
      </div>

      {/* 7 Tableau Columns with Overlapping Cascade */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          gap: 6,
          width: '100%',
          minHeight: 260,
          alignItems: 'start',
        }}
      >
        {state.cols.map((col, ci) => (
          <div key={ci} style={{ display: 'flex', flexDirection: 'column' }}>
            {col.length === 0 ? (
              <EmptySlot label="K" highlight={Boolean(sel)} onClick={() => clickCol(ci, 0)} />
            ) : (
              col.map((c, idx) => {
                const isSelected =
                  sel?.from === 'col' && sel.colIdx === ci && idx >= sel.cardIdx;
                const overlap = idx === 0 ? 0 : col[idx - 1].up ? -50 : -62;
                return (
                  <PlayingCard
                    key={c.id}
                    card={c}
                    selected={isSelected}
                    onClick={() => clickCol(ci, idx)}
                    onDoubleClick={() => {
                      if (c.up && idx === col.length - 1) {
                        sendToFoundation(c, (s) => {
                          const nextCols = s.cols.map((cc) => [...cc]);
                          nextCols[ci].pop();
                          if (nextCols[ci].length) nextCols[ci][nextCols[ci].length - 1].up = true;
                          return { ...s, cols: nextCols };
                        });
                      }
                    }}
                    style={{ marginTop: overlap, zIndex: idx + 1 }}
                  />
                );
              })
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
