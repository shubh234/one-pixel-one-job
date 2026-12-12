import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Flame,
  LayoutGrid,
  Rows3,
  Heart,
  History,
  Search,
  Shuffle,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { CATEGORIES, GAMES } from './data/games';
import { sound } from './utils/sound';
import {
  getFavorites,
  getHighScores,
  getPlayCounts,
  getPlayTime,
  getRecentGames,
  getTotalPlays,
  recordGameOpen,
  saveHighScore,
  toggleFavorite,
  pickDailyGame,
  getLiveStreak,
  recordDailyRun,
  getViewPrefs,
  setViewPrefs,
} from './utils/storage';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { FeaturedGames } from './components/FeaturedGames';
import { GameCard } from './components/GameCard';
import { Leaderboard } from './components/Leaderboard';
import { FullscreenGame } from './components/FullscreenGame';
import { PixelIcon } from './components/PixelArt';

const TOP_SLUGS = [
  'snake',
  'maze-chase',
  'tetris',
  'space-invaders',
  'brick-breaker',
  'flappy-flight',
  'nokia-cricket',
  'nokia-football',
  'nokia-bounce',
  'space-impact',
  'road-rash',
  'ski-free',
  'dr-pixel',
  'super-plumber-bros',
  'iron-fist-arena',
  'speed-hedgehog',
  'metal-commando',
  'dino-no-internet',
  'space-pinball',
  'duck-hunt',
  'frogger',
  'table-tennis',
  'solitaire',
  '2048',
  'minesweeper',
  'air-hockey',
  'penalty-shootout',
  'pixel-racer',
  'pipe-dream',
  'pong',
];

const gameFromPath = () => {
  const m = window.location.pathname.match(/^\/play\/([a-z0-9-]+)\/?$/);
  return m ? GAMES.find((g) => g.slug === m[1]) || null : null;
};

const SORTS = [
  { id: 'top', label: 'Top picks' },
  { id: 'played', label: 'Most played' },
  { id: 'best', label: 'My records' },
  { id: 'az', label: 'A–Z' },
  { id: 'newest', label: 'Newest' },
];

const rankScore = (g) => {
  const idx = TOP_SLUGS.indexOf(g.slug);
  if (idx !== -1) return idx;
  return 1000 + (g.popular ? 0 : 200) + (g.isNew ? 0 : 100) + g.id;
};

export default function App() {
  const [view, setView] = useState('home'); // 'home' | 'leaderboard'
  const [activeGame, setActiveGame] = useState(() => gameFromPath());
  const [activeIsDaily, setActiveIsDaily] = useState(false);
  const [streak, setStreak] = useState(() => getLiveStreak());
  const [viewPrefs, setViewPrefsState] = useState(() => getViewPrefs());
  const dailyGame = useMemo(() => pickDailyGame(GAMES), []);
  const [category, setCategory] = useState('All');
  const [shelfFilter, setShelfFilter] = useState('all'); // 'all' | 'popular' | 'new' | 'favorites'
  const [query, setQuery] = useState('');
  const [highScores, setHighScores] = useState(() => getHighScores());
  const [recentIds, setRecentIds] = useState(() => getRecentGames());
  const [favorites, setFavorites] = useState(() => getFavorites());
  const [totalPlays, setTotalPlays] = useState(() => getTotalPlays());
  const [playTime, setPlayTime] = useState(() => getPlayTime());
  const [playCounts, setPlayCounts] = useState(() => getPlayCounts());
  const [soundOn, setSoundOn] = useState(() => sound.isEnabled());
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('arcade_theme') || 'paper'; } catch { return 'paper'; }
  });

  useEffect(() => sound.subscribe(setSoundOn), []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('arcade_theme', theme); } catch {}
  }, [theme]);

  const handleToggleSound = useCallback(() => {
    sound.toggle();
  }, []);

  const updateView = useCallback((patch) => {
    setViewPrefsState((prev) => {
      const next = { ...prev, ...patch };
      setViewPrefs(next);
      return next;
    });
  }, []);

  // Every game has its own shareable URL: /play/<slug>
  const openGame = useCallback((game, opts = {}) => {
    const res = recordGameOpen(game.id);
    setRecentIds(res.recent);
    setTotalPlays(res.totalPlays);
    setPlayCounts(res.counts);
    setActiveIsDaily(Boolean(opts.daily));
    setActiveGame(game);
    const path = `/play/${game.slug}`;
    if (window.location.pathname !== path) {
      const fromHome = !gameFromPath();
      window.history[fromHome ? 'pushState' : 'replaceState']({ playretro: true, fromHome }, '', path);
    }
  }, []);

  const closeGame = useCallback(() => {
    setActiveGame(null);
    setActiveIsDaily(false);
    setPlayTime(getPlayTime());
    if (gameFromPath()) {
      if (window.history.state?.fromHome) window.history.back();
      else window.history.replaceState({}, '', '/');
    }
  }, []);

  // Browser back/forward opens or closes the matching game
  useEffect(() => {
    const onPop = () => {
      const g = gameFromPath();
      setActiveGame(g);
      if (!g) {
        setActiveIsDaily(false);
        setPlayTime(getPlayTime());
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Count a direct visit to /play/<slug> as a play
  useEffect(() => {
    const g = gameFromPath();
    if (g) {
      const res = recordGameOpen(g.id);
      setRecentIds(res.recent);
      setTotalPlays(res.totalPlays);
      setPlayCounts(res.counts);
    }
  }, []);

  // Page title follows the open game (nice for tabs, history and shared links)
  useEffect(() => {
    document.title = activeGame
      ? `${activeGame.name} — Play free on PlayRetro`
      : `PlayRetro — Play ${GAMES.length} classic & pixel games in your browser`;
  }, [activeGame]);

  const handleDailyFinish = useCallback((score) => {
    setStreak(recordDailyRun(score));
  }, []);

  const handleSaveScore = useCallback((gameId, score) => {
    const next = saveHighScore(gameId, score);
    setHighScores({ ...next });
  }, []);

  const handleToggleFavorite = useCallback((gameId) => {
    const next = toggleFavorite(gameId);
    setFavorites([...next]);
  }, []);

  const randomGame = useCallback(() => {
    const pick = GAMES[Math.floor(Math.random() * GAMES.length)];
    openGame(pick);
  }, [openGame]);

  const featuredGames = useMemo(() => GAMES.filter((g) => g.featured), []);

  const recentGames = useMemo(
    () => recentIds.map((id) => GAMES.find((g) => g.id === id)).filter(Boolean),
    [recentIds]
  );

  const filteredGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GAMES.filter((g) => {
      if (category !== 'All' && g.category !== category) return false;
      if (shelfFilter === 'popular' && !g.popular) return false;
      if (shelfFilter === 'new' && !g.isNew) return false;
      if (shelfFilter === 'favorites' && !favorites.includes(g.id)) return false;
      if (q && !g.name.toLowerCase().includes(q) && !g.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    }).sort((a, b) => {
      switch (viewPrefs.sort) {
        case 'played': return (playCounts[b.id] || 0) - (playCounts[a.id] || 0) || rankScore(a) - rankScore(b);
        case 'best': return (highScores[b.id] || 0) - (highScores[a.id] || 0) || rankScore(a) - rankScore(b);
        case 'az': return a.name.localeCompare(b.name);
        case 'newest': return b.id - a.id;
        default: return rankScore(a) - rankScore(b);
      }
    });
  }, [category, shelfFilter, favorites, query, viewPrefs.sort, playCounts, highScores]);

  return (
    <div className="arcade-shell">
      <Navbar
        view={view}
        setView={setView}
        onRandomGame={randomGame}
        soundOn={soundOn}
        onToggleSound={handleToggleSound}
        theme={theme}
        onSetTheme={(t) => {
          sound.play('click');
          setTheme(t);
        }}
      />

      {view === 'leaderboard' ? (
        <main className="arcade-main">
          <Leaderboard
            games={GAMES}
            highScores={highScores}
            favorites={favorites}
            playCounts={playCounts}
            totalPlays={totalPlays}
            playTime={playTime}
            onOpenGame={openGame}
            onBack={() => setView('home')}
          />
        </main>
      ) : (
        <main className="arcade-main">
          <Hero
            totalPlays={totalPlays}
            onPlayNow={() => openGame(featuredGames[0] || GAMES[0])}
            onExplore={() =>
              document.getElementById('games')?.scrollIntoView({ behavior: 'smooth' })
            }
          />

          <div className="piix-ticker" aria-hidden="true">
            <div className="piix-ticker-track">
              <span>{GAMES.length} playable games</span>
              <span>no downloads</span>
              <span>no signup</span>
              <span>snake · pacman · tetris</span>
              <span>dino no internet</span>
              <span>suika merge · fruit slicer</span>
              <span>local high scores</span>
              <span>white · paper · dark</span>
              <span>{GAMES.length} playable games</span>
              <span>no downloads</span>
              <span>no signup</span>
              <span>snake · pacman · tetris</span>
              <span>dino no internet</span>
              <span>suika merge · fruit slicer</span>
              <span>local high scores</span>
              <span>white · paper · dark</span>
            </div>
          </div>

          <section className="daily-card" style={{ '--daily-bg': dailyGame.bg, '--daily-accent': dailyGame.accent }}>
            <div className="daily-art">
              <PixelIcon art={dailyGame.art} size={64} />
            </div>
            <div className="daily-body">
              <span className="section-kicker">
                <CalendarDays size={12} /> DAILY CHALLENGE · {new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
              </span>
              <h2>{dailyGame.name}</h2>
              <p>{dailyGame.description}</p>
            </div>
            <div className="daily-side">
              <div className="daily-streak">
                <Flame size={16} />
                <strong>{streak.streak}</strong>
                <small>DAY STREAK</small>
              </div>
              {streak.todayDay && streak.lastDay === streak.todayDay && streak.todayScore > 0 && (
                <small className="daily-today">Today: {streak.todayScore.toLocaleString()} pts</small>
              )}
              <button
                className="pixel-btn primary-btn"
                onClick={() => {
                  sound.play('start');
                  openGame(dailyGame, { daily: true });
                }}
              >
                Play today&apos;s game <ArrowRight size={14} />
              </button>
            </div>
          </section>

          {recentGames.length > 0 && (
            <section className="recent-shelf">
              <div className="recent-head">
                <span className="section-kicker">
                  <History size={12} /> CONTINUE PLAYING
                </span>
              </div>
              <div className="recent-chips">
                {recentGames.map((g) => (
                  <button
                    key={g.id}
                    className="recent-chip"
                    onClick={() => {
                      sound.play('start');
                      openGame(g);
                    }}
                  >
                    <span className="recent-chip-art" style={{ background: g.bg }}>
                      <PixelIcon art={g.art} size={24} />
                    </span>
                    <span className="recent-chip-name">{g.name}</span>
                    {highScores[g.id] > 0 && (
                      <span className="recent-chip-score">{highScores[g.id]}</span>
                    )}
                    <ArrowRight size={13} />
                  </button>
                ))}
              </div>
            </section>
          )}

          <FeaturedGames
            games={featuredGames}
            highScores={highScores}
            onOpenGame={openGame}
          />

          <section className="library-section" id="games">
            <div className="section-header" id="categories">
              <div>
                <span className="section-kicker">ALL {GAMES.length} CABINETS · BROWSER ARCADE</span>
                <h2>Game Library</h2>
              </div>
              <div className="library-quick-actions">
                <button
                  className="pixel-btn sm-btn"
                  onClick={() => {
                    sound.play('click');
                    setView('leaderboard');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  <Trophy size={13} /> Records
                </button>
                <button
                  className="pixel-btn sm-btn primary-btn"
                  onClick={() => {
                    sound.play('start');
                    randomGame();
                  }}
                >
                  <Shuffle size={13} /> Surprise Me
                </button>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="category-bar">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  className={`cat-pill ${category === cat.id ? 'active' : ''}`}
                  style={{
                    '--cat-color': cat.color,
                    '--cat-bg': cat.bg,
                  }}
                  onClick={() => {
                    sound.play('click');
                    setCategory(cat.id);
                  }}
                >
                  <span className="cat-swatch" />
                  <span>{cat.label}</span>
                </button>
              ))}
            </div>

            {/* Shelf Filter + Search */}
            <div className="library-toolbar">
              <div className="shelf-tabs">
                <button
                  className={shelfFilter === 'all' ? 'active' : ''}
                  onClick={() => {
                    sound.play('click');
                    setShelfFilter('all');
                  }}
                >
                  All ({GAMES.length})
                </button>
                <button
                  className={shelfFilter === 'popular' ? 'active' : ''}
                  onClick={() => {
                    sound.play('click');
                    setShelfFilter('popular');
                  }}
                >
                  <Flame size={13} /> Popular
                </button>
                <button
                  className={shelfFilter === 'new' ? 'active' : ''}
                  onClick={() => {
                    sound.play('click');
                    setShelfFilter('new');
                  }}
                >
                  <Sparkles size={13} /> New
                </button>
                <button
                  className={shelfFilter === 'favorites' ? 'active' : ''}
                  onClick={() => {
                    sound.play('click');
                    setShelfFilter('favorites');
                  }}
                >
                  <Heart size={13} /> Favorites ({favorites.length})
                </button>
              </div>

              <div className="view-controls">
                <select
                  className="sort-select"
                  value={viewPrefs.sort}
                  onChange={(e) => updateView({ sort: e.target.value })}
                  aria-label="Sort games"
                >
                  {SORTS.map((o) => (
                    <option key={o.id} value={o.id}>{o.label}</option>
                  ))}
                </select>
                <button
                  className={`view-toggle ${viewPrefs.compact ? 'active' : ''}`}
                  onClick={() => updateView({ compact: !viewPrefs.compact })}
                  title={viewPrefs.compact ? 'Comfortable grid' : 'Compact grid'}
                  aria-label={viewPrefs.compact ? 'Comfortable grid' : 'Compact grid'}
                >
                  {viewPrefs.compact ? <LayoutGrid size={15} /> : <Rows3 size={15} />}
                </button>
              </div>

              <label className="search-box">
                <Search size={15} />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search ${GAMES.length} games...`}
                  aria-label="Search games"
                />
              </label>
            </div>

            {filteredGames.length > 0 ? (
              <div className={`game-grid ${viewPrefs.compact ? 'compact' : ''}`}>
                {filteredGames.map((game) => (
                  <GameCard
                    key={game.id}
                    game={game}
                    bestScore={highScores[game.id] || 0}
                    isFavorite={favorites.includes(game.id)}
                    onToggleFavorite={handleToggleFavorite}
                    onOpen={openGame}
                  />
                ))}
              </div>
            ) : (
              <div className="empty-library">
                <p>No arcade cabinets match that filter.</p>
                <button
                  className="pixel-btn"
                  onClick={() => {
                    setCategory('All');
                    setShelfFilter('all');
                    setQuery('');
                  }}
                >
                  Reset Filters
                </button>
              </div>
            )}
          </section>

          <section className="about-section" id="about">
            <div className="about-card">
              <div className="about-left">
                <span className="section-kicker">ABOUT PLAYRETRO</span>
                <h2>
                  Built for pure,
                  <br />
                  quarter-free play.
                </h2>
              </div>
              <div className="about-right">
                <p>
                  PlayRetro is a browser-only retro game room with {GAMES.length} genuinely playable
                  games—from classic arcade cabinets and brainy puzzles to sports duels and
                  one-more-try reflex challenges.
                </p>
                <div className="about-pillars">
                  <div className="pillar">
                    <strong>Privacy First</strong>
                    <span>Zero trackers, zero accounts, zero external APIs. High scores live only in your browser&apos;s LocalStorage.</span>
                  </div>
                  <div className="pillar">
                    <strong>Credits</strong>
                    <span>
                      Original HTML5 Canvas, SVG pixel art, and Web Audio 8-bit synth. Made by{' '}
                      <a
                        href="https://x.com/shubhdev23"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: 'var(--ink)', fontWeight: 700 }}
                      >
                        Shubham
                      </a>
                      .
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
      )}

      <footer className="arcade-footer" style={{ position: 'relative' }}>
        <div className="footer-left">
          <strong>PLAYRETRO</strong>
          <span>· {GAMES.length} Playable Browser Games</span>
          <span>
            · Made by{' '}
            <a
              href="https://x.com/shubhdev23"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--ink)', fontWeight: 700, textDecoration: 'underline' }}
            >
              Shubham
            </a>
          </span>
        </div>
        <div className="footer-links">
          <a href="#games">Games</a>
          <a href="#about">About</a>
          <a href="#about">Privacy (Local Only)</a>
          <a
            href="https://buymeacoffee.com/shubhamr75p"
            target="_blank"
            rel="noopener noreferrer"
          >
            Buy Me a Coffee
          </a>
          <button
            onClick={() => {
              sound.play('click');
              setView('leaderboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            Leaderboard
          </button>
        </div>
      </footer>

      {activeGame && (
        <FullscreenGame
          game={activeGame}
          bestScore={highScores[activeGame.id] || 0}
          soundOn={soundOn}
          onToggleSound={handleToggleSound}
          onSaveScore={handleSaveScore}
          onClose={closeGame}
          isDaily={activeIsDaily}
          onDailyFinish={handleDailyFinish}
        />
      )}
    </div>
  );
}
