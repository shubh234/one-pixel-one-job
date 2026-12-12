import React from 'react';
import { ArrowDown, Play } from 'lucide-react';
import { HeroArcadeCabinet } from './PixelArt';
import { sound } from '../utils/sound';

export function Hero({ onPlayNow, onExplore, totalPlays }) {
  return (
    <section className="hero-section">
      <div className="hero-inner">
        <div className="hero-text">
          <div className="hero-badge">
            <span className="blink-dot" />
            <span className="pix">PLAYER 1 READY · 117 GAMES</span>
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
              <span>Explore 117 Games</span>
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
          <HeroArcadeCabinet />
        </div>
      </div>
    </section>
  );
}
