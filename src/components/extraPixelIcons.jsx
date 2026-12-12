import React from 'react';

export function renderExtraPixelIcon(art, props) {
  switch (art) {
    case 'missile':
      return (
        <svg {...props}>
          <rect x="2" y="17" width="4" height="5" fill="#475569" />
          <rect x="8" y="15" width="4" height="7" fill="#38bdf8" />
          <rect x="14" y="16" width="4" height="6" fill="#475569" />
          <line x1="5" y1="3" x2="11" y2="12" stroke="#ef4444" strokeWidth="2" />
          <line x1="18" y1="3" x2="13" y2="11" stroke="#facc15" strokeWidth="2" />
          <circle cx="12" cy="12" r="2.5" fill="#fde047" />
        </svg>
      );
    case 'lightsout':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="5" height="5" fill="#facc15" stroke="#18181b" />
          <rect x="9" y="3" width="5" height="5" fill="#1e293b" stroke="#18181b" />
          <rect x="15" y="3" width="5" height="5" fill="#facc15" stroke="#18181b" />
          <rect x="3" y="9" width="5" height="5" fill="#1e293b" stroke="#18181b" />
          <rect x="9" y="9" width="5" height="5" fill="#facc15" stroke="#18181b" />
          <rect x="15" y="9" width="5" height="5" fill="#1e293b" stroke="#18181b" />
          <rect x="3" y="15" width="5" height="5" fill="#1e293b" stroke="#18181b" />
          <rect x="9" y="15" width="5" height="5" fill="#facc15" stroke="#18181b" />
          <rect x="15" y="15" width="5" height="5" fill="#1e293b" stroke="#18181b" />
        </svg>
      );
    case 'numpath':
      return (
        <svg {...props}>
          <rect x="3" y="4" width="8" height="7" fill="#38bdf8" stroke="#18181b" />
          <rect x="13" y="4" width="8" height="7" fill="#facc15" stroke="#18181b" />
          <rect x="3" y="13" width="8" height="7" fill="#4ade80" stroke="#18181b" />
          <rect x="13" y="13" width="8" height="7" fill="#f472b6" stroke="#18181b" />
        </svg>
      );
    case 'pingpong':
      return (
        <svg {...props}>
          <rect x="10" y="15" width="4" height="7" fill="#92400e" />
          <circle cx="12" cy="10" r="6" fill="#ef4444" stroke="#18181b" strokeWidth="1.5" />
          <circle cx="19" cy="6" r="2.5" fill="#fb923c" stroke="#18181b" strokeWidth="1" />
        </svg>
      );
    case 'airhockey':
      return (
        <svg {...props}>
          <rect x="2" y="4" width="20" height="16" fill="#eff6ff" stroke="#18181b" strokeWidth="1.5" />
          <line x1="12" y1="4" x2="12" y2="20" stroke="#ef4444" strokeWidth="1.5" />
          <circle cx="7" cy="12" r="3.5" fill="#2563eb" />
          <circle cx="17" cy="12" r="3.5" fill="#ef4444" />
          <circle cx="12" cy="9" r="2" fill="#0f172a" />
        </svg>
      );
    case 'dungeon':
      return (
        <svg {...props}>
          <rect x="4" y="4" width="16" height="17" fill="#475569" stroke="#18181b" strokeWidth="1.5" />
          <rect x="8" y="9" width="8" height="12" fill="#0f172a" />
          <rect x="5" y="7" width="2" height="4" fill="#f97316" />
          <rect x="17" y="7" width="2" height="4" fill="#f97316" />
        </svg>
      );
    case 'ladder':
      return (
        <svg {...props}>
          <rect x="7" y="3" width="2" height="18" fill="#b45309" />
          <rect x="15" y="3" width="2" height="18" fill="#b45309" />
          <rect x="7" y="6" width="10" height="2" fill="#d97706" />
          <rect x="7" y="11" width="10" height="2" fill="#d97706" />
          <rect x="7" y="16" width="10" height="2" fill="#d97706" />
        </svg>
      );
    case 'treasure':
      return (
        <svg {...props}>
          <rect x="4" y="7" width="16" height="12" fill="#b45309" stroke="#18181b" strokeWidth="1.5" />
          <rect x="4" y="11" width="16" height="3" fill="#facc15" />
          <rect x="10" y="10" width="4" height="5" fill="#fef08a" stroke="#18181b" strokeWidth="1" />
        </svg>
      );
    case 'cave':
      return (
        <svg {...props}>
          <rect x="2" y="4" width="20" height="16" fill="#1e1b4b" stroke="#18181b" strokeWidth="1.5" />
          <polygon points="5,4 9,11 13,4" fill="#78350f" />
          <polygon points="12,18 16,12 20,18" fill="#38bdf8" />
        </svg>
      );
    case 'tower':
      return (
        <svg {...props}>
          <rect x="7" y="7" width="10" height="14" fill="#64748b" stroke="#18181b" strokeWidth="1.5" />
          <rect x="6" y="4" width="3" height="3" fill="#64748b" />
          <rect x="11" y="4" width="2" height="3" fill="#64748b" />
          <rect x="15" y="4" width="3" height="3" fill="#64748b" />
          <rect x="10" y="14" width="4" height="7" fill="#1e293b" />
        </svg>
      );
    case 'rps':
      return (
        <svg {...props}>
          <circle cx="7" cy="15" r="4" fill="#94a3b8" stroke="#18181b" strokeWidth="1.2" />
          <rect x="13" y="4" width="7" height="9" fill="#f8fafc" stroke="#18181b" strokeWidth="1.2" />
          <line x1="13" y1="15" x2="20" y2="20" stroke="#ef4444" strokeWidth="2" />
          <line x1="20" y1="15" x2="13" y2="20" stroke="#ef4444" strokeWidth="2" />
        </svg>
      );
    case 'reaction':
      return (
        <svg {...props}>
          <polygon points="13,2 6,13 11,13 9,22 18,10 13,10" fill="#facc15" stroke="#18181b" strokeWidth="1.2" />
        </svg>
      );
    case 'guess':
      return (
        <svg {...props}>
          <rect x="4" y="4" width="16" height="16" fill="#f59e0b" stroke="#18181b" strokeWidth="1.5" />
          <rect x="9" y="7" width="6" height="2" fill="#fff" />
          <rect x="13" y="9" width="2" height="3" fill="#fff" />
          <rect x="11" y="11" width="2" height="3" fill="#fff" />
          <rect x="11" y="16" width="2" height="2" fill="#fff" />
        </svg>
      );
    case 'colorswitch':
      return (
        <svg {...props}>
          <path d="M12 4 A8 8 0 0 1 20 12" stroke="#ef4444" strokeWidth="4" fill="none" />
          <path d="M20 12 A8 8 0 0 1 12 20" stroke="#facc15" strokeWidth="4" fill="none" />
          <path d="M12 20 A8 8 0 0 1 4 12" stroke="#38bdf8" strokeWidth="4" fill="none" />
          <path d="M4 12 A8 8 0 0 1 12 4" stroke="#a855f7" strokeWidth="4" fill="none" />
        </svg>
      );
    case 'spike':
      return (
        <svg {...props}>
          <polygon points="3,20 7,12 11,20" fill="#ef4444" />
          <polygon points="13,20 17,12 21,20" fill="#ef4444" />
          <circle cx="12" cy="8" r="4" fill="#38bdf8" stroke="#18181b" strokeWidth="1.2" />
        </svg>
      );
    case 'onebutton':
      return (
        <svg {...props}>
          <rect x="4" y="14" width="16" height="6" fill="#334155" stroke="#18181b" strokeWidth="1.5" />
          <rect x="6" y="8" width="12" height="6" fill="#ef4444" stroke="#18181b" strokeWidth="1.5" />
        </svg>
      );
    case 'timing':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="8" fill="#1e293b" stroke="#22c55e" strokeWidth="3" />
          <line x1="12" y1="12" x2="17" y2="7" stroke="#facc15" strokeWidth="2.5" />
        </svg>
      );
    case 'pac-dot-dash':
      return (
        <svg {...props}>
          <path d="M10 12 L17 7 A8 8 0 1 0 17 17 Z" fill="#facc15" stroke="#18181b" strokeWidth="1.2" />
          <circle cx="20" cy="12" r="2" fill="#ef4444" />
        </svg>
      );
    case 'dig-dugger':
      return (
        <svg {...props}>
          <rect x="2" y="4" width="20" height="5" fill="#38bdf8" />
          <rect x="2" y="9" width="20" height="12" fill="#b45309" />
          <rect x="8" y="11" width="8" height="8" fill="#f8fafc" stroke="#18181b" strokeWidth="1.2" />
          <rect x="9" y="12" width="6" height="3" fill="#38bdf8" />
        </svg>
      );
    case 'qbert-hop':
      return (
        <svg {...props}>
          <polygon points="12,3 20,8 12,13 4,8" fill="#facc15" stroke="#18181b" strokeWidth="1.2" />
          <polygon points="4,8 12,13 12,21 4,16" fill="#1d4ed8" stroke="#18181b" strokeWidth="1.2" />
          <polygon points="20,8 12,13 12,21 20,16" fill="#3b82f6" stroke="#18181b" strokeWidth="1.2" />
        </svg>
      );
    case 'paperboy-delivery':
      return (
        <svg {...props}>
          <rect x="4" y="6" width="16" height="12" fill="#f8fafc" stroke="#18181b" strokeWidth="1.5" />
          <rect x="6" y="8" width="5" height="5" fill="#ef4444" />
          <rect x="13" y="9" width="5" height="2" fill="#334155" />
          <rect x="13" y="13" width="5" height="2" fill="#334155" />
        </svg>
      );
    case 'lode-runner':
      return (
        <svg {...props}>
          <rect x="2" y="16" width="20" height="5" fill="#b45309" />
          <rect x="15" y="4" width="2" height="12" fill="#38bdf8" />
          <rect x="19" y="4" width="2" height="12" fill="#38bdf8" />
          <rect x="5" y="11" width="6" height="5" fill="#facc15" stroke="#18181b" strokeWidth="1" />
        </svg>
      );
    case 'boulder-dash':
      return (
        <svg {...props}>
          <circle cx="9" cy="10" r="5" fill="#94a3b8" stroke="#18181b" strokeWidth="1.2" />
          <polygon points="16,10 21,15 16,20 11,15" fill="#38bdf8" stroke="#18181b" strokeWidth="1.2" />
        </svg>
      );
    case 'centipede-blaster':
      return (
        <svg {...props}>
          <circle cx="6" cy="12" r="3.5" fill="#22c55e" stroke="#18181b" strokeWidth="1" />
          <circle cx="12" cy="10" r="3.5" fill="#4ade80" stroke="#18181b" strokeWidth="1" />
          <circle cx="18" cy="12" r="3.5" fill="#ef4444" stroke="#18181b" strokeWidth="1" />
        </svg>
      );
    case 'lunar-lander':
      return (
        <svg {...props}>
          <rect x="8" y="6" width="8" height="7" fill="#e2e8f0" stroke="#18181b" strokeWidth="1.2" />
          <rect x="7" y="13" width="10" height="3" fill="#f59e0b" />
          <line x1="8" y1="16" x2="5" y2="20" stroke="#cbd5e1" strokeWidth="2" />
          <line x1="16" y1="16" x2="19" y2="20" stroke="#cbd5e1" strokeWidth="2" />
          <polygon points="10,16 14,16 12,21" fill="#f97316" />
        </svg>
      );
    case 'joust-knights':
      return (
        <svg {...props}>
          <rect x="6" y="7" width="8" height="8" fill="#facc15" stroke="#18181b" strokeWidth="1.2" />
          <rect x="13" y="10" width="9" height="2.5" fill="#e2e8f0" stroke="#18181b" strokeWidth="0.8" />
          <rect x="5" y="15" width="10" height="4" fill="#f8fafc" />
        </svg>
      );
    case 'word-scramble':
      return (
        <svg {...props}>
          <rect x="3" y="4" width="8" height="8" fill="#38bdf8" stroke="#18181b" strokeWidth="1.2" />
          <rect x="13" y="4" width="8" height="8" fill="#facc15" stroke="#18181b" strokeWidth="1.2" />
          <rect x="8" y="13" width="8" height="8" fill="#4ade80" stroke="#18181b" strokeWidth="1.2" />
        </svg>
      );
    case 'word-search':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="13" height="13" fill="#f8fafc" stroke="#18181b" strokeWidth="1.2" />
          <circle cx="13" cy="13" r="5" fill="#bae6fd" stroke="#18181b" strokeWidth="1.5" />
          <line x1="17" y1="17" x2="21" y2="21" stroke="#78350f" strokeWidth="2.5" />
        </svg>
      );
    case 'hangman-arcade':
      return (
        <svg {...props}>
          <line x1="5" y1="20" x2="15" y2="20" stroke="#94a3b8" strokeWidth="2" />
          <line x1="8" y1="20" x2="8" y2="4" stroke="#94a3b8" strokeWidth="2" />
          <line x1="8" y1="4" x2="16" y2="4" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="16" cy="9" r="3" stroke="#ef4444" strokeWidth="2" fill="none" />
          <line x1="16" y1="12" x2="16" y2="17" stroke="#38bdf8" strokeWidth="2" />
        </svg>
      );
    case 'mastermind-code':
      return (
        <svg {...props}>
          <rect x="3" y="7" width="18" height="10" fill="#1e293b" stroke="#18181b" strokeWidth="1.5" />
          <circle cx="6.5" cy="12" r="2" fill="#ef4444" />
          <circle cx="10" cy="12" r="2" fill="#facc15" />
          <circle cx="13.5" cy="12" r="2" fill="#38bdf8" />
          <circle cx="17" cy="12" r="2" fill="#22c55e" />
        </svg>
      );
    case 'nonogram-picross':
      return (
        <svg {...props}>
          <rect x="3" y="3" width="18" height="18" fill="#f8fafc" stroke="#18181b" strokeWidth="1.5" />
          <rect x="5" y="5" width="6" height="6" fill="#1e293b" />
          <rect x="13" y="5" width="6" height="6" fill="#1e293b" />
          <rect x="9" y="13" width="6" height="6" fill="#3b82f6" />
        </svg>
      );
    case 'hexa-merge':
      return (
        <svg {...props}>
          <polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="#f97316" stroke="#18181b" strokeWidth="1.5" />
          <rect x="9" y="9" width="6" height="6" fill="#fef08a" />
        </svg>
      );
    case 'match-3-gems':
      return (
        <svg {...props}>
          <polygon points="7,4 11,8 7,12 3,8" fill="#ef4444" stroke="#18181b" strokeWidth="1" />
          <polygon points="17,4 21,8 17,12 13,8" fill="#38bdf8" stroke="#18181b" strokeWidth="1" />
          <polygon points="12,12 16,16 12,20 8,16" fill="#facc15" stroke="#18181b" strokeWidth="1" />
        </svg>
      );
    case 'sokoban-crate':
      return (
        <svg {...props}>
          <rect x="4" y="4" width="16" height="16" fill="#d97706" stroke="#18181b" strokeWidth="1.5" />
          <line x1="6" y1="6" x2="18" y2="18" stroke="#78350f" strokeWidth="2" />
          <line x1="18" y1="6" x2="6" y2="18" stroke="#78350f" strokeWidth="2" />
        </svg>
      );
    case 'memory-sequence':
      return (
        <svg {...props}>
          <rect x="4" y="4" width="7" height="7" fill="#ef4444" stroke="#18181b" />
          <rect x="13" y="4" width="7" height="7" fill="#22c55e" stroke="#18181b" />
          <rect x="4" y="13" width="7" height="7" fill="#38bdf8" stroke="#18181b" />
          <rect x="13" y="13" width="7" height="7" fill="#facc15" stroke="#18181b" />
        </svg>
      );
    case 'odd-one-out':
      return (
        <svg {...props}>
          <rect x="4" y="4" width="7" height="7" fill="#38bdf8" stroke="#18181b" />
          <rect x="13" y="4" width="7" height="7" fill="#38bdf8" stroke="#18181b" />
          <rect x="4" y="13" width="7" height="7" fill="#38bdf8" stroke="#18181b" />
          <rect x="13" y="13" width="7" height="7" fill="#f43f5e" stroke="#18181b" />
        </svg>
      );
    case 'quick-sort':
      return (
        <svg {...props}>
          <rect x="3" y="15" width="4" height="6" fill="#38bdf8" />
          <rect x="8" y="11" width="4" height="10" fill="#22c55e" />
          <rect x="13" y="7" width="4" height="14" fill="#facc15" />
          <rect x="18" y="4" width="4" height="17" fill="#ef4444" />
        </svg>
      );
    case 'tower-of-hanoi':
      return (
        <svg {...props}>
          <rect x="11" y="4" width="2" height="15" fill="#94a3b8" />
          <rect x="4" y="16" width="16" height="4" fill="#ef4444" stroke="#18181b" strokeWidth="1" />
          <rect x="6" y="12" width="12" height="4" fill="#facc15" stroke="#18181b" strokeWidth="1" />
          <rect x="8" y="8" width="8" height="4" fill="#38bdf8" stroke="#18181b" strokeWidth="1" />
        </svg>
      );
    case 'brick-dropper-1010':
      return (
        <svg {...props}>
          <rect x="4" y="4" width="16" height="16" fill="#0f172a" stroke="#334155" strokeWidth="1.5" />
          <rect x="6" y="6" width="5" height="5" fill="#38bdf8" />
          <rect x="12" y="6" width="5" height="5" fill="#38bdf8" />
          <rect x="6" y="12" width="5" height="5" fill="#facc15" />
        </svg>
      );
    case 'helix-bounce':
      return (
        <svg {...props}>
          <rect x="10" y="3" width="4" height="18" fill="#64748b" />
          <ellipse cx="12" cy="15" rx="8" ry="3" fill="#38bdf8" stroke="#18181b" strokeWidth="1" />
          <circle cx="15" cy="9" r="3" fill="#f43f5e" stroke="#18181b" strokeWidth="1" />
        </svg>
      );
    case 'crossy-hop':
      return (
        <svg {...props}>
          <rect x="2" y="4" width="20" height="16" fill="#334155" stroke="#18181b" strokeWidth="1.5" />
          <rect x="2" y="11" width="20" height="2" fill="#facc15" />
          <rect x="9" y="8" width="6" height="6" fill="#facc15" stroke="#18181b" strokeWidth="1" />
        </svg>
      );
    case 'tap-dash':
      return (
        <svg {...props}>
          <rect x="2" y="16" width="20" height="4" fill="#ec4899" />
          <rect x="6" y="7" width="8" height="9" fill="#38bdf8" stroke="#18181b" strokeWidth="1.2" />
          <polygon points="15,16 18,10 21,16" fill="#ef4444" />
        </svg>
      );
    case 'gravity-flip':
      return (
        <svg {...props}>
          <rect x="2" y="3" width="20" height="3" fill="#38bdf8" />
          <rect x="2" y="18" width="20" height="3" fill="#f43f5e" />
          <polygon points="12,6 16,11 8,11" fill="#facc15" />
          <polygon points="12,18 16,13 8,13" fill="#4ade80" />
        </svg>
      );
    case 'orbit-dodge':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="8" fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="3 2" />
          <circle cx="12" cy="12" r="4" fill="#f97316" />
          <circle cx="19" cy="9" r="2" fill="#facc15" />
        </svg>
      );
    case 'cannon-blast':
      return (
        <svg {...props}>
          <rect x="4" y="10" width="13" height="6" transform="rotate(-25 10 13)" fill="#1e293b" stroke="#f59e0b" strokeWidth="1" />
          <circle cx="8" cy="17" r="4" fill="#78350f" />
          <circle cx="19" cy="7" r="2.5" fill="#ef4444" />
        </svg>
      );
    case 'laser-reflect':
      return (
        <svg {...props}>
          <line x1="4" y1="7" x2="15" y2="7" stroke="#f43f5e" strokeWidth="2.5" />
          <line x1="15" y1="7" x2="15" y2="19" stroke="#f43f5e" strokeWidth="2.5" />
          <line x1="11" y1="11" x2="19" y2="3" stroke="#e0f2fe" strokeWidth="3" />
        </svg>
      );
    case 'rope-swing':
      return (
        <svg {...props}>
          <circle cx="16" cy="5" r="2.5" fill="#facc15" />
          <line x1="16" y1="5" x2="9" y2="15" stroke="#fef08a" strokeWidth="2" />
          <rect x="6" y="13" width="6" height="6" fill="#1e293b" stroke="#ef4444" strokeWidth="1.2" />
        </svg>
      );
    case 'beat-boxer':
      return (
        <svg {...props}>
          <circle cx="12" cy="11" r="7" fill="#ef4444" stroke="#18181b" strokeWidth="1.5" />
          <rect x="8" y="16" width="8" height="4" fill="#f8fafc" stroke="#18181b" strokeWidth="1.2" />
        </svg>
      );
    case 'zen-sand-pop':
      return (
        <svg {...props}>
          <rect x="2" y="4" width="20" height="16" fill="#fef3c7" stroke="#18181b" strokeWidth="1.5" />
          <circle cx="9" cy="11" r="4" fill="#38bdf8" />
          <circle cx="16" cy="14" r="3" fill="#f472b6" />
        </svg>
      );
    case 'dino-no-internet':
      return (
        <svg {...props}>
          <rect x="11" y="4" width="8" height="6" fill="#4ade80" stroke="#18181b" strokeWidth="1" />
          <rect x="15" y="5" width="2" height="2" fill="#18181b" />
          <rect x="6" y="10" width="9" height="7" fill="#22c55e" stroke="#18181b" strokeWidth="1" />
          <rect x="7" y="17" width="3" height="4" fill="#16a34a" />
          <rect x="12" y="17" width="3" height="4" fill="#16a34a" />
          <rect x="18" y="14" width="2" height="7" fill="#15803d" />
        </svg>
      );
    case 'super-plumber-bros':
      return (
        <svg {...props}>
          <rect x="5" y="5" width="14" height="5" fill="#ef4444" stroke="#18181b" strokeWidth="1.2" />
          <rect x="6" y="10" width="12" height="6" fill="#fed7aa" stroke="#18181b" strokeWidth="1.2" />
          <rect x="10" y="13" width="6" height="2" fill="#78350f" />
          <rect x="6" y="16" width="12" height="5" fill="#2563eb" stroke="#18181b" strokeWidth="1.2" />
        </svg>
      );
    case 'speed-hedgehog':
      return (
        <svg {...props}>
          <circle cx="11" cy="12" r="7" fill="#2563eb" stroke="#18181b" strokeWidth="1.5" />
          <polygon points="4,9 1,6 6,12" fill="#2563eb" />
          <circle cx="19" cy="12" r="3" fill="none" stroke="#facc15" strokeWidth="2" />
        </svg>
      );
    case 'metal-commando':
      return (
        <svg {...props}>
          <rect x="5" y="5" width="12" height="6" fill="#15803d" stroke="#18181b" strokeWidth="1.2" />
          <rect x="6" y="11" width="10" height="5" fill="#fed7aa" stroke="#18181b" strokeWidth="1.2" />
          <rect x="12" y="16" width="9" height="3" fill="#334155" stroke="#18181b" strokeWidth="1" />
        </svg>
      );
    case 'nokia-bounce':
      return (
        <svg {...props} viewBox="0 0 24 24">
          <rect x="2" y="19" width="20" height="3" fill="#475569" />
          <rect x="2" y="19" width="20" height="1" fill="#94a3b8" />
          <rect x="16" y="4" width="3" height="15" fill="#d97706" />
          <rect x="16" y="7" width="3" height="8" fill="#fbbf24" />
          <rect x="17" y="8" width="1" height="6" fill="#fef3c7" />
          <rect x="6" y="16" width="2" height="3" fill="#334155" />
          <rect x="6" y="15" width="2" height="1" fill="#64748b" />
          <rect x="7" y="7" width="7" height="7" fill="#dc2626" />
          <rect x="8" y="6" width="5" height="9" fill="#ef4444" />
          <rect x="6" y="8" width="9" height="5" fill="#ef4444" />
          <rect x="8" y="8" width="2" height="2" fill="#fecaca" />
          <rect x="9" y="12" width="3" height="1" fill="#991b1b" />
        </svg>
      );

    case 'space-impact':
      return (
        <svg {...props} viewBox="0 0 24 24">
          <rect x="2" y="10" width="5" height="4" fill="#38bdf8" />
          <rect x="3" y="8" width="4" height="2" fill="#0284c7" />
          <rect x="3" y="14" width="4" height="2" fill="#0284c7" />
          <rect x="7" y="11" width="3" height="2" fill="#bae6fd" />
          <rect x="11" y="11" width="3" height="2" fill="#fde047" />
          <rect x="15" y="7" width="6" height="6" fill="#a855f7" />
          <rect x="16" y="5" width="4" height="2" fill="#c084fc" />
          <rect x="16" y="13" width="4" height="2" fill="#7e22ce" />
          <rect x="16" y="9" width="2" height="2" fill="#fef08a" />
          <rect x="19" y="9" width="2" height="2" fill="#fef08a" />
          <rect x="15" y="15" width="2" height="2" fill="#f43f5e" />
          <rect x="19" y="15" width="2" height="2" fill="#f43f5e" />
        </svg>
      );

    case 'ski-free':
      return (
        <svg {...props} viewBox="0 0 24 24">
          <rect x="16" y="4" width="4" height="4" fill="#15803d" />
          <rect x="15" y="8" width="6" height="4" fill="#16a34a" />
          <rect x="14" y="12" width="8" height="3" fill="#166534" />
          <rect x="17" y="15" width="2" height="3" fill="#78350f" />
          <rect x="6" y="4" width="5" height="3" fill="#ef4444" />
          <rect x="7" y="7" width="3" height="3" fill="#fde68a" />
          <rect x="6" y="10" width="5" height="5" fill="#2563eb" />
          <rect x="5" y="11" width="1" height="4" fill="#64748b" />
          <rect x="11" y="11" width="1" height="4" fill="#64748b" />
          <rect x="4" y="16" width="5" height="2" fill="#0f172a" />
          <rect x="9" y="17" width="5" height="2" fill="#0f172a" />
          <rect x="3" y="19" width="3" height="1" fill="#94a3b8" />
          <rect x="8" y="20" width="3" height="1" fill="#94a3b8" />
        </svg>
      );

    case 'dr-pixel':
      return (
        <svg {...props} viewBox="0 0 24 24">
          <rect x="6" y="4" width="6" height="5" fill="#ef4444" />
          <rect x="12" y="4" width="6" height="5" fill="#3b82f6" />
          <rect x="7" y="5" width="2" height="2" fill="#fecaca" />
          <rect x="13" y="5" width="2" height="2" fill="#bfdbfe" />
          <rect x="4" y="13" width="6" height="6" fill="#eab308" />
          <rect x="5" y="15" width="1" height="1" fill="#0f172a" />
          <rect x="8" y="15" width="1" height="1" fill="#0f172a" />
          <rect x="5" y="17" width="4" height="1" fill="#713f12" />
          <rect x="14" y="13" width="6" height="6" fill="#ef4444" />
          <rect x="15" y="15" width="1" height="1" fill="#0f172a" />
          <rect x="18" y="15" width="1" height="1" fill="#0f172a" />
          <rect x="15" y="17" width="4" height="1" fill="#7f1d1d" />
          <rect x="10" y="10" width="4" height="2" fill="#94a3b8" />
        </svg>
      );

    case 'road-rash':
      return (
        <svg {...props} viewBox="0 0 24 24">
          <rect x="4" y="18" width="16" height="3" fill="#334155" />
          <rect x="11" y="19" width="2" height="1" fill="#facc15" />
          <rect x="9" y="13" width="6" height="7" fill="#1e293b" />
          <rect x="8" y="9" width="8" height="5" fill="#dc2626" />
          <rect x="10" y="10" width="4" height="2" fill="#fde047" />
          <rect x="7" y="8" width="3" height="2" fill="#475569" />
          <rect x="14" y="8" width="3" height="2" fill="#475569" />
          <rect x="10" y="3" width="4" height="4" fill="#f8fafc" />
          <rect x="10" y="5" width="4" height="2" fill="#0f172a" />
          <rect x="9" y="7" width="6" height="3" fill="#0f172a" />
        </svg>
      );

    default:
      return null;
  }
}
