import React from 'react';
import { SnakeGame } from './arcade/SnakeGame';
import { MazeChaseGame } from './arcade/MazeChaseGame';
import { PongGame } from './arcade/PongGame';
import { BrickBreakerGame } from './arcade/BrickBreakerGame';
import { SpaceInvadersGame } from './arcade/SpaceInvadersGame';
import { AsteroidsGame } from './arcade/AsteroidsGame';
import { FroggerGame } from './arcade/FroggerGame';
import { GalagaGame } from './arcade/GalagaGame';
import { MissileCommandGame } from './arcade/MissileCommandGame';
import { WhackAMoleGame } from './arcade/WhackAMoleGame';

import { TetrisGame } from './puzzle/TetrisGame';
import { MinesweeperGame } from './puzzle/MinesweeperGame';
import { Game2048 } from './puzzle/Game2048';
import { SudokuGame } from './puzzle/SudokuGame';
import { MemoryMatchGame } from './puzzle/MemoryMatchGame';
import { MahjongSolitaireGame } from './puzzle/MahjongSolitaireGame';
import { ColorMatchGame } from './puzzle/ColorMatchGame';
import { LightsOutGame } from './puzzle/LightsOutGame';
import { NumberPathGame } from './puzzle/NumberPathGame';
import { SlidingPuzzleGame } from './puzzle/SlidingPuzzleGame';

import { PixelRacerGame } from './racing/PixelRacerGame';
import { TopDownRacingGame } from './racing/TopDownRacingGame';
import { MiniGolfGame } from './sports/MiniGolfGame';
import { BasketballGame } from './sports/BasketballGame';
import { PenaltyShootoutGame } from './sports/PenaltyShootoutGame';
import { TableTennisGame } from './sports/TableTennisGame';
import { AirHockeyGame } from './sports/AirHockeyGame';
import { BowlingGame } from './sports/BowlingGame';
import { PoolGame } from './sports/PoolGame';
import { SkateboardRunnerGame } from './sports/SkateboardRunnerGame';

import { PixelPlatformerGame } from './adventure/PixelPlatformerGame';
import { DungeonEscapeGame } from './adventure/DungeonEscapeGame';
import { NinjaRunGame } from './adventure/NinjaRunGame';
import { LadderClimberGame } from './adventure/LadderClimberGame';
import { TreasureHuntGame } from './adventure/TreasureHuntGame';
import { CaveExplorerGame } from './adventure/CaveExplorerGame';
import { JumpQuestGame } from './adventure/JumpQuestGame';
import { BomberArenaGame } from './adventure/BomberArenaGame';
import { TowerClimberGame } from './adventure/TowerClimberGame';
import { GhostEscapeGame } from './adventure/GhostEscapeGame';

import { TicTacToeGame } from './party/TicTacToeGame';
import { RockPaperScissorsGame } from './party/RockPaperScissorsGame';
import { ConnectFourGame } from './party/ConnectFourGame';
import { CheckersGame } from './party/CheckersGame';
import { ChessPuzzlesGame } from './party/ChessPuzzlesGame';
import { SolitaireGame } from './party/SolitaireGame';
import { SimonSaysGame } from './party/SimonSaysGame';
import { ReactionTestGame } from './party/ReactionTestGame';
import { TypingSprintGame } from './party/TypingSprintGame';
import { GuessTheNumberGame } from './party/GuessTheNumberGame';

import { FlappyFlightGame } from './addictive/FlappyFlightGame';
import { DoodleClimberGame } from './addictive/DoodleClimberGame';
import { CookieClickerGame } from './addictive/CookieClickerGame';
import { ColorSwitchGame } from './addictive/ColorSwitchGame';
import { StackTowerGame } from './addictive/StackTowerGame';
import { SpikeEscapeGame } from './addictive/SpikeEscapeGame';
import { OneButtonJumpGame } from './addictive/OneButtonJumpGame';
import { RhythmTapGame } from './addictive/RhythmTapGame';
import { InfiniteRunnerGame } from './addictive/InfiniteRunnerGame';
import { PerfectTimingGame } from './addictive/PerfectTimingGame';

import { PacDotDashGame } from './nostalgia/PacDotDashGame';
import { DuckHuntGame } from './nostalgia/DuckHuntGame';
import { BubbleShooterGame } from './nostalgia/BubbleShooterGame';
import { TamagotchiPetGame } from './nostalgia/TamagotchiPetGame';
import { SpacePinballGame } from './nostalgia/SpacePinballGame';
import { DigDuggerGame } from './nostalgia/DigDuggerGame';
import { QbertHopGame } from './nostalgia/QbertHopGame';
import { PaperboyGame } from './nostalgia/PaperboyGame';
import { BalloonFightGame } from './nostalgia/BalloonFightGame';
import { LodeRunnerGame } from './nostalgia/LodeRunnerGame';
import { BoulderDashGame } from './nostalgia/BoulderDashGame';
import { CentipedeGame } from './nostalgia/CentipedeGame';
import { LunarLanderGame } from './nostalgia/LunarLanderGame';
import { JoustKnightsGame } from './nostalgia/JoustKnightsGame';
import { PipeDreamGame } from './nostalgia/PipeDreamGame';
import { DinoNoInternetGame } from './nostalgia/DinoNoInternetGame';
import { SuperPlumberGame } from './adventure/SuperPlumberGame';
import { IronFistFighterGame } from './sports/IronFistFighterGame';
import { SpeedHedgehogGame } from './adventure/SpeedHedgehogGame';
import { MetalCommandoGame } from './arcade/MetalCommandoGame';
import { NokiaCricketGame } from './sports/NokiaCricketGame';
import { NokiaFootballGame } from './sports/NokiaFootballGame';
import { NokiaBounceGame } from './nostalgia/NokiaBounceGame';
import { SpaceImpactGame } from './nostalgia/SpaceImpactGame';
import { SkiFreeGame } from './nostalgia/SkiFreeGame';
import { DrPixelGame } from './nostalgia/DrPixelGame';
import { RoadRashGame } from './racing/RoadRashGame';

import { WordScrambleGame } from './puzzles2/WordScrambleGame';
import { HangmanArcadeGame } from './puzzles2/HangmanArcadeGame';
import { MathSprintGame } from './puzzles2/MathSprintGame';
import { MastermindCodeGame } from './puzzles2/MastermindCodeGame';
import { NonogramPicrossGame } from './puzzles2/NonogramPicrossGame';
import { HexaMergeGame } from './puzzles2/HexaMergeGame';
import { Match3GemsGame } from './puzzles2/Match3GemsGame';
import { SokobanCrateGame } from './puzzles2/SokobanCrateGame';
import { WordSearchGame } from './puzzles2/WordSearchGame';
import { MemorySequenceGame } from './puzzles2/MemorySequenceGame';
import { OddOneOutGame } from './puzzles2/OddOneOutGame';
import { QuickSortGame } from './puzzles2/QuickSortGame';
import { TowerOfHanoiGame } from './puzzles2/TowerOfHanoiGame';

import { FruitSlicerGame } from './addictive2/FruitSlicerGame';
import { SuikaMergeGame } from './addictive2/SuikaMergeGame';
import { BrickDropper1010Game } from './addictive2/BrickDropper1010Game';
import { HelixBounceGame } from './addictive2/HelixBounceGame';
import { KnifeHitGame } from './addictive2/KnifeHitGame';
import { CrossyHopGame } from './addictive2/CrossyHopGame';
import { TapDashGame } from './addictive2/TapDashGame';
import { GravityFlipGame } from './addictive2/GravityFlipGame';
import { OrbitDodgeGame } from './addictive2/OrbitDodgeGame';
import { CannonBlastGame } from './addictive2/CannonBlastGame';
import { LaserReflectGame } from './addictive2/LaserReflectGame';
import { CoinDozerGame } from './addictive2/CoinDozerGame';
import { FishingFrenzyGame } from './addictive2/FishingFrenzyGame';
import { ArcheryTargetGame } from './addictive2/ArcheryTargetGame';
import { RopeSwingGame } from './addictive2/RopeSwingGame';
import { BeatBoxerGame } from './addictive2/BeatBoxerGame';
import { ZenSandPopGame } from './addictive2/ZenSandPopGame';

const GAME_COMPONENTS = {
  'snake': SnakeGame,
  'maze-chase': MazeChaseGame,
  'pong': PongGame,
  'brick-breaker': BrickBreakerGame,
  'space-invaders': SpaceInvadersGame,
  'asteroids': AsteroidsGame,
  'frogger': FroggerGame,
  'galaga': GalagaGame,
  'missile-command': MissileCommandGame,
  'whack-a-mole': WhackAMoleGame,

  'tetris': TetrisGame,
  'minesweeper': MinesweeperGame,
  '2048': Game2048,
  'sudoku': SudokuGame,
  'memory-match': MemoryMatchGame,
  'mahjong': MahjongSolitaireGame,
  'color-match': ColorMatchGame,
  'lights-out': LightsOutGame,
  'number-puzzle': NumberPathGame,
  'sliding-puzzle': SlidingPuzzleGame,

  'pixel-racer': PixelRacerGame,
  'top-down-racing': TopDownRacingGame,
  'mini-golf': MiniGolfGame,
  'basketball': BasketballGame,
  'penalty-shootout': PenaltyShootoutGame,
  'table-tennis': TableTennisGame,
  'air-hockey': AirHockeyGame,
  'bowling': BowlingGame,
  'pool': PoolGame,
  'skateboard-runner': SkateboardRunnerGame,

  'pixel-platformer': PixelPlatformerGame,
  'dungeon-escape': DungeonEscapeGame,
  'ninja-run': NinjaRunGame,
  'ladder-climber': LadderClimberGame,
  'treasure-hunt': TreasureHuntGame,
  'cave-explorer': CaveExplorerGame,
  'jump-quest': JumpQuestGame,
  'bomber-arena': BomberArenaGame,
  'tower-climber': TowerClimberGame,
  'ghost-escape': GhostEscapeGame,

  'tic-tac-toe': TicTacToeGame,
  'rock-paper-scissors': RockPaperScissorsGame,
  'connect-four': ConnectFourGame,
  'checkers': CheckersGame,
  'chess-puzzles': ChessPuzzlesGame,
  'solitaire': SolitaireGame,
  'simon-says': SimonSaysGame,
  'reaction-test': ReactionTestGame,
  'typing-sprint': TypingSprintGame,
  'guess-the-number': GuessTheNumberGame,

  'flappy-flight': FlappyFlightGame,
  'doodle-climber': DoodleClimberGame,
  'cookie-clicker': CookieClickerGame,
  'color-switch': ColorSwitchGame,
  'stack-tower': StackTowerGame,
  'spike-escape': SpikeEscapeGame,
  'one-button-jump': OneButtonJumpGame,
  'rhythm-tap': RhythmTapGame,
  'infinite-runner': InfiniteRunnerGame,
  'perfect-timing': PerfectTimingGame,

  'pac-dot-dash': PacDotDashGame,
  'duck-hunt': DuckHuntGame,
  'bubble-shooter': BubbleShooterGame,
  'tamagotchi-pet': TamagotchiPetGame,
  'space-pinball': SpacePinballGame,
  'dig-dugger': DigDuggerGame,
  'qbert-hop': QbertHopGame,
  'paperboy-delivery': PaperboyGame,
  'balloon-fight': BalloonFightGame,
  'lode-runner': LodeRunnerGame,
  'boulder-dash': BoulderDashGame,
  'centipede-blaster': CentipedeGame,
  'lunar-lander': LunarLanderGame,
  'joust-knights': JoustKnightsGame,
  'pipe-dream': PipeDreamGame,

  'word-scramble': WordScrambleGame,
  'hangman-arcade': HangmanArcadeGame,
  'math-sprint': MathSprintGame,
  'mastermind-code': MastermindCodeGame,
  'nonogram-picross': NonogramPicrossGame,
  'hexa-merge': HexaMergeGame,
  'match-3-gems': Match3GemsGame,
  'sokoban-crate': SokobanCrateGame,
  'word-search': WordSearchGame,
  'memory-sequence': MemorySequenceGame,
  'odd-one-out': OddOneOutGame,
  'quick-sort': QuickSortGame,
  'tower-of-hanoi': TowerOfHanoiGame,

  'fruit-slicer': FruitSlicerGame,
  'suika-merge': SuikaMergeGame,
  'brick-dropper-1010': BrickDropper1010Game,
  'helix-bounce': HelixBounceGame,
  'knife-hit': KnifeHitGame,
  'crossy-hop': CrossyHopGame,
  'tap-dash': TapDashGame,
  'gravity-flip': GravityFlipGame,
  'orbit-dodge': OrbitDodgeGame,
  'cannon-blast': CannonBlastGame,
  'laser-reflect': LaserReflectGame,
  'coin-dozer': CoinDozerGame,
  'fishing-frenzy': FishingFrenzyGame,
  'archery-target': ArcheryTargetGame,
  'rope-swing': RopeSwingGame,
  'beat-boxer': BeatBoxerGame,
  'zen-sand-pop': ZenSandPopGame,
  'dino-no-internet': DinoNoInternetGame,
  'super-plumber-bros': SuperPlumberGame,
  'iron-fist-arena': IronFistFighterGame,
  'speed-hedgehog': SpeedHedgehogGame,
  'metal-commando': MetalCommandoGame,
  'nokia-cricket': NokiaCricketGame,
  'nokia-football': NokiaFootballGame,
  'nokia-bounce': NokiaBounceGame,
  'space-impact': SpaceImpactGame,
  'ski-free': SkiFreeGame,
  'dr-pixel': DrPixelGame,
  'road-rash': RoadRashGame,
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
  return <Component {...props} />;
}
