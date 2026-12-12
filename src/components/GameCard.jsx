import React from 'react';
import { Heart, Play, Trophy } from 'lucide-react';
import { PixelIcon } from './PixelArt';
import { sound } from '../utils/sound';

export function GameCard({ game, bestScore, isFavorite, onToggleFavorite, onOpen }) {
  return (
    <div
      className="game-card"
      data-category={game.category}
      style={{
        '--card-accent': game.accent,
        '--card-bg': game.bg,
      }}
    >
      <button
        className="fav-btn"
        onClick={(e) => {
          e.stopPropagation();
          sound.play('click');
          onToggleFavorite(game.id);
        }}
        title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
        aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
      >
        <Heart
          size={14}
          fill={isFavorite ? '#ef4444' : 'none'}
          color={isFavorite ? '#ef4444' : '#7a756b'}
        />
      </button>

      <button
        className="game-card-trigger"
        onClick={() => {
          sound.play('start');
          onOpen(game);
        }}
      >
        <div className="game-card-stage">
          {game.popular && <span className="card-badge popular">HOT</span>}
          {game.isNew && <span className="card-badge new">NEW</span>}
          <PixelIcon art={game.art} size={46} />
          <span className="card-play-chip">
            <Play size={12} fill="currentColor" />
          </span>
        </div>

        <div className="game-card-info">
          <div className="game-card-title">{game.name}</div>
          <div className="game-card-meta">
            <span className="cat-dot" />
            <span>{game.category}</span>
          </div>
          <div className="game-card-score">
            {bestScore > 0 ? (
              <span className="has-score">
                <Trophy size={11} /> {bestScore.toLocaleString()}
              </span>
            ) : (
              <span className="no-score">INSERT COIN ↗</span>
            )}
          </div>
        </div>
      </button>
    </div>
  );
}
