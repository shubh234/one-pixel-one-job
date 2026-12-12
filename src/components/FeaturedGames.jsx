import React from 'react';
import { Play, Trophy } from 'lucide-react';
import { PixelIcon } from './PixelArt';
import { sound } from '../utils/sound';

export function FeaturedGames({ games, highScores, onOpenGame }) {
  return (
    <section className="featured-section">
      <div className="section-header">
        <div>
          <span className="section-kicker">HEADLINERS · CABINET ROW</span>
          <h2>Start With a Classic</h2>
        </div>
        <span className="section-note">6 signature cabinets ready to play</span>
      </div>

      <div className="featured-grid">
        {games.map((game, idx) => {
          const best = highScores[game.id] || 0;
          return (
            <button
              key={game.id}
              className="featured-card"
              style={{
                '--card-accent': game.accent,
                '--card-bg': game.bg,
              }}
              onClick={() => {
                sound.play('start');
                onOpenGame(game);
              }}
            >
              <div className="featured-card-top">
                <span className="featured-num">0{idx + 1}</span>
                <span className="featured-cat">{game.category}</span>
              </div>
              <div className="featured-art-stage">
                <PixelIcon art={game.art} size={64} />
              </div>
              <div className="featured-card-body">
                <h3>{game.name}</h3>
                <p>{game.description}</p>
                <div className="featured-card-foot">
                  <span className="best-pill">
                    <Trophy size={11} /> {best > 0 ? `${best} pts` : 'NO RECORD'}
                  </span>
                  <span className="play-pill">
                    <Play size={11} fill="currentColor" /> PLAY
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
