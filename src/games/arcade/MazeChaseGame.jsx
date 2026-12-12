import React, { useEffect, useRef } from 'react';
import { sound } from '../../utils/sound';
import { useSwipe } from '../../utils/useSwipe';
import { startNormalizedLoop } from '../../utils/gameLoop';
import { diffMult } from '../../utils/difficulty';

// Arcade-accurate 28×31 maze. # wall · . dot · o energizer · - ghost-house door · space empty
const MAZE = [
  '############################',
  '#............##............#',
  '#.####.#####.##.#####.####.#',
  '#o####.#####.##.#####.####o#',
  '#.####.#####.##.#####.####.#',
  '#..........................#',
  '#.####.##.########.##.####.#',
  '#.####.##.########.##.####.#',
  '#......##....##....##......#',
  '######.##### ## #####.######',
  '     #.##### ## #####.#     ',
  '     #.##          ##.#     ',
  '     #.## ###--### ##.#     ',
  '######.## #      # ##.######',
  '      .   #      #   .      ',
  '######.## #      # ##.######',
  '     #.## ######## ##.#     ',
  '     #.##          ##.#     ',
  '     #.## ######## ##.#     ',
  '######.## ######## ##.######',
  '#............##............#',
  '#.####.#####.##.#####.####.#',
  '#.####.#####.##.#####.####.#',
  '#o..##.......  .......##..o#',
  '###.##.##.########.##.##.###',
  '###.##.##.########.##.##.###',
  '#......##....##....##......#',
  '#.##########.##.##########.#',
  '#.##########.##.##########.#',
  '#..........................#',
  '############################',
];

const COLS = 28;
const ROWS = 31;
const T = 18;
const W = COLS * T;
const H = ROWS * T;
const TUNNEL_ROW = 14;
const MAX_SPEED = 2.84; // px per 60fps frame at "100%" (≈ 9.5 tiles/s like the arcade)

const DIRS = { up: { x: 0, y: -1 }, left: { x: -1, y: 0 }, down: { x: 0, y: 1 }, right: { x: 1, y: 0 } };
const DIR_ORDER = ['up', 'left', 'down', 'right']; // arcade tie-break order
const opposite = (d) => ({ up: 'down', down: 'up', left: 'right', right: 'left' }[d]);

const GHOSTS = [
  { name: 'blinky', color: '#ef4444', scatter: { x: 25, y: -3 }, home: { x: 14 * T, y: 14.5 * T }, dots: [0, 0, 0] },
  { name: 'pinky', color: '#f9a8d4', scatter: { x: 2, y: -3 }, home: { x: 14 * T, y: 14.5 * T }, dots: [0, 0, 0] },
  { name: 'inky', color: '#22d3ee', scatter: { x: 27, y: 34 }, home: { x: 12 * T, y: 14.5 * T }, dots: [30, 0, 0] },
  { name: 'clyde', color: '#fb923c', scatter: { x: 0, y: 34 }, home: { x: 16 * T, y: 14.5 * T }, dots: [60, 50, 0] },
];

const FRUITS = [
  { name: 'cherry', pts: 100, color: '#ef4444' },
  { name: 'strawberry', pts: 300, color: '#f43f5e' },
  { name: 'orange', pts: 500, color: '#fb923c' },
  { name: 'orange', pts: 500, color: '#fb923c' },
  { name: 'apple', pts: 700, color: '#dc2626' },
  { name: 'apple', pts: 700, color: '#dc2626' },
  { name: 'melon', pts: 1000, color: '#4ade80' },
  { name: 'melon', pts: 1000, color: '#4ade80' },
  { name: 'galaxian', pts: 2000, color: '#facc15' },
  { name: 'galaxian', pts: 2000, color: '#facc15' },
  { name: 'bell', pts: 3000, color: '#fde047' },
  { name: 'bell', pts: 3000, color: '#fde047' },
  { name: 'key', pts: 5000, color: '#93c5fd' },
];
const FRIGHT_SECS = [6, 5, 4, 3, 2, 5, 2, 2, 1, 5, 2, 1, 1, 3, 1, 1, 0, 1];

function modeSchedule(level) {
  if (level === 1) return [7, 20, 7, 20, 5, 20, 5, Infinity];
  if (level <= 4) return [7, 20, 7, 20, 5, 1033, 1 / 60, Infinity];
  return [5, 20, 5, 20, 5, 1037, 1 / 60, Infinity];
}

function speeds(level, dm) {
  const lv = level === 1 ? 0 : level <= 4 ? 1 : 2;
  const s = (p) => p * MAX_SPEED;
  return {
    pac: s([0.8, 0.9, 1][lv]) * (0.92 + 0.08 * dm),
    pacFright: s([0.9, 0.95, 1][lv]),
    ghost: s([0.75, 0.85, 0.95][lv]) * dm,
    ghostFright: s([0.5, 0.55, 0.6][lv]),
    tunnel: s([0.4, 0.45, 0.5][lv]),
    elroy1: s([0.8, 0.9, 1][lv]) * dm,
    elroy2: s([0.85, 0.95, 1.05][lv]) * dm,
    eyes: s(1.6),
  };
}

const tileOf = (a) => ({ x: Math.floor(a.x / T), y: Math.floor(a.y / T) });
const centerOf = (tx, ty) => ({ x: tx * T + T / 2, y: ty * T + T / 2 });

function freshMap() {
  return MAZE.map((row) => row.split(''));
}

function countDots(map) {
  let n = 0;
  map.forEach((r) => r.forEach((c) => { if (c === '.' || c === 'o') n++; }));
  return n;
}

export function MazeChaseGame({ setScore, paused, onGameOver, setHudInfo, difficulty = 'normal' }) {
  const dm = diffMult(difficulty);
  const canvasRef = useRef(null);
  const stateRef = useRef(null);

  const resetActors = (st) => {
    st.pac = { x: 13.5 * T + T / 2 - T / 2, y: 23.5 * T, dir: 'left', next: 'left', mouth: 0 };
    st.pac.x = 14 * T; // between tiles 13 and 14 like the arcade; snaps to 13 on first move
    st.ghosts = GHOSTS.map((g, i) => ({
      ...g,
      x: i === 0 ? 14 * T : g.home.x,
      y: i === 0 ? 11.5 * T : g.home.y,
      dir: i === 0 ? 'left' : i === 2 ? 'up' : 'down',
      state: i === 0 ? 'active' : 'house', // house | leaving | active | eyes
      frightened: false,
      exitStep: 0,
      bob: i * 0.7,
    }));
    st.frightTimer = 0;
    st.modeIdx = 0;
    st.modeTimer = 0;
    st.dotTimer = 0;
    st.ghostCombo = 0;
  };

  if (!stateRef.current) {
    const map = freshMap();
    const st = {
      map,
      dotsTotal: countDots(map),
      dotsEaten: 0,
      dotsSinceDeath: null, // global counter used after losing a life
      level: 1,
      lives: 3,
      score: 0,
      extraGiven: false,
      fruit: null,
      fruitsSpawned: 0,
      phase: 'ready', // ready | play | dying | clear | eat
      phaseTimer: 130,
      popups: [],
      flash: 0,
      ended: false,
    };
    resetActors(st);
    stateRef.current = st;
  }

  const steer = (dx, dy) => {
    const d = dx === 1 ? 'right' : dx === -1 ? 'left' : dy === 1 ? 'down' : 'up';
    stateRef.current.pac.next = d;
  };
  const swipe = useSwipe((dx, dy) => { if (!paused) steer(dx, dy); });

  useEffect(() => {
    setHudInfo({ lives: 3, level: 1 });
  }, [setHudInfo]);

  useEffect(() => {
    const onKey = (e) => {
      if (paused) return;
      const m = {
        ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
        ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
        ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
        ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
      };
      if (m[e.key]) {
        e.preventDefault();
        steer(m[e.key][0], m[e.key][1]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');

    const cellAt = (map, tx, ty) => {
      if (ty === TUNNEL_ROW && (tx < 0 || tx >= COLS)) return ' ';
      if (ty < 0 || ty >= ROWS || tx < 0 || tx >= COLS) return '#';
      return map[ty][tx];
    };
    const open = (map, tx, ty, door = false) => {
      const c = cellAt(map, tx, ty);
      return c !== '#' && (door || c !== '-');
    };

    // Move an actor along the grid. decide(tx, ty) is called at each tile centre.
    const step = (a, dist, decide, map) => {
      let guard = 0;
      while (dist > 0.0001 && guard++ < 8) {
        const t = tileOf(a);
        const c = centerOf(t.x, t.y);
        const d = DIRS[a.dir];
        const toCenter = (c.x - a.x) * d.x + (c.y - a.y) * d.y; // distance ahead to the centre
        if (toCenter >= 0 && toCenter <= dist) {
          a.x = c.x; a.y = c.y;
          dist -= toCenter;
          decide(t.x, t.y);
          const nd = DIRS[a.dir];
          if (!a.stopped && !open(map, t.x + nd.x, t.y + nd.y, a.isGhost && (a.state === 'eyes' || a.state === 'leaving'))) {
            if (!a.isGhost) { a.stopped = true; return; }
          }
          if (a.stopped) return;
          // move a hair past the centre so we don't re-decide on the same tile
          const mv = Math.min(dist, 0.01);
          a.x += nd.x * mv; a.y += nd.y * mv; dist -= mv;
        } else {
          const mv = toCenter > 0 ? Math.min(dist, toCenter - 0.0001 > 0 ? dist : dist) : dist;
          a.x += d.x * mv; a.y += d.y * mv; dist -= mv;
        }
        if (a.x < -T / 2) a.x += W + T;
        if (a.x > W + T / 2) a.x -= W + T;
      }
    };

    const ghostTarget = (st, g) => {
      const p = tileOf(st.pac);
      const pd = DIRS[st.pac.dir];
      const mode = st.modeIdx % 2 === 0 ? 'scatter' : 'chase';
      if (g.name === 'blinky' && st.elroy > 0) return p; // Cruise Elroy keeps chasing
      if (mode === 'scatter') return g.scatter;
      if (g.name === 'blinky') return p;
      if (g.name === 'pinky') {
        // 4 tiles ahead (with the original "up" overflow bug: also 4 tiles left)
        return { x: p.x + pd.x * 4 - (st.pac.dir === 'up' ? 4 : 0), y: p.y + pd.y * 4 };
      }
      if (g.name === 'inky') {
        const b = tileOf(st.ghosts[0]);
        const ax = p.x + pd.x * 2 - (st.pac.dir === 'up' ? 2 : 0);
        const ay = p.y + pd.y * 2;
        return { x: ax + (ax - b.x), y: ay + (ay - b.y) };
      }
      // clyde: chase when far, retreat to his corner when within 8 tiles
      const gt = tileOf(g);
      return Math.hypot(gt.x - p.x, gt.y - p.y) > 8 ? p : g.scatter;
    };

    const chooseGhostDir = (st, g, tx, ty) => {
      const back = opposite(g.dir);
      const options = DIR_ORDER.filter((d) => d !== back && open(st.map, tx + DIRS[d].x, ty + DIRS[d].y, g.state === 'eyes'));
      if (!options.length) { g.dir = back; return; }
      if (g.frightened && g.state === 'active') {
        g.dir = options[Math.floor(Math.random() * options.length)];
        return;
      }
      const target = g.state === 'eyes' ? { x: 13, y: 11 } : ghostTarget(st, g);
      let best = options[0];
      let bestD = Infinity;
      for (const d of options) {
        const nx = tx + DIRS[d].x;
        const ny = ty + DIRS[d].y;
        const dd = (nx - target.x) ** 2 + (ny - target.y) ** 2;
        if (dd < bestD) { bestD = dd; best = d; }
      }
      g.dir = best;
    };

    const moveTo = (g, tx, ty, dist) => {
      const dx = tx - g.x;
      const dy = ty - g.y;
      const len = Math.hypot(dx, dy);
      if (len <= dist) { g.x = tx; g.y = ty; return true; }
      g.x += (dx / len) * dist; g.y += (dy / len) * dist;
      return false;
    };

    const releaseIdx = (st) => st.ghosts.findIndex((g) => g.state === 'house');

    const loseLife = (st) => {
      st.phase = 'dying';
      st.phaseTimer = 110;
      sound.play('hit');
    };

    const nextLevel = (st) => {
      st.level += 1;
      st.map = freshMap();
      st.dotsEaten = 0;
      st.dotsSinceDeath = null;
      st.fruit = null;
      st.fruitsSpawned = 0;
      resetActors(st);
      st.phase = 'ready';
      st.phaseTimer = 110;
      setHudInfo({ lives: st.lives, level: st.level });
      sound.play('levelUp');
    };

    const addScore = (st, pts) => {
      st.score += pts;
      if (!st.extraGiven && st.score >= 10000) {
        st.extraGiven = true;
        st.lives += 1;
        setHudInfo({ lives: st.lives, level: st.level });
        st.popups.push({ x: W / 2, y: 17.5 * T, text: '1UP!', life: 80 });
        sound.play('powerUp');
      }
      setScore(st.score);
    };

    // ---------- drawing ----------
    const wallCanvas = document.createElement('canvas');
    wallCanvas.width = W;
    wallCanvas.height = H;
    const drawWalls = (color) => {
      const w = wallCanvas.getContext('2d');
      w.clearRect(0, 0, W, H);
      w.strokeStyle = color;
      w.lineWidth = 2;
      const isWall = (x, y) => y >= 0 && y < ROWS && x >= 0 && x < COLS && MAZE[y][x] === '#';
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          if (!isWall(x, y)) continue;
          const px = x * T;
          const py = y * T;
          const inset = 5;
          w.beginPath();
          if (!isWall(x, y - 1) && y > 0) { w.moveTo(px, py + inset); w.lineTo(px + T, py + inset); }
          if (!isWall(x, y + 1) && y < ROWS - 1) { w.moveTo(px, py + T - inset); w.lineTo(px + T, py + T - inset); }
          if (!isWall(x - 1, y) && x > 0) { w.moveTo(px + inset, py); w.lineTo(px + inset, py + T); }
          if (!isWall(x + 1, y) && x < COLS - 1) { w.moveTo(px + T - inset, py); w.lineTo(px + T - inset, py + T); }
          w.stroke();
        }
      }
      // ghost-house door
      w.fillStyle = '#f9a8d4';
      w.fillRect(13 * T, 12 * T + T / 2 - 2, 2 * T, 4);
    };
    drawWalls('#2563eb');
    let wallColor = '#2563eb';

    const drawPac = (p, mouthOverride) => {
      const ang = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[p.dir];
      const open = mouthOverride ?? (Math.abs(Math.sin(p.mouth)) * 0.38 + 0.02) * Math.PI;
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.arc(p.x, p.y, T * 0.62, ang + open, ang + Math.PI * 2 - open);
      ctx.closePath();
      ctx.fill();
    };

    const drawGhost = (g, st, t) => {
      const r = T * 0.62;
      const x = g.x;
      const y = g.y;
      if (g.state !== 'eyes') {
        let body = g.color;
        if (g.frightened && g.state === 'active') {
          const flashing = st.frightTimer < 120 && Math.floor(st.frightTimer / 12) % 2 === 0;
          body = flashing ? '#f8fafc' : '#1d4ed8';
        }
        ctx.fillStyle = body;
        ctx.beginPath();
        ctx.arc(x, y - 1, r, Math.PI, 0);
        ctx.lineTo(x + r, y + r);
        const wave = Math.floor(t / 8) % 2;
        for (let i = 0; i < 4; i++) {
          const sx = x + r - (i + 0.5) * (r / 2);
          ctx.lineTo(sx, y + r - (i % 2 === wave ? 4 : 0));
        }
        ctx.lineTo(x - r, y + r);
        ctx.closePath();
        ctx.fill();
        if (g.frightened && g.state === 'active') {
          ctx.fillStyle = body === '#f8fafc' ? '#ef4444' : '#fde68a';
          ctx.fillRect(x - 5, y - 4, 3, 3);
          ctx.fillRect(x + 2, y - 4, 3, 3);
          ctx.fillRect(x - 6, y + 4, 12, 2);
          return;
        }
      }
      const d = DIRS[g.dir];
      [-4.5, 4.5].forEach((ox) => {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(x + ox, y - 3, 3.6, 4.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1e3a8a';
        ctx.beginPath();
        ctx.arc(x + ox + d.x * 1.8, y - 3 + d.y * 2, 2, 0, Math.PI * 2);
        ctx.fill();
      });
    };

    const drawFruit = (f) => {
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.x - 3, f.y + 2, 5, 0, Math.PI * 2);
      ctx.arc(f.x + 4, f.y + 3, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(f.x - 3, f.y - 2);
      ctx.lineTo(f.x + 2, f.y - 9);
      ctx.lineTo(f.x + 4, f.y - 1);
      ctx.stroke();
    };

    let tick = 0;

    return startNormalizedLoop((dt) => {
      const st = stateRef.current;
      if (st.ended) return;
      tick += dt;

      if (!paused) {
        const sp = speeds(st.level, dm);

        if (st.phase === 'ready') {
          st.phaseTimer -= dt;
          if (st.phaseTimer <= 0) st.phase = 'play';
        } else if (st.phase === 'eat') {
          st.phaseTimer -= dt;
          if (st.phaseTimer <= 0) st.phase = 'play';
        } else if (st.phase === 'dying') {
          st.phaseTimer -= dt;
          if (st.phaseTimer <= 0) {
            st.lives -= 1;
            setHudInfo({ lives: st.lives, level: st.level });
            if (st.lives <= 0) {
              st.ended = true;
              onGameOver(st.score, `Caught on level ${st.level}! ${st.dotsEaten} dots eaten this maze.`);
              return;
            }
            resetActors(st);
            st.dotsSinceDeath = 0;
            st.phase = 'ready';
            st.phaseTimer = 110;
          }
        } else if (st.phase === 'clear') {
          st.phaseTimer -= dt;
          wallColor = Math.floor(st.phaseTimer / 14) % 2 === 0 ? '#f8fafc' : '#2563eb';
          drawWalls(wallColor);
          if (st.phaseTimer <= 0) {
            wallColor = '#2563eb';
            drawWalls(wallColor);
            nextLevel(st);
          }
        } else if (st.phase === 'play') {
          // --- scatter / chase schedule (paused while frightened) ---
          if (st.frightTimer > 0) {
            st.frightTimer -= dt;
            if (st.frightTimer <= 0) st.ghosts.forEach((g) => { g.frightened = false; });
          } else {
            st.modeTimer += dt / 60;
            const sched = modeSchedule(st.level);
            if (st.modeTimer >= sched[Math.min(st.modeIdx, sched.length - 1)]) {
              st.modeTimer = 0;
              st.modeIdx = Math.min(st.modeIdx + 1, sched.length - 1);
              st.ghosts.forEach((g) => { if (g.state === 'active') g.reverse = true; });
            }
          }

          // --- Pac-Man ---
          const pac = st.pac;
          if (pac.next === opposite(pac.dir)) { pac.dir = pac.next; pac.stopped = false; }
          // pre-turn: accept a perpendicular turn a few pixels before the tile centre
          const pt = tileOf(pac);
          const pc = centerOf(pt.x, pt.y);
          if (pac.next !== pac.dir && Math.hypot(pac.x - pc.x, pac.y - pc.y) < 3.5) {
            const nd = DIRS[pac.next];
            if (open(st.map, pt.x + nd.x, pt.y + nd.y)) {
              pac.x = pc.x; pac.y = pc.y; pac.dir = pac.next; pac.stopped = false;
            }
          }
          if (pac.stopped) {
            const nd = DIRS[pac.next];
            if (open(st.map, pt.x + nd.x, pt.y + nd.y)) { pac.dir = pac.next; pac.stopped = false; }
          }
          const pacSpeed = (st.frightTimer > 0 ? sp.pacFright : sp.pac) * dt;
          if (!pac.stopped) {
            pac.mouth += 0.3 * dt;
            step(pac, pacSpeed, (tx, ty) => {
              const nd = DIRS[pac.next];
              if (open(st.map, tx + nd.x, ty + nd.y)) pac.dir = pac.next;
            }, st.map);
          }

          // --- eat dots ---
          const et = tileOf(pac);
          const cell = cellAt(st.map, et.x, et.y);
          if (cell === '.' || cell === 'o') {
            st.map[et.y][et.x] = ' ';
            st.dotsEaten += 1;
            st.dotTimer = 0;
            if (st.dotsSinceDeath !== null) st.dotsSinceDeath += 1;
            if (cell === 'o') {
              addScore(st, 50);
              const secs = FRIGHT_SECS[Math.min(st.level - 1, FRIGHT_SECS.length - 1)];
              st.ghostCombo = 0;
              st.ghosts.forEach((g) => { if (g.state === 'active') g.reverse = true; });
              if (secs > 0) {
                st.frightTimer = secs * 60;
                st.ghosts.forEach((g) => { if (g.state !== 'eyes') g.frightened = true; });
              }
              sound.play('powerUp');
            } else {
              addScore(st, 10);
              if (st.dotsEaten % 2 === 0) sound.play('collect');
            }
            if ((st.dotsEaten === 70 || st.dotsEaten === 170) && st.fruitsSpawned < 2) {
              st.fruitsSpawned += 1;
              st.fruit = { ...FRUITS[Math.min(st.level - 1, FRUITS.length - 1)], x: 14 * T, y: 17.5 * T, life: 560 + Math.random() * 60 };
            }
            if (st.dotsEaten >= st.dotsTotal) {
              st.phase = 'clear';
              st.phaseTimer = 120;
              st.fruit = null;
              return;
            }
          } else {
            st.dotTimer += dt;
          }

          // --- fruit ---
          if (st.fruit) {
            st.fruit.life -= dt;
            if (Math.hypot(pac.x - st.fruit.x, pac.y - st.fruit.y) < T * 0.7) {
              addScore(st, st.fruit.pts);
              st.popups.push({ x: st.fruit.x, y: st.fruit.y, text: `${st.fruit.pts}`, life: 90, color: '#f9a8d4' });
              sound.play('score');
              st.fruit = null;
            } else if (st.fruit.life <= 0) st.fruit = null;
          }

          // --- ghost-house release (personal dot counters, global counter after a death, 4s idle timer) ---
          const idx = releaseIdx(st);
          if (idx >= 0) {
            const g = st.ghosts[idx];
            const lvl = Math.min(st.level - 1, 2);
            const need = st.dotsSinceDeath !== null ? [0, 7, 17, 32][idx] : g.dots[lvl];
            const have = st.dotsSinceDeath !== null ? st.dotsSinceDeath : st.dotsEaten;
            if (have >= need || st.dotTimer > (st.level >= 5 ? 180 : 240)) {
              g.state = 'leaving';
              g.exitStep = 0;
              st.dotTimer = 0;
            }
          }

          // Cruise Elroy: Blinky speeds up when few dots remain
          const left = st.dotsTotal - st.dotsEaten;
          const elroyAt = st.level === 1 ? 20 : st.level <= 4 ? 30 : 40;
          st.elroy = left <= elroyAt / 2 ? 2 : left <= elroyAt ? 1 : 0;

          // --- ghosts ---
          st.ghosts.forEach((g, i) => {
            g.isGhost = true;
            if (g.state === 'house') {
              g.bob += 0.08 * dt;
              g.y = g.home.y + Math.sin(g.bob) * 4;
              g.dir = Math.cos(g.bob) > 0 ? 'down' : 'up';
              return;
            }
            if (g.state === 'leaving') {
              const v = (g.frightened ? sp.ghostFright : sp.ghost) * 0.6 * dt;
              if (g.exitStep === 0 && moveTo(g, 14 * T, g.home.y, v)) g.exitStep = 1;
              else if (g.exitStep === 1 && moveTo(g, 14 * T, 11.5 * T, v)) g.exitStep = 2;
              else if (g.exitStep === 2) {
                g.dir = 'left';
                if (moveTo(g, 13.5 * T, 11.5 * T, v)) { g.state = 'active'; g.frightened = g.frightened && st.frightTimer > 0; }
              }
              g.dir = g.exitStep === 1 ? 'up' : g.dir;
              return;
            }
            if (g.state === 'eyes') {
              const gt = tileOf(g);
              if (gt.x === 13 && gt.y === 11 || g.exitStep >= 10) {
                // drop back into the house, then come straight out again
                g.exitStep = g.exitStep < 10 ? 10 : g.exitStep;
                if (g.exitStep === 10 && moveTo(g, 14 * T, 11.5 * T, sp.eyes * dt)) g.exitStep = 11;
                else if (g.exitStep === 11 && moveTo(g, 14 * T, 14.5 * T, sp.eyes * 0.7 * dt)) {
                  g.state = 'leaving';
                  g.frightened = false;
                  g.exitStep = 1;
                }
                return;
              }
              step(g, sp.eyes * dt, (tx, ty) => chooseGhostDir(st, g, tx, ty), st.map);
              return;
            }
            // active
            const t = tileOf(g);
            const inTunnel = t.y === TUNNEL_ROW && (t.x < 6 || t.x > 21);
            let v = sp.ghost;
            if (g.frightened) v = sp.ghostFright;
            else if (i === 0 && st.elroy === 1) v = sp.elroy1;
            else if (i === 0 && st.elroy === 2) v = sp.elroy2;
            if (inTunnel) v = Math.min(v, sp.tunnel);
            if (g.reverse) {
              g.reverse = false;
              g.dir = opposite(g.dir);
            }
            step(g, v * dt, (tx, ty) => chooseGhostDir(st, g, tx, ty), st.map);
          });

          // --- collisions (same tile) ---
          const ptile = tileOf(pac);
          for (const g of st.ghosts) {
            if (g.state !== 'active') continue;
            const gtile = tileOf(g);
            if (gtile.x !== ptile.x || gtile.y !== ptile.y) continue;
            if (g.frightened) {
              st.ghostCombo += 1;
              const pts = 200 * 2 ** (st.ghostCombo - 1);
              addScore(st, pts);
              g.state = 'eyes';
              g.frightened = false;
              g.exitStep = 0;
              st.popups.push({ x: g.x, y: g.y, text: `${pts}`, life: 50, color: '#22d3ee' });
              st.phase = 'eat';
              st.phaseTimer = 30; // brief freeze like the arcade
              sound.play('score');
            } else {
              loseLife(st);
            }
            break;
          }
        }
      }

      // ---------- render ----------
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, W, H);
      ctx.drawImage(wallCanvas, 0, 0);

      // dots
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const c = st.map[y][x];
          if (c === '.') {
            ctx.fillStyle = '#fcd9b6';
            ctx.fillRect(x * T + T / 2 - 2, y * T + T / 2 - 2, 4, 4);
          } else if (c === 'o' && (st.phase !== 'play' || Math.floor(tick / 12) % 2 === 0)) {
            ctx.fillStyle = '#fcd9b6';
            ctx.beginPath();
            ctx.arc(x * T + T / 2, y * T + T / 2, 6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      if (st.fruit) drawFruit(st.fruit);

      if (st.phase === 'dying') {
        const prog = 1 - Math.max(0, st.phaseTimer - 20) / 90;
        if (st.phaseTimer > 20) drawPac(st.pac, Math.min(Math.PI, prog * Math.PI));
      } else if (st.phase !== 'clear' || Math.floor(st.phaseTimer / 14) % 2 === 0) {
        if (st.phase !== 'eat') drawPac(st.pac);
      }

      if (st.phase !== 'dying' && st.phase !== 'clear') {
        st.ghosts.forEach((g) => drawGhost(g, st, tick));
      }

      if (st.phase === 'ready') {
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 18px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('READY!', W / 2, 17.5 * T + 6);
        ctx.textAlign = 'left';
      }

      // remaining lives + level fruit
      for (let i = 0; i < Math.min(5, st.lives - 1); i++) {
        drawPac({ x: 2 * T + i * 22, y: H - T / 2, dir: 'left', mouth: 1 }, 0.25 * Math.PI);
      }

      st.popups = st.popups.filter((pp) => {
        if (!paused) pp.life -= dt;
        ctx.fillStyle = pp.color || '#facc15';
        ctx.font = 'bold 12px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(pp.text, pp.x, pp.y + 4);
        ctx.textAlign = 'left';
        return pp.life > 0;
      });
    });
  }, [paused, onGameOver, setScore, setHudInfo, dm]);

  return (
    <div className="game-stage-wrap">
      <canvas ref={canvasRef} width={W} height={H} className="game-canvas" {...swipe} />
      <div className="touch-pad">
        <button className="touch-btn" onPointerDown={() => steer(0, -1)}>UP</button>
        <div className="touch-row">
          <button className="touch-btn" onPointerDown={() => steer(-1, 0)}>LEFT</button>
          <button className="touch-btn" onPointerDown={() => steer(0, 1)}>DOWN</button>
          <button className="touch-btn" onPointerDown={() => steer(1, 0)}>RIGHT</button>
        </div>
      </div>
    </div>
  );
}
