import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Flame,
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

const rankScore = (g) => {
  const idx = TOP_SLUGS.indexOf(g.slug);
  if (idx !== -1) return idx;
  return 1000 + (g.popular ? 0 : 200) + (g.isNew ? 0 : 100) + g.id;
};

export default function App() {
  const [view, setView] = useState('home'); // 'home' | 'leaderboard'
  const [activeGame, setActiveGame] = useState(null);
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

  const openGame = useCallback((game) => {
    const res = recordGameOpen(game.id);
    setRecentIds(res.recent);
    setTotalPlays(res.totalPlays);
    setPlayCounts(res.counts);
    setActiveGame(game);
  }, []);

  const closeGame = useCallback(() => {
    setActiveGame(null);
    setPlayTime(getPlayTime());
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
    }).sort((a, b) => rankScore(a) - rankScore(b));
  }, [category, shelfFilter, favorites, query]);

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
              <span>106 playable games</span>
              <span>no downloads</span>
              <span>no signup</span>
              <span>snake · pacman · tetris</span>
              <span>dino no internet</span>
              <span>suika merge · fruit slicer</span>
              <span>local high scores</span>
              <span>white · paper · dark</span>
              <span>106 playable games</span>
              <span>no downloads</span>
              <span>no signup</span>
              <span>snake · pacman · tetris</span>
              <span>dino no internet</span>
              <span>suika merge · fruit slicer</span>
              <span>local high scores</span>
              <span>white · paper · dark</span>
            </div>
          </div>

          <FeaturedGames
            games={featuredGames}
            highScores={highScores}
            onOpenGame={openGame}
          />

          {recentGames.length > 0 && (
            <section className="recent-shelf">
              <div className="recent-head">
                <span className="section-kicker">
                  <History size={12} /> RECENTLY PLAYED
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

              <label className="search-box">
                <Search size={15} />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search 117 games..."
                  aria-label="Search games"
                />
              </label>
            </div>

            {filteredGames.length > 0 ? (
              <div className="game-grid">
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
                <span className="section-kicker">ABOUT 90s ARCADE</span>
                <h2>
                  Built for pure,
                  <br />
                  quarter-free play.
                </h2>
              </div>
              <div className="about-right">
                <p>
                  90s Arcade is a browser-only retro game room with {GAMES.length} genuinely playable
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
          <strong>90s ARCADE</strong>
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
        />
      )}
    </div>
  );
}
