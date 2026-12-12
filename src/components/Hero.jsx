import React, { useMemo } from 'react';
import { ArrowDown, Play } from 'lucide-react';
import { HeroArcadeCabinet, PixelIcon } from './PixelArt';
import { sound } from '../utils/sound';
import { getPlayerName } from '../utils/storage';
import { GAMES } from '../data/games';

export function Hero({ onPlayNow, onExplore, totalPlays }) {
  const playerName = useMemo(() => getPlayerName(), []);
  return (
    <section className="hero-section">
      <div className="hero-inner">
        <div className="hero-text">
          <div className="hero-badge">
            <span className="blink-dot" />
            <span className="pix">{playerName} READY · {GAMES.length} GAMES</span>
          </div>
          <h1 id="hero-lede">
            Insert coin.
            <br />
            <span className="hero-accent">Let the nostalgia</span>{' '}
            <em>begin.</em>
          </h1>
          <p className="hero-sub">
            100+ classic &amp; oddly addictive games. One little arcade. No downloads, no signup. Just play.
          </p>
          <div className="hero-cta-row">
            <button
              className="pixel-btn btn-lime hero-play-btn perch-host"
              onClick={() => {
                sound.play('start');
                onPlayNow();
              }}
            >
              <Play size={16} fill="currentColor" />
              <span>Play Now</span>
            </button>
            <button
              className="pixel-btn btn-ink hero-explore-btn"
              onClick={() => {
                sound.play('click');
                onExplore();
              }}
            >
              <span>Explore {GAMES.length} Games</span>
              <ArrowDown size={15} />
            </button>
          </div>
          <div className="hero-meta">
            <span>100% BROWSER-ONLY</span>
            <span>·</span>
            <span>DESKTOP &amp; MOBILE</span>
            {totalPlays > 0 && (
              <>
                <span>·</span>
                <span>{totalPlays} COINS INSERTED</span>
              </>
            )}
          </div>
        </div>

        <div className="hero-visual">
          <div className="float-sprite sprite-1" aria-hidden="true">
            <PixelIcon art="pacman" size={32} />
          </div>
          <div className="float-sprite sprite-2" aria-hidden="true">
            <PixelIcon art="invaders" size={32} />
          </div>
          <div className="float-sprite sprite-3" aria-hidden="true">
            <PixelIcon art="super-plumber-bros" size={32} />
          </div>
          <div className="float-sprite sprite-4" aria-hidden="true">
            <PixelIcon art="nokia-bounce" size={32} />
          </div>
          <HeroArcadeCabinet />
        </div>
      </div>
    </section>
  );
}
