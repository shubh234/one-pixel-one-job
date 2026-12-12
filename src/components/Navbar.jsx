import React from 'react';
import { Coffee, Shuffle, Trophy, Volume2, VolumeX } from 'lucide-react';
import { sound } from '../utils/sound';

export function Navbar({ view, setView, onRandomGame, soundOn, onToggleSound, theme, onSetTheme }) {
  const goSection = (id) => {
    sound.play('click');
    if (view !== 'home') {
      setView('home');
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="arcade-nav">
      <button
        className="brand-btn"
        onClick={() => {
          sound.play('click');
          setView('home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      >
        <span className="brand-pixel-badge" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 16 16" shapeRendering="crispEdges">
            <rect x="2" y="2" width="12" height="12" fill="#24221d" />
            <rect x="5" y="4" width="2" height="8" fill="#fdf6e6" />
            <rect x="7" y="5" width="2" height="6" fill="#fdf6e6" />
            <rect x="9" y="6" width="2" height="4" fill="#f05a36" />
            <rect x="11" y="7" width="1" height="2" fill="#f05a36" />
          </svg>
        </span>
        <span className="brand-text">
          play<strong>retro</strong>
        </span>
      </button>

      <nav className="nav-links" aria-label="Main navigation">
        <button onClick={() => goSection('games')}>Games</button>
        <button onClick={() => goSection('categories')}>Categories</button>
        <button
          className={view === 'leaderboard' ? 'active' : ''}
          onClick={() => {
            sound.play('click');
            setView(view === 'leaderboard' ? 'home' : 'leaderboard');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <Trophy size={13} /> Leaderboard
        </button>
        <button onClick={() => goSection('about')}>About</button>
      </nav>

      <div className="nav-actions">
        <div className="theme-switch" role="group" aria-label="Background theme">
          <button
            className={theme === 'white' ? 'active' : ''}
            onClick={() => onSetTheme('white')}
            title="White background"
          >
            White
          </button>
          <button
            className={theme === 'paper' ? 'active' : ''}
            onClick={() => onSetTheme('paper')}
            title="Warm paper background"
          >
            Paper
          </button>
          <button
            className={theme === 'dark' ? 'active' : ''}
            onClick={() => onSetTheme('dark')}
            title="Black background"
          >
            Dark
          </button>
        </div>

        <button
          className="icon-pill"
          onClick={onToggleSound}
          title={soundOn ? 'Mute Sound' : 'Enable Retro Sound'}
          aria-label={soundOn ? 'Mute Sound' : 'Enable Retro Sound'}
        >
          {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
        </button>

        <a
          href="https://buymeacoffee.com/shubhamr75p"
          target="_blank"
          rel="noopener noreferrer"
          className="pixel-btn sm-btn bmc-btn"
          title="Buy me a coffee"
          onClick={() => sound.play('click')}
        >
          <Coffee size={14} />
          <span className="bmc-label">Buy me a coffee</span>
        </a>

        <button
          className="pixel-btn btn-lime sm-btn"
          onClick={() => {
            sound.play('click');
            onRandomGame();
          }}
        >
          <Shuffle size={14} />
          <span>Random</span>
        </button>
      </div>
    </header>
  );
}
