import React from 'react';
import { renderExtraPixelIcon } from './extraPixelIcons';

// Custom crisp pixel-art SVGs (100% unique per game)
const SPRITE_PALETTES = [
  ['#ef4444', '#fde047'],
  ['#38bdf8', '#f8fafc'],
  ['#22c55e', '#bef264'],
  ['#a855f7', '#f472b6'],
  ['#f97316', '#fef08a'],
  ['#06b6d4', '#a5f3fc'],
  ['#ec4899', '#fbcfe8'],
  ['#eab308', '#fef9c3'],
];

function renderUniquePixelSprite(art, props) {
  let hash = 2166136261;
  for (let i = 0; i < art.length; i++) {
    hash ^= art.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const [primary, accent] = SPRITE_PALETTES[Math.abs(hash) % SPRITE_PALETTES.length];
  const cells = [];
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 3; c++) {
      const bit = (hash >>> ((r * 3 + c) % 24)) & 1;
      const forceBody = r >= 1 && r <= 4 && c === 2;
      if (bit || forceBody) {
        const fill = (r === 2 && c === 1) ? accent : primary;
        const x1 = 4 + c * 2;
        const x2 = 18 - c * 2;
        const y = 6 + r * 2;
        cells.push(
          <rect key={`${r}-${c}-l`} x={x1} y={y} width="2" height="2" fill={fill} />,
          <rect key={`${r}-${c}-r`} x={x2} y={y} width="2" height="2" fill={fill} />
        );
      }
    }
  }
  return (
    <svg {...props}>
      <rect x="2" y="4" width="20" height="16" rx="2" fill="#18181b" />
      {cells}
      <rect x="8" y="9" width="2" height="2" fill="#ffffff" />
      <rect x="14" y="9" width="2" height="2" fill="#ffffff" />
    </svg>
  );
}

export function PixelIcon({ art = 'arcade', size = 48, className = '' }) {

  const props = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    shapeRendering: 'crispEdges',
    className: `pixel-svg ${className}`,
    'aria-hidden': 'true',
  };

  switch (art) {
    case 'snake':
      return (
        <svg {...props}>
          {/* Outlined cute green snake + shiny apple */}
          <rect x="2" y="15" width="8" height="4" fill="#18181b" />
          <rect x="3" y="16" width="6" height="2" fill="#22c55e" />
          <rect x="7" y="9" width="4" height="9" fill="#18181b" />
          <rect x="8" y="10" width="2" height="7" fill="#4ade80" />
          <rect x="8" y="6" width="9" height="6" fill="#18181b" />
          <rect x="9" y="7" width="7" height="4" fill="#22c55e" />
          <rect x="10" y="7" width="5" height="2" fill="#86efac" />
          <rect x="13" y="8" width="2" height="2" fill="#fff" />
          <rect x="14" y="8" width="1" height="1" fill="#18181b" />
          <rect x="17" y="9" width="2" height="1" fill="#ef4444" />
          <rect x="19" y="8" width="1" height="1" fill="#ef4444" />
          <rect x="19" y="10" width="1" height="1" fill="#ef4444" />
          {/* Apple */}
          <rect x="15" y="15" width="6" height="6" fill="#18181b" />
          <rect x="16" y="16" width="4" height="4" fill="#ef4444" />
          <rect x="16" y="16" width="1" height="1" fill="#fca5a5" />
          <rect x="17" y="14" width="2" height="2" fill="#16a34a" />
        </svg>
      );
    case 'pacman':
      return (
        <svg {...props}>
          {/* Glossy Pac-Man chomping pellet */}
          <rect x="6" y="3" width="9" height="2" fill="#18181b" />
          <rect x="4" y="5" width="13" height="2" fill="#18181b" />
          <rect x="3" y="7" width="10" height="10" fill="#18181b" />
          <rect x="4" y="17" width="13" height="2" fill="#18181b" />
          <rect x="6" y="19" width="9" height="2" fill="#18181b" />
          <rect x="6" y="4" width="9" height="16" fill="#facc15" />
          <rect x="4" y="6" width="12" height="12" fill="#facc15" />
          <rect x="10" y="9" width="6" height="6" fill="#18181b" />
          {/* Highlight & Eye */}
          <rect x="6" y="6" width="3" height="2" fill="#fef08a" />
          <rect x="10" y="6" width="2" height="2" fill="#18181b" />
          {/* Pellets */}
          <rect x="18" y="10" width="3" height="3" fill="#f97316" />
          <rect x="19" y="11" width="1" height="1" fill="#fde047" />
        </svg>
      );
    case 'ghost':
      return (
        <svg {...props}>
          {/* Cute expressive Piixpal ghost */}
          <rect x="6" y="3" width="12" height="2" fill="#18181b" />
          <rect x="4" y="5" width="16" height="14" fill="#18181b" />
          <rect x="6" y="4" width="12" height="15" fill="#a855f7" />
          <rect x="5" y="6" width="14" height="12" fill="#c084fc" />
          <rect x="6" y="6" width="4" height="2" fill="#e9d5ff" />
          {/* Feet */}
          <rect x="5" y="18" width="3" height="3" fill="#a855f7" />
          <rect x="10" y="18" width="4" height="3" fill="#a855f7" />
          <rect x="16" y="18" width="3" height="3" fill="#a855f7" />
          {/* Big Eyes */}
          <rect x="7" y="9" width="4" height="4" fill="#fff" />
          <rect x="13" y="9" width="4" height="4" fill="#fff" />
          <rect x="9" y="10" width="2" height="2" fill="#1e1b4b" />
          <rect x="15" y="10" width="2" height="2" fill="#1e1b4b" />
          {/* Blush */}
          <rect x="6" y="14" width="2" height="1" fill="#f472b6" />
          <rect x="16" y="14" width="2" height="1" fill="#f472b6" />
        </svg>
      );
    case 'invaders':
      return (
        <svg {...props}>
          {/* Outlined Space Invader with glowing eyes */}
          <rect x="5" y="3" width="3" height="3" fill="#65a30d" />
          <rect x="16" y="3" width="3" height="3" fill="#65a30d" />
          <rect x="7" y="6" width="10" height="3" fill="#84cc16" />
          <rect x="4" y="9" width="16" height="6" fill="#84cc16" />
          <rect x="2" y="11" width="20" height="4" fill="#65a30d" />
          <rect x="5" y="9" width="14" height="2" fill="#bef264" />
          <rect x="7" y="10" width="3" height="3" fill="#18181b" />
          <rect x="14" y="10" width="3" height="3" fill="#18181b" />
          <rect x="8" y="11" width="1" height="1" fill="#fef08a" />
          <rect x="15" y="11" width="1" height="1" fill="#fef08a" />
          <rect x="4" y="15" width="3" height="4" fill="#84cc16" />
          <rect x="17" y="15" width="3" height="4" fill="#84cc16" />
          <rect x="8" y="17" width="3" height="3" fill="#65a30d" />
          <rect x="13" y="17" width="3" height="3" fill="#65a30d" />
        </svg>
      );
    case 'flappy':
      return (
        <svg {...props}>
          {/* Expressive pixel bird */}
          <rect x="6" y="6" width="11" height="12" fill="#18181b" />
          <rect x="4" y="8" width="14" height="8" fill="#18181b" />
          <rect x="7" y="7" width="9" height="10" fill="#facc15" />
          <rect x="5" y="9" width="12" height="6" fill="#facc15" />
          <rect x="8" y="7" width="5" height="2" fill="#fef08a" />
          {/* Wing */}
          <rect x="6" y="11" width="5" height="4" fill="#fff" />
          {/* Eye */}
          <rect x="12" y="8" width="4" height="4" fill="#fff" />
          <rect x="14" y="9" width="2" height="2" fill="#18181b" />
          {/* Beak */}
          <rect x="16" y="12" width="5" height="3" fill="#f97316" />
          <rect x="16" y="14" width="4" height="1" fill="#ea580c" />
        </svg>
      );
    case 'runner':
      return (
        <svg {...props}>
          {/* Cute Pixel T-Rex Dino */}
          <rect x="10" y="3" width="9" height="7" fill="#18181b" />
          <rect x="11" y="4" width="7" height="5" fill="#14b8a6" />
          <rect x="13" y="5" width="2" height="2" fill="#fff" />
          <rect x="14" y="5" width="1" height="1" fill="#18181b" />
          <rect x="6" y="9" width="9" height="9" fill="#18181b" />
          <rect x="7" y="10" width="7" height="7" fill="#0d9488" />
          <rect x="3" y="12" width="4" height="4" fill="#14b8a6" />
          <rect x="7" y="18" width="3" height="3" fill="#18181b" />
          <rect x="12" y="18" width="3" height="3" fill="#18181b" />
        </svg>
      );
    case 'frogger':
      return (
        <svg {...props}>
          {/* Cute Frog with big eyes */}
          <rect x="5" y="4" width="5" height="5" fill="#18181b" />
          <rect x="14" y="4" width="5" height="5" fill="#18181b" />
          <rect x="6" y="5" width="3" height="3" fill="#fff" />
          <rect x="15" y="5" width="3" height="3" fill="#fff" />
          <rect x="7" y="6" width="1" height="1" fill="#18181b" />
          <rect x="16" y="6" width="1" height="1" fill="#18181b" />
          <rect x="5" y="8" width="14" height="10" fill="#18181b" />
          <rect x="6" y="9" width="12" height="8" fill="#22c55e" />
          <rect x="8" y="13" width="8" height="3" fill="#bbf7d0" />
          <rect x="3" y="15" width="4" height="5" fill="#16a34a" />
          <rect x="17" y="15" width="4" height="5" fill="#16a34a" />
        </svg>
      );
    case 'doodle':
      return (
        <svg {...props}>
          {/* Piixpal-style cute green blob buddy */}
          <rect x="6" y="4" width="12" height="12" fill="#18181b" />
          <rect x="7" y="5" width="10" height="10" fill="#84cc16" />
          <rect x="8" y="6" width="4" height="2" fill="#d9f99d" />
          <rect x="9" y="8" width="2" height="2" fill="#18181b" />
          <rect x="13" y="8" width="2" height="2" fill="#18181b" />
          <rect x="10" y="12" width="4" height="1" fill="#18181b" />
          <rect x="4" y="18" width="16" height="3" fill="#16a34a" />
        </svg>
      );
    case 'platformer':
      return (
        <svg {...props}>
          {/* Retro Cap Hero */}
          <rect x="7" y="3" width="10" height="4" fill="#ef4444" />
          <rect x="15" y="5" width="4" height="2" fill="#dc2626" />
          <rect x="7" y="7" width="9" height="5" fill="#fde68a" />
          <rect x="12" y="8" width="2" height="2" fill="#18181b" />
          <rect x="7" y="12" width="10" height="5" fill="#2563eb" />
          <rect x="7" y="17" width="4" height="3" fill="#78350f" />
          <rect x="13" y="17" width="4" height="3" fill="#78350f" />
        </svg>
      );
    case 'jumpquest':
      return (
        <svg {...props}>
          <rect x="4" y="17" width="16" height="4" fill="#22c55e" stroke="#18181b" strokeWidth="1.2" />
          <rect x="8" y="6" width="8" height="8" fill="#facc15" stroke="#18181b" strokeWidth="1.2" />
          <polygon points="12,3 16,6 8,6" fill="#ef4444" />
        </svg>
      );
    case 'ninja':
      return (
        <svg {...props}>
          {/* Expressive Ninja with headband */}
          <rect x="6" y="4" width="12" height="15" fill="#18181b" />
          <rect x="7" y="5" width="10" height="13" fill="#334155" />
          <rect x="6" y="7" width="12" height="3" fill="#ef4444" />
          <rect x="8" y="8" width="2" height="2" fill="#fff" />
          <rect x="14" y="8" width="2" height="2" fill="#fff" />
          <rect x="18" y="8" width="3" height="2" fill="#ef4444" />
          <rect x="19" y="13" width="3" height="3" fill="#e2e8f0" />
        </svg>
      );
    case 'mole':
      return (
        <svg {...props}>
          <rect x="6" y="5" width="12" height="11" fill="#18181b" />
          <rect x="7" y="6" width="10" height="9" fill="#b45309" />
          <rect x="8" y="9" width="2" height="2" fill="#18181b" />
          <rect x="14" y="9" width="2" height="2" fill="#18181b" />
          <rect x="10" y="11" width="4" height="3" fill="#fda4af" />
          <rect x="3" y="16" width="18" height="4" fill="#451a03" />
        </svg>
      );
    case 'tetris':
      return (
        <svg {...props}>
          <rect x="4" y="4" width="5" height="5" fill="#06b6d4" stroke="#18181b" strokeWidth="1" />
          <rect x="9" y="4" width="5" height="5" fill="#06b6d4" stroke="#18181b" strokeWidth="1" />
          <rect x="9" y="9" width="5" height="5" fill="#06b6d4" stroke="#18181b" strokeWidth="1" />
          <rect x="14" y="9" width="5" height="5" fill="#06b6d4" stroke="#18181b" strokeWidth="1" />
          <rect x="4" y="15" width="5" height="5" fill="#facc15" stroke="#18181b" strokeWidth="1" />
          <rect x="9" y="15" width="5" height="5" fill="#a855f7" stroke="#18181b" strokeWidth="1" />
          <rect x="14" y="15" width="5" height="5" fill="#ef4444" stroke="#18181b" strokeWidth="1" />
        </svg>
      );
    case 'pong':
      return (
        <svg {...props}>
          <rect x="2" y="2" width="20" height="20" fill="#132a27" stroke="#18181b" strokeWidth="1" />
          <rect x="11" y="4" width="2" height="3" fill="#3b6e66" />
          <rect x="11" y="10" width="2" height="3" fill="#3b6e66" />
          <rect x="11" y="16" width="2" height="3" fill="#3b6e66" />
          <rect x="4" y="6" width="3" height="8" fill="#38bdf8" />
          <rect x="17" y="10" width="3" height="8" fill="#f472b6" />
          <rect x="11" y="9" width="3" height="3" fill="#fde047" />
        </svg>
      );
    case 'breakout':
      return (
        <svg {...props}>
          <rect x="2" y="3" width="6" height="3" fill="#ef4444" stroke="#18181b" strokeWidth="0.8" />
          <rect x="9" y="3" width="6" height="3" fill="#f97316" stroke="#18181b" strokeWidth="0.8" />
          <rect x="16" y="3" width="6" height="3" fill="#facc15" stroke="#18181b" strokeWidth="0.8" />
          <rect x="2" y="7" width="6" height="3" fill="#22c55e" stroke="#18181b" strokeWidth="0.8" />
          <rect x="9" y="7" width="6" height="3" fill="#3b82f6" stroke="#18181b" strokeWidth="0.8" />
          <rect x="16" y="7" width="6" height="3" fill="#a855f7" stroke="#18181b" strokeWidth="0.8" />
          <rect x="11" y="13" width="3" height="3" fill="#18181b" />
          <rect x="6" y="18" width="12" height="3" fill="#f97316" stroke="#18181b" strokeWidth="0.8" />
        </svg>
      );
    case 'cookie':
      return (
        <svg {...props}>
          <rect x="5" y="4" width="14" height="16" fill="#18181b" />
          <rect x="4" y="6" width="16" height="12" fill="#18181b" />
          <rect x="6" y="5" width="12" height="14" fill="#d97706" />
          <rect x="5" y="7" width="14" height="10" fill="#f59e0b" />
          <rect x="8" y="8" width="2" height="2" fill="#451a03" />
          <rect x="14" y="9" width="2" height="2" fill="#451a03" />
          <rect x="10" y="13" width="3" height="2" fill="#451a03" />
          <rect x="7" y="15" width="2" height="2" fill="#451a03" />
        </svg>
      );
    case 'racer':
      return (
        <svg {...props}>
          <rect x="6" y="3" width="12" height="18" fill="#18181b" />
          <rect x="7" y="4" width="10" height="16" fill="#ef4444" />
          <rect x="8" y="6" width="8" height="4" fill="#bae6fd" />
          <rect x="10" y="13" width="4" height="6" fill="#facc15" />
          <rect x="4" y="5" width="2" height="4" fill="#18181b" />
          <rect x="18" y="5" width="2" height="4" fill="#18181b" />
          <rect x="4" y="15" width="2" height="4" fill="#18181b" />
          <rect x="18" y="15" width="2" height="4" fill="#18181b" />
        </svg>
      );
    case 'circuit':
      return (
        <svg {...props}>
          <rect x="2" y="4" width="20" height="16" rx="4" fill="#334155" stroke="#18181b" strokeWidth="1.5" />
          <rect x="6" y="8" width="12" height="8" rx="2" fill="#16a34a" />
          <rect x="10" y="4" width="4" height="4" fill="#fff" />
        </svg>
      );
    case 'asteroids':
      return (
        <svg {...props}>
          <polygon points="12,3 19,8 17,18 7,19 4,10" fill="#64748b" stroke="#18181b" strokeWidth="1.5" />
          <circle cx="10" cy="10" r="2" fill="#334155" />
          <circle cx="14" cy="14" r="1.5" fill="#334155" />
        </svg>
      );
    case 'galaga':
      return (
        <svg {...props}>
          <rect x="11" y="3" width="2" height="14" fill="#e2e8f0" />
          <rect x="8" y="8" width="8" height="6" fill="#38bdf8" />
          <rect x="5" y="12" width="14" height="4" fill="#ec4899" />
          <rect x="5" y="9" width="2" height="3" fill="#facc15" />
          <rect x="17" y="9" width="2" height="3" fill="#facc15" />
          <rect x="10" y="17" width="4" height="3" fill="#f97316" />
        </svg>
      );
    case 'minesweeper':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="18" height="18" fill="#cbd5e1" stroke="#18181b" strokeWidth="1" />
          <rect x="11" y="5" width="2" height="14" fill="#18181b" />
          <rect x="5" y="11" width="14" height="2" fill="#18181b" />
          <rect x="7" y="7" width="10" height="10" fill="#334155" />
          <rect x="9" y="9" width="2" height="2" fill="#fff" />
          <rect x="15" y="5" width="4" height="3" fill="#ef4444" />
        </svg>
      );
    case '2048':
      return (
        <svg {...props}>
          <rect x="2" y="2" width="20" height="20" fill="#bbada0" stroke="#18181b" strokeWidth="1" />
          <rect x="4" y="4" width="7" height="7" fill="#eee4da" />
          <rect x="13" y="4" width="7" height="7" fill="#f2b179" />
          <rect x="4" y="13" width="7" height="7" fill="#f59563" />
          <rect x="13" y="13" width="7" height="7" fill="#edc22e" />
        </svg>
      );
    case 'sudoku':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="18" height="18" fill="#fff" stroke="#18181b" strokeWidth="1.5" />
          <rect x="9" y="3" width="1" height="18" fill="#3b82f6" />
          <rect x="15" y="3" width="1" height="18" fill="#3b82f6" />
          <rect x="3" y="9" width="18" height="1" fill="#3b82f6" />
          <rect x="3" y="15" width="18" height="1" fill="#3b82f6" />
          <rect x="5" y="5" width="2" height="2" fill="#18181b" />
          <rect x="11" y="11" width="2" height="2" fill="#ef4444" />
        </svg>
      );
    case 'sliding':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="5" height="5" fill="#facc15" stroke="#18181b" />
          <rect x="9" y="3" width="5" height="5" fill="#38bdf8" stroke="#18181b" />
          <rect x="15" y="3" width="5" height="5" fill="#4ade80" stroke="#18181b" />
          <rect x="3" y="9" width="5" height="5" fill="#f472b6" stroke="#18181b" />
          <rect x="9" y="9" width="5" height="5" fill="#fb923c" stroke="#18181b" />
          <rect x="15" y="9" width="5" height="5" fill="#a855f7" stroke="#18181b" />
          <rect x="3" y="15" width="5" height="5" fill="#38bdf8" stroke="#18181b" />
          <rect x="9" y="15" width="5" height="5" fill="#facc15" stroke="#18181b" />
        </svg>
      );
    case 'memory':
      return (
        <svg {...props}>
          <rect x="3" y="4" width="8" height="11" fill="#3b82f6" stroke="#18181b" strokeWidth="1.2" />
          <rect x="13" y="9" width="8" height="11" fill="#facc15" stroke="#18181b" strokeWidth="1.2" />
          <circle cx="17" cy="14" r="2" fill="#ef4444" />
        </svg>
      );
    case 'mahjong':
      return (
        <svg {...props}>
          <rect x="5" y="3" width="14" height="18" fill="#fef3c7" stroke="#18181b" strokeWidth="1.5" />
          <rect x="9" y="7" width="6" height="10" fill="#16a34a" />
          <rect x="11" y="9" width="2" height="6" fill="#fef3c7" />
        </svg>
      );
    case 'solitaire':
      return (
        <svg {...props}>
          <rect x="4" y="3" width="14" height="18" fill="#fff" stroke="#18181b" strokeWidth="1.5" />
          <rect x="9" y="8" width="6" height="6" fill="#ef4444" />
          <rect x="11" y="6" width="2" height="10" fill="#ef4444" />
          <rect x="6" y="5" width="2" height="2" fill="#18181b" />
        </svg>
      );
    case 'colormatch':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="8" height="8" fill="#22c55e" stroke="#18181b" strokeWidth="1" />
          <rect x="13" y="3" width="8" height="8" fill="#ef4444" stroke="#18181b" strokeWidth="1" />
          <rect x="3" y="13" width="8" height="8" fill="#facc15" stroke="#18181b" strokeWidth="1" />
          <rect x="13" y="13" width="8" height="8" fill="#3b82f6" stroke="#18181b" strokeWidth="1" />
        </svg>
      );
    case 'simon':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" fill="#18181b" />
          <path d="M12 4 A8 8 0 0 1 20 12 L12 12 Z" fill="#ef4444" />
          <path d="M20 12 A8 8 0 0 1 12 20 L12 12 Z" fill="#3b82f6" />
          <path d="M12 20 A8 8 0 0 1 4 12 L12 12 Z" fill="#facc15" />
          <path d="M4 12 A8 8 0 0 1 12 4 L12 12 Z" fill="#22c55e" />
        </svg>
      );
    case 'duck':
      return (
        <svg {...props}>
          <rect x="7" y="5" width="7" height="6" fill="#16a34a" stroke="#18181b" strokeWidth="1" />
          <rect x="11" y="7" width="2" height="2" fill="#fff" />
          <rect x="14" y="8" width="5" height="3" fill="#facc15" stroke="#18181b" strokeWidth="0.8" />
          <rect x="5" y="11" width="11" height="7" fill="#78350f" stroke="#18181b" strokeWidth="1" />
          <rect x="7" y="13" width="5" height="3" fill="#d97706" />
        </svg>
      );
    case 'bubble':
      return (
        <svg {...props}>
          <circle cx="8" cy="8" r="4" fill="#ef4444" stroke="#18181b" strokeWidth="1.2" />
          <circle cx="16" cy="8" r="4" fill="#3b82f6" stroke="#18181b" strokeWidth="1.2" />
          <circle cx="12" cy="15" r="4" fill="#facc15" stroke="#18181b" strokeWidth="1.2" />
        </svg>
      );
    case 'tamagotchi':
      return (
        <svg {...props}>
          <rect x="5" y="3" width="14" height="18" rx="4" fill="#38bdf8" stroke="#18181b" strokeWidth="1.5" />
          <rect x="7" y="6" width="10" height="8" fill="#bbf7d0" stroke="#18181b" strokeWidth="1" />
          <rect x="10" y="9" width="4" height="3" fill="#18181b" />
          <rect x="8" y="16" width="2" height="2" fill="#facc15" />
          <rect x="14" y="16" width="2" height="2" fill="#facc15" />
        </svg>
      );
    case 'pinball':
      return (
        <svg {...props}>
          <rect x="4" y="2" width="16" height="20" fill="#1e1b4b" stroke="#18181b" strokeWidth="1.5" />
          <circle cx="9" cy="8" r="2.5" fill="#ec4899" />
          <circle cx="15" cy="8" r="2.5" fill="#facc15" />
          <rect x="6" y="17" width="5" height="2" fill="#38bdf8" />
          <rect x="13" y="17" width="5" height="2" fill="#38bdf8" />
          <rect x="11" y="13" width="2" height="2" fill="#fff" />
        </svg>
      );
    case 'balloon':
      return (
        <svg {...props}>
          <rect x="5" y="3" width="6" height="7" fill="#ef4444" stroke="#18181b" strokeWidth="1" />
          <rect x="13" y="3" width="6" height="7" fill="#38bdf8" stroke="#18181b" strokeWidth="1" />
          <rect x="9" y="12" width="6" height="7" fill="#22c55e" stroke="#18181b" strokeWidth="1" />
        </svg>
      );
    case 'watermelon':
      return (
        <svg {...props}>
          <rect x="4" y="8" width="16" height="10" fill="#ef4444" stroke="#18181b" strokeWidth="1.5" />
          <rect x="4" y="16" width="16" height="3" fill="#22c55e" stroke="#18181b" strokeWidth="1" />
          <rect x="8" y="11" width="2" height="2" fill="#18181b" />
          <rect x="14" y="11" width="2" height="2" fill="#18181b" />
        </svg>
      );
    case 'fruit':
      return (
        <svg {...props}>
          <circle cx="9" cy="13" r="6" fill="#f97316" stroke="#18181b" strokeWidth="1.4" />
          <circle cx="16" cy="9" r="4.5" fill="#a855f7" stroke="#18181b" strokeWidth="1.4" />
          <rect x="8" y="5" width="3" height="2" fill="#22c55e" />
        </svg>
      );
    case 'knife':
      return (
        <svg {...props}>
          <rect x="6" y="3" width="12" height="10" fill="#d97706" stroke="#18181b" strokeWidth="1.5" />
          <rect x="11" y="11" width="2" height="6" fill="#e2e8f0" stroke="#18181b" strokeWidth="0.8" />
          <rect x="10" y="17" width="4" height="4" fill="#18181b" />
        </svg>
      );
    case 'fish':
      return (
        <svg {...props}>
          <rect x="5" y="8" width="11" height="8" fill="#f97316" stroke="#18181b" strokeWidth="1.2" />
          <rect x="16" y="7" width="4" height="10" fill="#ea580c" stroke="#18181b" strokeWidth="1" />
          <rect x="7" y="10" width="2" height="2" fill="#fff" />
        </svg>
      );
    case 'archery':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" fill="#fff" stroke="#18181b" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="6" fill="#3b82f6" />
          <circle cx="12" cy="12" r="3.5" fill="#ef4444" />
          <circle cx="12" cy="12" r="1.5" fill="#facc15" />
        </svg>
      );
    case 'boxing':
      return (
        <svg {...props}>
          <rect x="5" y="5" width="13" height="11" fill="#ef4444" stroke="#18181b" strokeWidth="1.5" />
          <rect x="7" y="16" width="9" height="4" fill="#f8fafc" stroke="#18181b" strokeWidth="1" />
          <rect x="7" y="7" width="4" height="2" fill="#fca5a5" />
        </svg>
      );
    case 'coin':
      return (
        <svg {...props}>
          <rect x="6" y="3" width="12" height="18" fill="#facc15" stroke="#18181b" strokeWidth="1.5" />
          <rect x="10" y="7" width="4" height="10" fill="#ca8a04" />
        </svg>
      );
    case 'pipe':
      return (
        <svg {...props}>
          <rect x="3" y="9" width="11" height="6" fill="#22c55e" stroke="#18181b" strokeWidth="1" />
          <rect x="9" y="9" width="6" height="12" fill="#22c55e" stroke="#18181b" strokeWidth="1" />
        </svg>
      );
    case 'math':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="18" height="18" fill="#ede9fe" stroke="#18181b" strokeWidth="1.5" />
          <rect x="11" y="6" width="2" height="12" fill="#6b4cff" />
          <rect x="6" y="11" width="12" height="2" fill="#6b4cff" />
        </svg>
      );
    case 'golf':
      return (
        <svg {...props}>
          <rect x="3" y="17" width="18" height="4" fill="#22c55e" stroke="#18181b" strokeWidth="1" />
          <rect x="15" y="4" width="2" height="13" fill="#18181b" />
          <rect x="9" y="4" width="6" height="4" fill="#ef4444" />
          <rect x="6" y="14" width="3" height="3" fill="#fff" stroke="#18181b" strokeWidth="0.8" />
        </svg>
      );
    case 'basketball':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="8" fill="#f97316" stroke="#18181b" strokeWidth="1.5" />
          <rect x="11" y="4" width="2" height="16" fill="#431407" />
          <rect x="4" y="11" width="16" height="2" fill="#431407" />
        </svg>
      );
    case 'soccer':
      return (
        <svg {...props}>
          <rect x="3" y="5" width="18" height="3" fill="#18181b" />
          <rect x="3" y="5" width="3" height="11" fill="#18181b" />
          <rect x="18" y="5" width="3" height="11" fill="#18181b" />
          <circle cx="12" cy="15" r="4" fill="#fff" stroke="#18181b" strokeWidth="1.5" />
        </svg>
      );
    case 'nokia-football':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="18" height="18" fill="#16a34a" stroke="#18181b" strokeWidth="1.5" />
          <rect x="11" y="3" width="2" height="18" fill="#fff" />
          <circle cx="12" cy="12" r="4" fill="none" stroke="#fff" strokeWidth="1.5" />
          <rect x="9" y="9" width="6" height="6" fill="#facc15" stroke="#18181b" strokeWidth="1" />
        </svg>
      );
    case 'bowling':
      return (
        <svg {...props}>
          <rect x="9" y="4" width="6" height="16" fill="#fff" stroke="#18181b" strokeWidth="1.5" />
          <rect x="9" y="9" width="6" height="2" fill="#ef4444" />
          <circle cx="17" cy="16" r="4" fill="#1e293b" />
        </svg>
      );
    case 'pool':
      return (
        <svg {...props}>
          <rect x="2" y="4" width="20" height="16" fill="#15803d" stroke="#78350f" strokeWidth="2" />
          <circle cx="9" cy="12" r="3" fill="#fff" />
          <circle cx="15" cy="10" r="3" fill="#facc15" />
        </svg>
      );
    case 'skate':
      return (
        <svg {...props}>
          <rect x="4" y="12" width="16" height="3" fill="#7c3aed" stroke="#18181b" strokeWidth="1" />
          <rect x="6" y="15" width="3" height="3" fill="#facc15" />
          <rect x="15" y="15" width="3" height="3" fill="#facc15" />
          <rect x="9" y="5" width="6" height="6" fill="#f97316" stroke="#18181b" strokeWidth="1" />
        </svg>
      );
    case 'bomber':
      return (
        <svg {...props}>
          <circle cx="12" cy="14" r="7" fill="#1e293b" stroke="#18181b" strokeWidth="1.5" />
          <rect x="11" y="4" width="2" height="4" fill="#94a3b8" />
          <rect x="13" y="3" width="3" height="3" fill="#ef4444" />
        </svg>
      );
    case 'tictactoe':
      return (
        <svg {...props}>
          <rect x="8" y="3" width="2" height="18" fill="#18181b" />
          <rect x="14" y="3" width="2" height="18" fill="#18181b" />
          <rect x="3" y="8" width="18" height="2" fill="#18181b" />
          <rect x="3" y="14" width="18" height="2" fill="#18181b" />
          <rect x="4" y="4" width="3" height="3" fill="#ef4444" />
          <rect x="17" y="17" width="3" height="3" fill="#3b82f6" />
        </svg>
      );
    case 'connect4':
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="16" fill="#2563eb" stroke="#18181b" strokeWidth="1.5" />
          <circle cx="8" cy="10" r="2.2" fill="#ef4444" />
          <circle cx="16" cy="10" r="2.2" fill="#facc15" />
          <circle cx="8" cy="15" r="2.2" fill="#facc15" />
          <circle cx="16" cy="15" r="2.2" fill="#ef4444" />
        </svg>
      );
    case 'chess':
      return (
        <svg {...props}>
          <rect x="7" y="4" width="10" height="4" fill="#334155" stroke="#18181b" strokeWidth="1" />
          <rect x="9" y="8" width="6" height="7" fill="#475569" stroke="#18181b" strokeWidth="1" />
          <rect x="5" y="15" width="14" height="5" fill="#1e293b" stroke="#18181b" strokeWidth="1" />
        </svg>
      );
    case 'checkers':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="18" height="18" fill="#1e293b" stroke="#18181b" strokeWidth="1.5" />
          <rect x="3" y="3" width="9" height="9" fill="#f8fafc" />
          <rect x="12" y="12" width="9" height="9" fill="#f8fafc" />
          <circle cx="7.5" cy="16.5" r="3.5" fill="#ef4444" stroke="#18181b" strokeWidth="1" />
        </svg>
      );
    case 'stack':
      return (
        <svg {...props}>
          <rect x="3" y="16" width="18" height="4" fill="#f43f5e" stroke="#18181b" strokeWidth="1" />
          <rect x="5" y="11" width="14" height="4" fill="#fb7185" stroke="#18181b" strokeWidth="1" />
          <rect x="7" y="6" width="10" height="4" fill="#fda4af" stroke="#18181b" strokeWidth="1" />
        </svg>
      );
    case 'rhythm':
      return (
        <svg {...props}>
          <rect x="6" y="6" width="3" height="11" fill="#a855f7" />
          <circle cx="6" cy="17" r="3" fill="#a855f7" />
          <rect x="14" y="4" width="3" height="11" fill="#ec4899" />
          <circle cx="14" cy="15" r="3" fill="#ec4899" />
        </svg>
      );
    case 'cricket':
      return (
        <svg {...props}>
          <rect x="6" y="2" width="12" height="20" rx="2" fill="#334155" stroke="#18181b" strokeWidth="1.5" />
          <rect x="8" y="4" width="8" height="9" fill="#9bbc0f" stroke="#18181b" strokeWidth="1" />
          <rect x="11" y="6" width="2" height="5" fill="#0f380f" />
          <rect x="14" y="8" width="2" height="2" fill="#0f380f" />
          <rect x="8" y="15" width="2" height="2" fill="#cbd5e1" />
          <rect x="11" y="15" width="2" height="2" fill="#cbd5e1" />
          <rect x="14" y="15" width="2" height="2" fill="#cbd5e1" />
          <rect x="8" y="18" width="2" height="2" fill="#cbd5e1" />
          <rect x="11" y="18" width="2" height="2" fill="#c6f432" />
          <rect x="14" y="18" width="2" height="2" fill="#cbd5e1" />
        </svg>
      );
    case 'typing':
      return (
        <svg {...props}>
          <rect x="2" y="6" width="20" height="12" fill="#334155" stroke="#18181b" strokeWidth="1.5" />
          <rect x="4" y="8" width="3" height="3" fill="#f8fafc" />
          <rect x="9" y="8" width="3" height="3" fill="#f8fafc" />
          <rect x="14" y="8" width="3" height="3" fill="#f8fafc" />
          <rect x="6" y="13" width="12" height="3" fill="#94a3b8" />
        </svg>
      );
    default: {
      const extra = renderExtraPixelIcon(art, props);
      return extra || renderUniquePixelSprite(art, props);
    }
  }
}

export function PixelPal({ pal = 'bitbug', size = 28, className = '' }) {
  const props = {
    width: size,
    height: size,
    viewBox: '0 0 12 12',
    shapeRendering: 'crispEdges',
    className: `piix-pal-svg ${className}`,
    'aria-hidden': 'true',
  };

  if (pal === 'boing') {
    return (
      <svg {...props}>
        <rect x="2" y="3" width="8" height="7" fill="#17121f" />
        <rect x="3" y="4" width="6" height="5" fill="#ff6b4a" />
        <rect x="4" y="4" width="3" height="1" fill="#ffb19e" />
        <rect x="4" y="6" width="1" height="2" fill="#17121f" />
        <rect x="7" y="6" width="1" height="2" fill="#17121f" />
        <rect x="3" y="10" width="2" height="1" fill="#17121f" />
        <rect x="7" y="10" width="2" height="1" fill="#17121f" />
      </svg>
    );
  }
  if (pal === 'bumble') {
    return (
      <svg {...props}>
        <rect x="4" y="2" width="4" height="2" fill="#58c8ff" />
        <rect x="2" y="4" width="8" height="6" fill="#17121f" />
        <rect x="3" y="5" width="6" height="4" fill="#ffd23f" />
        <rect x="5" y="5" width="2" height="4" fill="#17121f" />
        <rect x="8" y="6" width="1" height="1" fill="#fff" />
      </svg>
    );
  }
  if (pal === 'lurk') {
    return (
      <svg {...props}>
        <rect x="2" y="4" width="8" height="7" fill="#17121f" />
        <rect x="3" y="5" width="6" height="5" fill="#6b4cff" />
        <rect x="4" y="7" width="2" height="2" fill="#fff" />
        <rect x="7" y="7" width="2" height="2" fill="#fff" />
        <rect x="5" y="8" width="1" height="1" fill="#17121f" />
        <rect x="8" y="8" width="1" height="1" fill="#17121f" />
      </svg>
    );
  }
  // Default: bitbug (lime Piixpal mascot)
  return (
    <svg {...props}>
      <rect x="3" y="2" width="1" height="2" fill="#17121f" />
      <rect x="8" y="2" width="1" height="2" fill="#17121f" />
      <rect x="2" y="4" width="8" height="6" fill="#17121f" />
      <rect x="3" y="5" width="6" height="4" fill="#c6f432" />
      <rect x="4" y="6" width="1" height="2" fill="#17121f" />
      <rect x="7" y="6" width="1" height="2" fill="#17121f" />
      <rect x="2" y="10" width="2" height="1" fill="#17121f" />
      <rect x="5" y="10" width="2" height="1" fill="#17121f" />
      <rect x="8" y="10" width="2" height="1" fill="#17121f" />
    </svg>
  );
}

export function HeroArcadeCabinet() {
  return (
    <div className="hero-cabinet-wrap" aria-hidden="true">
      {/* Expressive floating Piixpal-style characters */}
      <div className="float-sprite sprite-1">
        <PixelIcon art="pacman" size={40} />
      </div>
      <div className="float-sprite sprite-2">
        <PixelIcon art="invaders" size={42} />
      </div>
      <div className="float-sprite sprite-3">
        <PixelIcon art="ghost" size={40} />
      </div>
      <div className="float-sprite sprite-4">
        <PixelIcon art="flappy" size={38} />
      </div>

      {/* Custom Pixel-Art Arcade Cabinet */}
      <svg
        className="hero-cabinet-svg"
        viewBox="0 0 120 140"
        shapeRendering="crispEdges"
      >
        <rect x="18" y="132" width="84" height="6" fill="rgba(0,0,0,0.18)" />
        <rect x="22" y="12" width="76" height="120" fill="#292820" />
        <rect x="26" y="16" width="68" height="112" fill="#f05a36" />
        <rect x="26" y="16" width="68" height="18" fill="#1e1b4b" />
        <rect x="30" y="20" width="60" height="10" fill="#facc15" />
        <rect x="34" y="22" width="6" height="6" fill="#ef4444" />
        <rect x="44" y="22" width="28" height="2" fill="#1e1b4b" />
        <rect x="44" y="26" width="20" height="2" fill="#1e1b4b" />
        <rect x="78" y="22" width="8" height="6" fill="#22c55e" />
        <rect x="30" y="38" width="60" height="46" fill="#18181b" />
        <rect x="34" y="42" width="52" height="38" fill="#132a27" />
        <rect className="crt-alien" x="38" y="46" width="4" height="4" fill="#84cc16" />
        <rect className="crt-alien" x="46" y="46" width="4" height="4" fill="#84cc16" />
        <rect className="crt-alien" x="54" y="46" width="4" height="4" fill="#38bdf8" />
        <rect className="crt-alien" x="62" y="46" width="4" height="4" fill="#84cc16" />
        <rect className="crt-alien" x="70" y="46" width="4" height="4" fill="#84cc16" />
        <rect className="crt-laser" x="56" y="58" width="2" height="6" fill="#fde047" />
        <rect x="52" y="70" width="10" height="4" fill="#facc15" />
        <rect x="55" y="68" width="4" height="2" fill="#facc15" />
        <rect x="22" y="86" width="76" height="16" fill="#3f3d34" />
        <rect x="26" y="88" width="68" height="10" fill="#e5e0d4" />
        <rect x="36" y="89" width="4" height="6" fill="#292820" />
        <rect x="34" y="85" width="8" height="5" fill="#ef4444" />
        <rect x="62" y="90" width="6" height="5" fill="#3b82f6" />
        <rect x="72" y="90" width="6" height="5" fill="#22c55e" />
        <rect x="82" y="90" width="6" height="5" fill="#facc15" />
        <rect x="34" y="106" width="52" height="20" fill="#292820" />
        <rect x="38" y="110" width="18" height="12" fill="#475569" />
        <rect x="45" y="113" width="4" height="6" fill="#ef4444" />
        <rect x="64" y="110" width="18" height="12" fill="#475569" />
        <rect x="71" y="113" width="4" height="6" fill="#ef4444" />
      </svg>
    </div>
  );
}
