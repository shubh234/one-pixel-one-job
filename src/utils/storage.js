// LocalStorage persistence for 90s Arcade

const KEYS = {
  SCORES: 'arcade_high_scores',
  RECENT: 'arcade_recent',
  FAVORITES: 'arcade_favorites',
  TOTAL_PLAYS: 'arcade_total_plays',
  PLAY_TIME: 'arcade_play_time',
  PLAY_COUNTS: 'arcade_play_counts',
  PLAYER_NAME: 'arcade_player_name',
};

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export function getHighScores() {
  return readJSON(KEYS.SCORES, {});
}

export function saveHighScore(gameId, score) {
  const scores = getHighScores();
  const prev = scores[gameId] || 0;
  const nextVal = Math.max(prev, Math.floor(score || 0));
  if (nextVal > prev) {
    scores[gameId] = nextVal;
    writeJSON(KEYS.SCORES, scores);
  }
  return scores;
}

export function getRecentGames() {
  return readJSON(KEYS.RECENT, []);
}

export function recordGameOpen(gameId) {
  const recent = getRecentGames();
  const nextRecent = [gameId, ...recent.filter((id) => id !== gameId)].slice(0, 8);
  writeJSON(KEYS.RECENT, nextRecent);

  const totalPlays = (Number(localStorage.getItem(KEYS.TOTAL_PLAYS)) || 0) + 1;
  try {
    localStorage.setItem(KEYS.TOTAL_PLAYS, String(totalPlays));
  } catch {}

  const counts = readJSON(KEYS.PLAY_COUNTS, {});
  counts[gameId] = (counts[gameId] || 0) + 1;
  writeJSON(KEYS.PLAY_COUNTS, counts);

  return { recent: nextRecent, totalPlays, counts };
}

export function getFavorites() {
  return readJSON(KEYS.FAVORITES, []);
}

export function toggleFavorite(gameId) {
  const favs = getFavorites();
  const exists = favs.includes(gameId);
  const next = exists ? favs.filter((id) => id !== gameId) : [...favs, gameId];
  writeJSON(KEYS.FAVORITES, next);
  return next;
}

export function getTotalPlays() {
  try {
    return Number(localStorage.getItem(KEYS.TOTAL_PLAYS)) || 0;
  } catch {
    return 0;
  }
}

export function getPlayTime() {
  try {
    return Number(localStorage.getItem(KEYS.PLAY_TIME)) || 0;
  } catch {
    return 0;
  }
}

export function addPlayTime(seconds) {
  if (!seconds || seconds <= 0) return getPlayTime();
  const next = getPlayTime() + Math.floor(seconds);
  try {
    localStorage.setItem(KEYS.PLAY_TIME, String(next));
  } catch {}
  return next;
}

export function getPlayCounts() {
  return readJSON(KEYS.PLAY_COUNTS, {});
}

const ADJECTIVES = [
  'PIXEL', 'NEON', 'TURBO', 'RETRO', 'HYPER', 'CYBER', 'LASER', 'COSMIC',
  'SUPER', 'MEGA', 'ASTRO', 'NITRO', 'BIT', 'FLASH', 'SHADOW', 'GOLDEN',
];

const NOUNS = [
  'FOX', 'VIPER', 'KNIGHT', 'ACE', 'HAWK', 'WOLF', 'TIGER', 'BOT',
  'RIDER', 'GHOST', 'SPARK', 'COMET', 'NINJA', 'DRAGON', 'FALCON', 'HERO',
];

export function getPlayerName() {
  try {
    const existing = localStorage.getItem(KEYS.PLAYER_NAME);
    if (existing && existing.trim()) return existing;
    const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
    const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
    const num = Math.floor(10 + Math.random() * 90);
    const name = `${adj} ${noun} ${num}`;
    localStorage.setItem(KEYS.PLAYER_NAME, name);
    return name;
  } catch {
    return 'PIXEL ACE';
  }
}

export function formatDuration(totalSeconds) {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}
