import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  Clock,
  HelpCircle,
  Share2,
  X,
} from 'lucide-react';
import { PixelIcon } from './PixelArt';
import { sound } from '../utils/sound';
import { addPlayTime, getDifficulty, setDifficulty } from '../utils/storage';
import { GameRouter } from '../games/GameRouter';

export function FullscreenGame({
  game,
  bestScore,
  soundOn,
  onToggleSound,
  onSaveScore,
  onClose,
  isDaily = false,
  onDailyFinish,
}) {
  const [score, setScore] = useState(0);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [gameOver, setGameOver] = useState(null); // { finalScore, title, subtitle }
  const [confirmExit, setConfirmExit] = useState(false);
  const [runId, setRunId] = useState(1);
  const [hudInfo, setHudInfo] = useState({});
  const [showHowToMobile, setShowHowToMobile] = useState(false);
  const [difficulty, setDifficultyState] = useState(() => getDifficulty(game.id));
  const bestAtStartRef = useRef(bestScore);
  const scoreRef = useRef(0);
  const swallowClickRef = useRef(false);
  scoreRef.current = score;

  // Lock body scroll while fullscreen game is open
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Track play time every second when active & not paused/gameOver
  useEffect(() => {
    if (paused || gameOver || confirmExit) return;
    const t = setInterval(() => {
      addPlayTime(1);
    }, 1000);
    return () => clearInterval(t);
  }, [paused, gameOver, confirmExit]);

  // Save high score live whenever score increases
  useEffect(() => {
    if (score > 0) {
      onSaveScore(game.id, score);
    }
  }, [score, game.id, onSaveScore]);

  const handleGameOver = useCallback(
    (finalScore, subtitle = 'Nice run! Ready for another coin?', title = 'GAME OVER') => {
      const resolved = typeof finalScore === 'number' ? finalScore : scoreRef.current;
      setScore(resolved);
      if (resolved > 0) {
        onSaveScore(game.id, resolved);
      }
      setGameOver({ finalScore: resolved, title, subtitle, prevBest: bestAtStartRef.current });
      if (isDaily) onDailyFinish?.(resolved);
      if (navigator.vibrate) navigator.vibrate(title.includes('WIN') || title.includes('CLEAR') ? [30, 40, 30] : 60);
      sound.play(title.includes('WIN') || title.includes('CLEAR') ? 'levelUp' : 'gameOver');
    },
    [game.id, onSaveScore, isDaily, onDailyFinish]
  );

  const handleRestart = useCallback(() => {
    sound.play('start');
    bestAtStartRef.current = Math.max(bestAtStartRef.current, scoreRef.current);
    setScore(0);
    setStarted(false);
    setPaused(false);
    setGameOver(null);
    setConfirmExit(false);
    setHudInfo({});
    setRunId((r) => r + 1);
  }, []);

  const handleShareScore = useCallback(() => {
    if (!gameOver) return;
    sound.play('click');
    const url = `${window.location.origin}/play/${game.slug}`;
    const text = isDaily
      ? `I scored ${gameOver.finalScore.toLocaleString()} in today's PlayRetro Daily Challenge (${game.name})! Can you beat it? ${url}`
      : `I scored ${gameOver.finalScore.toLocaleString()} in ${game.name}! Can you beat it? ${url}`;
    window.open(
      `https://x.com/intent/tweet?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  }, [gameOver, game.name, game.slug, isDaily]);

  const requestExit = useCallback(() => {
    sound.play('click');
    if (!gameOver && scoreRef.current > 0) {
      setPaused(true);
      setConfirmExit(true);
    } else {
      onClose();
    }
  }, [gameOver, onClose]);

  // Touch controls: light haptic tick on every touch button, and hold-to-repeat for
  // direction buttons (D-pads in Tetris, Sokoban, 2048 ...) that only react to a single press.
  const repeatRef = useRef(null);
  const onTouchPadDown = useCallback((e) => {
    const btn = e.target.closest?.('.touch-btn');
    if (!btn) return;
    if (navigator.vibrate) navigator.vibrate(8);
    const label = (btn.textContent || '').trim().toUpperCase();
    const isDir = /^(▲|▼|◀|▶|←|→|↑|↓|UP|DOWN|DN|LEFT|RIGHT)$/.test(label);
    // Buttons that already track "held" state (onPointerUp handlers) don't need synthetic repeats
    const tracksHold = Object.keys(btn).some((k) => k.startsWith('__reactProps') && btn[k]?.onPointerUp);
    if (!isDir || tracksHold || e.isTrusted === false) return;
    clearInterval(repeatRef.current?.iv);
    clearTimeout(repeatRef.current?.to);
    const fire = () => btn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
    const to = setTimeout(() => {
      repeatRef.current.iv = setInterval(fire, 110);
    }, 320);
    repeatRef.current = { to, iv: null };
    const stop = () => {
      clearTimeout(repeatRef.current?.to);
      clearInterval(repeatRef.current?.iv);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  }, []);
  useEffect(() => () => {
    clearTimeout(repeatRef.current?.to);
    clearInterval(repeatRef.current?.iv);
  }, []);

  // Snake-style press any key to start gate
  useEffect(() => {
    if (started || gameOver) return;
    const onStartKey = (e) => {
      if (e.key === 'Escape' || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      sound.play('start');
      setStarted(true);
    };
    window.addEventListener('keydown', onStartKey);
    return () => window.removeEventListener('keydown', onStartKey);
  }, [started, gameOver]);

  // Escape key handler with confirmation if game is in progress
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (confirmExit) {
          setConfirmExit(false);
          setPaused(false);
        } else {
          requestExit();
        }
      } else if (e.key === 'p' && !gameOver && !confirmExit) {
        // Only toggle pause on 'p' if not typing in an input
        if (document.activeElement?.tagName !== 'INPUT') {
          setPaused((p) => !p);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmExit, gameOver, requestExit]);

  const displayBest = Math.max(bestScore, score);

  return (
    <div
      className="fs-arcade"
      style={{
        '--fs-accent': game.accent,
        '--fs-bg': game.bg,
      }}
    >
      {/* Top Arcade HUD */}
      <header className="fs-hud">
        <div className="fs-hud-left">
          <button className="fs-exit-btn" onClick={requestExit}>
            <ArrowLeft size={16} />
            <span>ARCADE</span>
          </button>
          <div className="fs-title-group">
            <span className="fs-game-icon" style={{ background: game.bg }}>
              <PixelIcon art={game.art} size={26} />
            </span>
            <div>
              <h1>{game.name}</h1>
              <span className="fs-cat-tag">{game.category}</span>
            </div>
          </div>
        </div>

        <div className="fs-hud-center">
          <div className="hud-chip">
            <small>SCORE</small>
            <strong>{score.toLocaleString()}</strong>
          </div>
          <div className="hud-chip best">
            <small>
              <Trophy size={10} /> BEST
            </small>
            <strong>{displayBest.toLocaleString()}</strong>
          </div>
          {hudInfo.lives !== undefined && (
            <div className="hud-chip lives">
              <small>{hudInfo.livesLabel || 'LIVES'}</small>
              <strong>
                {!hudInfo.livesLabel && <Heart size={12} fill="#ef4444" color="#ef4444" />} {hudInfo.lives}
              </strong>
            </div>
          )}
          {hudInfo.timer !== undefined && (
            <div className="hud-chip">
              <small>
                <Clock size={10} /> TIME
              </small>
              <strong>{hudInfo.timer}s</strong>
            </div>
          )}
          {hudInfo.level !== undefined && (
            <div className="hud-chip">
              <small>{hudInfo.levelLabel || 'LVL'}</small>
              <strong>{hudInfo.level}</strong>
            </div>
          )}
        </div>

        <div className="fs-hud-right">
          <button
            className="hud-icon-btn"
            onClick={() => {
              sound.play('click');
              setPaused((p) => !p);
            }}
            disabled={Boolean(gameOver)}
            title={paused ? 'Resume' : 'Pause'}
          >
            {paused ? <Play size={15} fill="currentColor" /> : <Pause size={15} />}
            <span className="hide-sm">{paused ? 'Resume' : 'Pause'}</span>
          </button>
          <button className="hud-icon-btn" onClick={handleRestart} title="Restart">
            <RotateCcw size={15} />
            <span className="hide-sm">Restart</span>
          </button>
          <button
            className="hud-icon-btn"
            onClick={onToggleSound}
            title={soundOn ? 'Sound On' : 'Sound Off'}
          >
            {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
          <button
            className="hud-icon-btn mobile-howto-toggle"
            onClick={() => setShowHowToMobile((s) => !s)}
            title="How to Play"
          >
            <HelpCircle size={15} />
          </button>
        </div>
      </header>

      {/* Main Centered Playfield + Right How-To-Play Panel */}
      <main className="fs-stage">
        <div className="fs-layout">
          <div
            className="fs-cabinet-frame"
            style={{ position: 'relative' }}
            onPointerDown={onTouchPadDown}
            onPointerDownCapture={(e) => {
              if (e.target.closest?.('.diff-chips')) return;
              if (!started && !gameOver && !confirmExit) {
                sound.play('start');
                setStarted(true);
                // The tap that dismisses the start gate shouldn't also count as a move
                // (e.g. "TOO SOON" in Reaction Test), mirroring how the start key is ignored.
                swallowClickRef.current = true;
                setTimeout(() => { swallowClickRef.current = false; }, 500);
              }
            }}
            onClickCapture={(e) => {
              if (swallowClickRef.current) {
                swallowClickRef.current = false;
                e.stopPropagation();
                e.preventDefault();
              }
            }}
          >
            <GameRouter
              key={`${game.id}-${runId}-${difficulty}`}
              difficulty={difficulty}
              game={game}
              score={score}
              setScore={setScore}
              bestScore={displayBest}
              paused={paused || !started || confirmExit || Boolean(gameOver)}
              onGameOver={handleGameOver}
              setHudInfo={setHudInfo}
            />
            {!started && !gameOver && !confirmExit && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'grid',
                  placeItems: 'center',
                  pointerEvents: 'none',
                  zIndex: 12,
                }}
              >
                <div
                  style={{
                    background: 'rgba(15, 23, 42, 0.86)',
                    border: '2px solid #4ade80',
                    padding: '12px 18px',
                    textAlign: 'center',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
                    maxWidth: '88%',
                  }}
                >
                  <div style={{ color: '#4ade80', fontFamily: 'var(--pixel-font)', fontSize: 13, marginBottom: 6 }}>
                    {game.name.toUpperCase()} READY
                  </div>
                  {isDaily && (
                    <div style={{ color: '#facc15', fontFamily: 'var(--mono-font)', fontSize: 10, fontWeight: 700, marginBottom: 6 }}>
                      ★ TODAY&apos;S DAILY CHALLENGE ★
                    </div>
                  )}
                  {game.difficulty && (
                    <div className="diff-chips" role="group" aria-label="Difficulty">
                      {['easy', 'normal', 'hard'].map((d) => (
                        <button
                          key={d}
                          className={difficulty === d ? 'active' : ''}
                          onClick={() => {
                            sound.play('click');
                            setDifficulty(game.id, d);
                            setDifficultyState(d);
                          }}
                        >
                          {d.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  )}
                  <div style={{ color: '#f8fafc', fontFamily: 'var(--mono-font)', fontSize: 11, fontWeight: 700 }}>
                    PRESS ANY KEY OR TAP TO START
                  </div>
                </div>
              </div>
            )}
          </div>

          <aside className={`fs-howto-panel ${showHowToMobile ? 'mobile-open' : ''}`}>
            <div className="howto-head">
              <span className="howto-badge" style={{ background: game.bg }}>
                <PixelIcon art={game.art} size={32} />
              </span>
              <div>
                <small>HOW TO PLAY</small>
                <h3>{game.name}</h3>
              </div>
              <button
                className="howto-close-sm"
                onClick={() => setShowHowToMobile(false)}
                aria-label="Close How to Play"
              >
                <X size={16} />
              </button>
            </div>

            <div className="howto-block">
              <span className="howto-label">OBJECTIVE</span>
              <p>{game.description}</p>
            </div>

            <div className="howto-block">
              <span className="howto-label">CONTROLS</span>
              <div className="howto-controls-box">{game.controls}</div>
            </div>

            <div className="howto-block">
              <span className="howto-label">ARCADE TIPS</span>
              <ul className="howto-tips">
                <li>Press <strong>P</strong> anytime to Pause or Resume.</li>
                <li>Press <strong>ESC</strong> to return to the Arcade.</li>
                <li>Your personal best is saved automatically.</li>
              </ul>
            </div>
          </aside>
        </div>

        {/* Pause Overlay */}
        {paused && !confirmExit && !gameOver && (
          <div className="fs-overlay">
            <div className="fs-dialog">
              <span className="dialog-kicker">PAUSED</span>
              <h2>Take a Breather</h2>
              <p>{game.controls}</p>
              <div className="dialog-actions">
                <button
                  className="pixel-btn primary-btn"
                  onClick={() => {
                    sound.play('click');
                    setPaused(false);
                  }}
                >
                  <Play size={14} fill="currentColor" /> Resume
                </button>
                <button className="pixel-btn" onClick={handleRestart}>
                  <RotateCcw size={14} /> Restart
                </button>
                <button className="pixel-btn" onClick={onClose}>
                  Exit to Arcade
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Escape Confirmation Overlay */}
        {confirmExit && (
          <div className="fs-overlay">
            <div className="fs-dialog">
              <span className="dialog-kicker">GAME IN PROGRESS</span>
              <h2>Leave {game.name}?</h2>
              <p>Your current score of {score} will be saved if it beats your best.</p>
              <div className="dialog-actions">
                <button
                  className="pixel-btn primary-btn"
                  onClick={() => {
                    sound.play('click');
                    setConfirmExit(false);
                    setPaused(false);
                  }}
                >
                  Keep Playing
                </button>
                <button className="pixel-btn danger-btn" onClick={onClose}>
                  Exit Game
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Game Over Overlay */}
        {gameOver && (
          <div className="fs-overlay">
            <div className="fs-dialog">
              <span className="dialog-kicker">{game.name.toUpperCase()}</span>
              <h2>{gameOver.title}</h2>
              <div className="gameover-score-card">
                <div>
                  <small>FINAL SCORE</small>
                  <strong>{gameOver.finalScore.toLocaleString()}</strong>
                </div>
                <div>
                  <small>PERSONAL BEST</small>
                  <strong>{Math.max(bestScore, gameOver.finalScore).toLocaleString()}</strong>
                </div>
              </div>
              {gameOver.finalScore > 0 && gameOver.finalScore > (gameOver.prevBest || 0) ? (
                <div className="new-record-banner">
                  <Trophy size={13} /> NEW PERSONAL BEST!
                  {gameOver.prevBest > 0 && ` +${(gameOver.finalScore - gameOver.prevBest).toLocaleString()}`}
                </div>
              ) : (
                gameOver.prevBest > 0 && (
                  <div className="beat-best-hint">
                    {(gameOver.prevBest - gameOver.finalScore + 1).toLocaleString()} points to beat your best
                  </div>
                )
              )}
              {isDaily && <div className="beat-best-hint">Daily Challenge run saved · come back tomorrow to keep your streak</div>}
              <p>{gameOver.subtitle}</p>
              <div className="dialog-actions">
                <button className="pixel-btn primary-btn" onClick={handleRestart}>
                  <RotateCcw size={14} /> Play Again
                </button>
                <button className="pixel-btn btn-lime" onClick={handleShareScore}>
                  <Share2 size={14} /> Share on X
                </button>
                <button className="pixel-btn" onClick={onClose}>
                  Back to Arcade
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Bottom Controls Hint Bar */}
      <footer className="fs-footer">
        <span className="controls-hint">{game.controls}</span>
        <span className="esc-hint hide-sm">ESC to Exit · P to Pause</span>
      </footer>
    </div>
  );
}
