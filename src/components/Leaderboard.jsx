import React from 'react';
import { ArrowLeft, Clock, Gamepad2, Heart, Play, Trophy } from 'lucide-react';
import { PixelIcon } from './PixelArt';
import { formatDuration } from '../utils/storage';
import { sound } from '../utils/sound';

export function Leaderboard({
  games,
  highScores,
  favorites,
  playCounts,
  totalPlays,
  playTime,
  onOpenGame,
  onBack,
}) {
  const scoredGames = games
    .map((g) => ({
      ...g,
      best: highScores[g.id] || 0,
      plays: playCounts[g.id] || 0,
      fav: favorites.includes(g.id),
    }))
    .sort((a, b) => b.best - a.best || b.plays - a.plays);

  const gamesWithScores = scoredGames.filter((g) => g.best > 0).length;

  return (
    <section className="leaderboard-page">
      <div className="leaderboard-top">
        <button
          className="pixel-btn"
          onClick={() => {
            sound.play('click');
            onBack();
          }}
        >
          <ArrowLeft size={14} /> Back to Arcade
        </button>
        <div>
          <span className="section-kicker">LOCAL DEVICE RECORDS · STORED IN BROWSER</span>
          <h1>Personal High-Score Hall</h1>
          <p className="leaderboard-note">
            All records below are saved locally on this device via LocalStorage—no account or server required.
          </p>
        </div>
      </div>

      <div className="stats-strip">
        <div className="stat-tile">
          <Gamepad2 size={18} />
          <div>
            <strong>{totalPlays}</strong>
            <span>TOTAL GAMES PLAYED</span>
          </div>
        </div>
        <div className="stat-tile">
          <Clock size={18} />
          <div>
            <strong>{formatDuration(playTime)}</strong>
            <span>TOTAL PLAY TIME</span>
          </div>
        </div>
        <div className="stat-tile">
          <Trophy size={18} />
          <div>
            <strong>{gamesWithScores} / {games.length}</strong>
            <span>RECORDS SET</span>
          </div>
        </div>
        <div className="stat-tile">
          <Heart size={18} />
          <div>
            <strong>{favorites.length}</strong>
            <span>FAVORITE GAMES</span>
          </div>
        </div>
      </div>

      <div className="leaderboard-table-wrap">
        <table className="leaderboard-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Game</th>
              <th>Category</th>
              <th>Plays</th>
              <th>Personal Best</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {scoredGames.map((g, idx) => (
              <tr key={g.id} className={g.best > 0 ? 'has-record' : ''}>
                <td className="rank-col">{String(idx + 1).padStart(2, '0')}</td>
                <td>
                  <div className="lb-game-cell">
                    <span className="lb-icon" style={{ background: g.bg }}>
                      <PixelIcon art={g.art} size={24} />
                    </span>
                    <span>{g.name}</span>
                    {g.fav && <Heart size={12} fill="#ef4444" color="#ef4444" />}
                  </div>
                </td>
                <td>
                  <span className="lb-cat">{g.category}</span>
                </td>
                <td>{g.plays}</td>
                <td className="lb-score">{g.best > 0 ? g.best.toLocaleString() : '—'}</td>
                <td>
                  <button
                    className="pixel-btn sm-btn"
                    onClick={() => {
                      sound.play('start');
                      onOpenGame(g);
                    }}
                  >
                    <Play size={11} fill="currentColor" /> Play
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
