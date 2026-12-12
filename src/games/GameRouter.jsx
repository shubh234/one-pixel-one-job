import React, { Suspense, lazy } from 'react';

const lazyGame = (loader, name) =>
  lazy(() => loader().then((m) => ({ default: m[name] })));

const GAME_COMPONENTS = {
  'snake': lazyGame(() => import('./arcade/SnakeGame'), 'SnakeGame'),
  'maze-chase': lazyGame(() => import('./arcade/MazeChaseGame'), 'MazeChaseGame'),
  'pong': lazyGame(() => import('./arcade/PongGame'), 'PongGame'),
  'brick-breaker': lazyGame(() => import('./arcade/BrickBreakerGame'), 'BrickBreakerGame'),
  'space-invaders': lazyGame(() => import('./arcade/SpaceInvadersGame'), 'SpaceInvadersGame'),
  'asteroids': lazyGame(() => import('./arcade/AsteroidsGame'), 'AsteroidsGame'),
  'frogger': lazyGame(() => import('./arcade/FroggerGame'), 'FroggerGame'),
  'galaga': lazyGame(() => import('./arcade/GalagaGame'), 'GalagaGame'),
  'missile-command': lazyGame(() => import('./arcade/MissileCommandGame'), 'MissileCommandGame'),
  'whack-a-mole': lazyGame(() => import('./arcade/WhackAMoleGame'), 'WhackAMoleGame'),

  'tetris': lazyGame(() => import('./puzzle/TetrisGame'), 'TetrisGame'),
  'minesweeper': lazyGame(() => import('./puzzle/MinesweeperGame'), 'MinesweeperGame'),
  '2048': lazyGame(() => import('./puzzle/Game2048'), 'Game2048'),
  'sudoku': lazyGame(() => import('./puzzle/SudokuGame'), 'SudokuGame'),
  'memory-match': lazyGame(() => import('./puzzle/MemoryMatchGame'), 'MemoryMatchGame'),
  'mahjong': lazyGame(() => import('./puzzle/MahjongSolitaireGame'), 'MahjongSolitaireGame'),
  'color-match': lazyGame(() => import('./puzzle/ColorMatchGame'), 'ColorMatchGame'),
  'lights-out': lazyGame(() => import('./puzzle/LightsOutGame'), 'LightsOutGame'),
  'number-puzzle': lazyGame(() => import('./puzzle/NumberPathGame'), 'NumberPathGame'),
  'sliding-puzzle': lazyGame(() => import('./puzzle/SlidingPuzzleGame'), 'SlidingPuzzleGame'),

  'pixel-racer': lazyGame(() => import('./racing/PixelRacerGame'), 'PixelRacerGame'),
  'top-down-racing': lazyGame(() => import('./racing/TopDownRacingGame'), 'TopDownRacingGame'),
  'mini-golf': lazyGame(() => import('./sports/MiniGolfGame'), 'MiniGolfGame'),
  'basketball': lazyGame(() => import('./sports/BasketballGame'), 'BasketballGame'),
  'penalty-shootout': lazyGame(() => import('./sports/PenaltyShootoutGame'), 'PenaltyShootoutGame'),
  'table-tennis': lazyGame(() => import('./sports/TableTennisGame'), 'TableTennisGame'),
  'air-hockey': lazyGame(() => import('./sports/AirHockeyGame'), 'AirHockeyGame'),
  'bowling': lazyGame(() => import('./sports/BowlingGame'), 'BowlingGame'),
  'pool': lazyGame(() => import('./sports/PoolGame'), 'PoolGame'),
  'skateboard-runner': lazyGame(() => import('./sports/SkateboardRunnerGame'), 'SkateboardRunnerGame'),

  'pixel-platformer': lazyGame(() => import('./adventure/PixelPlatformerGame'), 'PixelPlatformerGame'),
  'dungeon-escape': lazyGame(() => import('./adventure/DungeonEscapeGame'), 'DungeonEscapeGame'),
  'ninja-run': lazyGame(() => import('./adventure/NinjaRunGame'), 'NinjaRunGame'),
  'ladder-climber': lazyGame(() => import('./adventure/LadderClimberGame'), 'LadderClimberGame'),
  'treasure-hunt': lazyGame(() => import('./adventure/TreasureHuntGame'), 'TreasureHuntGame'),
  'cave-explorer': lazyGame(() => import('./adventure/CaveExplorerGame'), 'CaveExplorerGame'),
  'jump-quest': lazyGame(() => import('./adventure/JumpQuestGame'), 'JumpQuestGame'),
  'bomber-arena': lazyGame(() => import('./adventure/BomberArenaGame'), 'BomberArenaGame'),
  'tower-climber': lazyGame(() => import('./adventure/TowerClimberGame'), 'TowerClimberGame'),
  'ghost-escape': lazyGame(() => import('./adventure/GhostEscapeGame'), 'GhostEscapeGame'),

  'tic-tac-toe': lazyGame(() => import('./party/TicTacToeGame'), 'TicTacToeGame'),
  'rock-paper-scissors': lazyGame(() => import('./party/RockPaperScissorsGame'), 'RockPaperScissorsGame'),
  'connect-four': lazyGame(() => import('./party/ConnectFourGame'), 'ConnectFourGame'),
  'checkers': lazyGame(() => import('./party/CheckersGame'), 'CheckersGame'),
  'chess-puzzles': lazyGame(() => import('./party/ChessPuzzlesGame'), 'ChessPuzzlesGame'),
  'solitaire': lazyGame(() => import('./party/SolitaireGame'), 'SolitaireGame'),
  'simon-says': lazyGame(() => import('./party/SimonSaysGame'), 'SimonSaysGame'),
  'reaction-test': lazyGame(() => import('./party/ReactionTestGame'), 'ReactionTestGame'),
  'typing-sprint': lazyGame(() => import('./party/TypingSprintGame'), 'TypingSprintGame'),
  'guess-the-number': lazyGame(() => import('./party/GuessTheNumberGame'), 'GuessTheNumberGame'),

  'flappy-flight': lazyGame(() => import('./addictive/FlappyFlightGame'), 'FlappyFlightGame'),
  'doodle-climber': lazyGame(() => import('./addictive/DoodleClimberGame'), 'DoodleClimberGame'),
  'cookie-clicker': lazyGame(() => import('./addictive/CookieClickerGame'), 'CookieClickerGame'),
  'color-switch': lazyGame(() => import('./addictive/ColorSwitchGame'), 'ColorSwitchGame'),
  'stack-tower': lazyGame(() => import('./addictive/StackTowerGame'), 'StackTowerGame'),
  'spike-escape': lazyGame(() => import('./addictive/SpikeEscapeGame'), 'SpikeEscapeGame'),
  'one-button-jump': lazyGame(() => import('./addictive/OneButtonJumpGame'), 'OneButtonJumpGame'),
  'rhythm-tap': lazyGame(() => import('./addictive/RhythmTapGame'), 'RhythmTapGame'),
  'infinite-runner': lazyGame(() => import('./addictive/InfiniteRunnerGame'), 'InfiniteRunnerGame'),
  'perfect-timing': lazyGame(() => import('./addictive/PerfectTimingGame'), 'PerfectTimingGame'),

  'pac-dot-dash': lazyGame(() => import('./nostalgia/PacDotDashGame'), 'PacDotDashGame'),
  'duck-hunt': lazyGame(() => import('./nostalgia/DuckHuntGame'), 'DuckHuntGame'),
  'bubble-shooter': lazyGame(() => import('./nostalgia/BubbleShooterGame'), 'BubbleShooterGame'),
  'tamagotchi-pet': lazyGame(() => import('./nostalgia/TamagotchiPetGame'), 'TamagotchiPetGame'),
  'space-pinball': lazyGame(() => import('./nostalgia/SpacePinballGame'), 'SpacePinballGame'),
  'dig-dugger': lazyGame(() => import('./nostalgia/DigDuggerGame'), 'DigDuggerGame'),
  'qbert-hop': lazyGame(() => import('./nostalgia/QbertHopGame'), 'QbertHopGame'),
  'paperboy-delivery': lazyGame(() => import('./nostalgia/PaperboyGame'), 'PaperboyGame'),
  'balloon-fight': lazyGame(() => import('./nostalgia/BalloonFightGame'), 'BalloonFightGame'),
  'lode-runner': lazyGame(() => import('./nostalgia/LodeRunnerGame'), 'LodeRunnerGame'),
  'boulder-dash': lazyGame(() => import('./nostalgia/BoulderDashGame'), 'BoulderDashGame'),
  'centipede-blaster': lazyGame(() => import('./nostalgia/CentipedeGame'), 'CentipedeGame'),
  'lunar-lander': lazyGame(() => import('./nostalgia/LunarLanderGame'), 'LunarLanderGame'),
  'joust-knights': lazyGame(() => import('./nostalgia/JoustKnightsGame'), 'JoustKnightsGame'),
  'pipe-dream': lazyGame(() => import('./nostalgia/PipeDreamGame'), 'PipeDreamGame'),

  'word-scramble': lazyGame(() => import('./puzzles2/WordScrambleGame'), 'WordScrambleGame'),
  'hangman-arcade': lazyGame(() => import('./puzzles2/HangmanArcadeGame'), 'HangmanArcadeGame'),
  'math-sprint': lazyGame(() => import('./puzzles2/MathSprintGame'), 'MathSprintGame'),
  'mastermind-code': lazyGame(() => import('./puzzles2/MastermindCodeGame'), 'MastermindCodeGame'),
  'nonogram-picross': lazyGame(() => import('./puzzles2/NonogramPicrossGame'), 'NonogramPicrossGame'),
  'hexa-merge': lazyGame(() => import('./puzzles2/HexaMergeGame'), 'HexaMergeGame'),
  'match-3-gems': lazyGame(() => import('./puzzles2/Match3GemsGame'), 'Match3GemsGame'),
  'sokoban-crate': lazyGame(() => import('./puzzles2/SokobanCrateGame'), 'SokobanCrateGame'),
  'word-search': lazyGame(() => import('./puzzles2/WordSearchGame'), 'WordSearchGame'),
  'memory-sequence': lazyGame(() => import('./puzzles2/MemorySequenceGame'), 'MemorySequenceGame'),
  'odd-one-out': lazyGame(() => import('./puzzles2/OddOneOutGame'), 'OddOneOutGame'),
  'quick-sort': lazyGame(() => import('./puzzles2/QuickSortGame'), 'QuickSortGame'),
  'tower-of-hanoi': lazyGame(() => import('./puzzles2/TowerOfHanoiGame'), 'TowerOfHanoiGame'),

  'fruit-slicer': lazyGame(() => import('./addictive2/FruitSlicerGame'), 'FruitSlicerGame'),
  'suika-merge': lazyGame(() => import('./addictive2/SuikaMergeGame'), 'SuikaMergeGame'),
  'brick-dropper-1010': lazyGame(() => import('./addictive2/BrickDropper1010Game'), 'BrickDropper1010Game'),
  'helix-bounce': lazyGame(() => import('./addictive2/HelixBounceGame'), 'HelixBounceGame'),
  'knife-hit': lazyGame(() => import('./addictive2/KnifeHitGame'), 'KnifeHitGame'),
  'crossy-hop': lazyGame(() => import('./addictive2/CrossyHopGame'), 'CrossyHopGame'),
  'tap-dash': lazyGame(() => import('./addictive2/TapDashGame'), 'TapDashGame'),
  'gravity-flip': lazyGame(() => import('./addictive2/GravityFlipGame'), 'GravityFlipGame'),
  'orbit-dodge': lazyGame(() => import('./addictive2/OrbitDodgeGame'), 'OrbitDodgeGame'),
  'cannon-blast': lazyGame(() => import('./addictive2/CannonBlastGame'), 'CannonBlastGame'),
  'laser-reflect': lazyGame(() => import('./addictive2/LaserReflectGame'), 'LaserReflectGame'),
  'coin-dozer': lazyGame(() => import('./addictive2/CoinDozerGame'), 'CoinDozerGame'),
  'fishing-frenzy': lazyGame(() => import('./addictive2/FishingFrenzyGame'), 'FishingFrenzyGame'),
  'archery-target': lazyGame(() => import('./addictive2/ArcheryTargetGame'), 'ArcheryTargetGame'),
  'rope-swing': lazyGame(() => import('./addictive2/RopeSwingGame'), 'RopeSwingGame'),
  'beat-boxer': lazyGame(() => import('./addictive2/BeatBoxerGame'), 'BeatBoxerGame'),
  'zen-sand-pop': lazyGame(() => import('./addictive2/ZenSandPopGame'), 'ZenSandPopGame'),
  'dino-no-internet': lazyGame(() => import('./nostalgia/DinoNoInternetGame'), 'DinoNoInternetGame'),
  'super-plumber-bros': lazyGame(() => import('./adventure/SuperPlumberGame'), 'SuperPlumberGame'),
  'iron-fist-arena': lazyGame(() => import('./sports/IronFistFighterGame'), 'IronFistFighterGame'),
  'speed-hedgehog': lazyGame(() => import('./adventure/SpeedHedgehogGame'), 'SpeedHedgehogGame'),
  'metal-commando': lazyGame(() => import('./arcade/MetalCommandoGame'), 'MetalCommandoGame'),
  'nokia-cricket': lazyGame(() => import('./sports/NokiaCricketGame'), 'NokiaCricketGame'),
  'nokia-football': lazyGame(() => import('./sports/NokiaFootballGame'), 'NokiaFootballGame'),
  'nokia-bounce': lazyGame(() => import('./nostalgia/NokiaBounceGame'), 'NokiaBounceGame'),
  'space-impact': lazyGame(() => import('./nostalgia/SpaceImpactGame'), 'SpaceImpactGame'),
  'ski-free': lazyGame(() => import('./nostalgia/SkiFreeGame'), 'SkiFreeGame'),
  'dr-pixel': lazyGame(() => import('./nostalgia/DrPixelGame'), 'DrPixelGame'),
  'road-rash': lazyGame(() => import('./racing/RoadRashGame'), 'RoadRashGame'),
};

export function GameRouter(props) {
  const Component = GAME_COMPONENTS[props.game.slug];
  if (!Component) {
    return (
      <div className="board-panel">
        <p>Game module not found for {props.game.name}.</p>
      </div>
    );
  }
  return (
    <Suspense fallback={<div className="board-panel"><p className="pix">LOADING GAME...</p></div>}>
      <Component {...props} />
    </Suspense>
  );
}
