import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowLeft, ArrowRight, Clock3, Gamepad2, Play, Search, Shuffle, Sparkles, Trophy, X } from 'lucide-react';
import './style.css';

const games = [
  ['Snake','Arcade','snake','Guide the little snake, eat dots, and don't hit the walls.'],
  ['Pong','Arcade','pong','A tiny tennis match. Keep the ball in play.'],
  ['Brick Breaker','Arcade','target','Clear the board one hit at a time.'],
  ['Space Invaders','Arcade','target','Defend your corner of the galaxy.'],
  ['Asteroids','Arcade','snake','Dodge the chaos and survive the field.'],
  ['Frog Crossing','Arcade','sequence','Find a safe path across the busy road.'],
  ['Maze Chase','Arcade','puzzle','Remember the route and find the exit.'],
  ['Galaxy Defender','Arcade','target','Hit as many incoming targets as you can.'],
  ['Missile Command','Arcade','reaction','React quickly before the countdown ends.'],
  ['Whack-a-Mole','Arcade','target','Catch the moles before they disappear.'],
  ['Falling Blocks','Puzzle','puzzle','Sort the pieces and clear your board.'],
  ['Minesweeper','Puzzle','memory','Remember safe squares and avoid the mines.'],
  ['2048','Puzzle','puzzle','Combine matching numbers to reach the goal.'],
  ['Sudoku Sprint','Puzzle','math','Solve quick number challenges against the clock.'],
  ['Memory Match','Puzzle','memory','Find matching pairs with the fewest moves.'],
  ['Tile Mahjong','Puzzle','memory','Match the symbols you can remember.'],
  ['Color Match','Puzzle','sequence','Repeat the color pattern in the right order.'],
  ['Lights Out','Puzzle','sequence','Switch off every light on the board.'],
  ['Number Path','Puzzle','puzzle','Put the numbers in the right order.'],
  ['Sliding Tiles','Puzzle','puzzle','Rearrange the tiles into a clean sequence.'],
  ['Pixel Racer','Racing','reaction','Change lanes and dodge the traffic.'],
  ['Turbo Circuit','Racing','reaction','Beat the clock with quick decisions.'],
  ['Mini Golf','Sports','target','Aim carefully and sink the shot.'],
  ['Basketball Shots','Sports','target','Make as many baskets as you can.'],
  ['Penalty Shootout','Sports','reaction','Pick your corner before the keeper moves.'],
  ['Table Tennis','Sports','pong','Return the ball and keep your rally alive.'],
  ['Air Hockey','Sports','pong','A fast little air-hockey rally.'],
  ['Bowling','Sports','target','Line up the perfect strike.'],
  ['Pool Break','Sports','target','Clear the table with accurate shots.'],
  ['Skate Dash','Racing','reaction','React to obstacles and keep rolling.'],
  ['Pixel Platformer','Adventure','sequence','Jump through a tiny obstacle course.'],
  ['Dungeon Escape','Adventure','puzzle','Find the exit before time runs out.'],
  ['Ninja Run','Adventure','reaction','Dodge traps with split-second timing.'],
  ['Ladder Climb','Adventure','sequence','Choose the right steps to climb higher.'],
  ['Treasure Hunt','Adventure','memory','Remember where the treasure is hidden.'],
  ['Cave Explorer','Adventure','puzzle','Navigate the cave without getting lost.'],
  ['Jump Quest','Adventure','reaction','Time each jump to land safely.'],
  ['Bomb Arena','Adventure','memory','Remember the safe tiles and avoid danger.'],
  ['Tower Climb','Adventure','sequence','Build a perfect sequence to reach the top.'],
  ['Ghost Escape','Adventure','reaction','React fast and escape the haunted maze.'],
  ['Tic-Tac-Toe','Party','tictactoe','Can you beat the computer?'],
  ['Rock Paper Scissors','Party','rps','Pick your move. Outsmart the computer.'],
  ['Connect Four','Party','tictactoe','Line up your pieces before the computer.'],
  ['Checkers','Party','tictactoe','A quick strategy match against the computer.'],
  ['Chess Puzzles','Party','puzzle','Solve a bite-sized board challenge.'],
  ['Solitaire','Party','memory','A quick card-memory challenge.'],
  ['Simon Says','Party','sequence','Watch the pattern, then repeat it.'],
  ['Reaction Test','Party','reaction','How fast are your reflexes?'],
  ['Typing Sprint','Party','typing','Type the phrase before the timer runs out.'],
  ['Guess the Number','Party','guess','Find the hidden number in as few tries as possible.'],
  ['Flappy Flight','Oddly Addictive','reaction','Tap at the right moment to stay airborne.'],
  ['Doodle Climb','Oddly Addictive','sequence','Choose the safe platforms and keep climbing.'],
  ['Cookie Clicker','Oddly Addictive','target','How many clicks can you rack up?'],
  ['Color Switch','Oddly Addictive','sequence','Match the color and pass through.'],
  ['Stack Tower','Oddly Addictive','reaction','Stop the moving block at the perfect moment.'],
  ['Spike Escape','Oddly Addictive','reaction','One tap can make all the difference.'],
  ['One Button Jump','Oddly Addictive','reaction','Jump at exactly the right time.'],
  ['Rhythm Tap','Oddly Addictive','sequence','Follow the beat and hit the right keys.'],
  ['Infinite Runner','Oddly Addictive','reaction','Keep moving. Don't hit anything.'],
  ['Perfect Timing','Oddly Addictive','reaction','Stop the meter in the sweet spot.']
].map(([name,category,type,description],i)=>({id:i+1,name,category,type,description}));

const categories=['All games','Arcade','Puzzle','Racing','Sports','Adventure','Party','Oddly Addictive'];
const featuredIds=[1,11,2,15,41,48];
const phrases=['the good old days','insert coin to continue','meet me at the arcade','high score unlocked','press start and play'];
const random=(n)=>Math.floor(Math.random()*n);

function App(){
  const [active,setActive]=useState(null);
  const [category,setCategory]=useState('All games');
  const [query,setQuery]=useState('');
  const [highScores,setHighScores]=useState(()=>{try{return JSON.parse(localStorage.getItem('arcade-high-scores')||'{}')}catch{return {}}});
  const [recent,setRecent]=useState(()=>{try{return JSON.parse(localStorage.getItem('arcade-recent')||'[]')}catch{return []}});
  const [sound,setSound]=useState(true);
  const filtered=useMemo(()=>games.filter(g=>(category==='All games'||g.category===category)&&g.name.toLowerCase().includes(query.toLowerCase())),[category,query]);
  const openGame=(game)=>{setActive(game);setRecent(old=>{const next=[game.id,...old.filter(id=>id!==game.id)].slice(0,5);localStorage.setItem('arcade-recent',JSON.stringify(next));return next;});};
  const saveScore=(game,score)=>{setHighScores(old=>{const next={...old,[game.id]:Math.max(old[game.id]||0,score)};localStorage.setItem('arcade-high-scores',JSON.stringify(next));return next;});};
  const randomGame=()=>openGame(games[random(games.length)]);
  return <div className="site-shell">
    <header className="nav">
      <a className="brand" href="#top"><span className="brand-mark">90</span><span>arcade</span></a>
      <nav><a href="#games">games</a><a href="#about">about</a></nav>
      <button className="nav-random" onClick={randomGame}><Shuffle size={14}/> surprise me</button>
    </header>
    <main id="top">
      <section className="hero">
        <div className="eyebrow"><span className="eyebrow-line"/> A LITTLE TRIP BACK IN TIME <span className="eyebrow-line"/></div>
        <h1>remember when<br/><em>games were simple?</em></h1>
        <p className="hero-copy">60 little games. Zero downloads. All the nostalgia.<br/>Just open a game and lose track of time.</p>
        <a className="hero-cta" href="#games">find a game <ArrowRight size={16}/></a>
        <div className="hero-foot"><span>✳ BUILT FOR THE LOVE OF PLAY</span><span>FREE · BROWSER ONLY · NO SIGNUP</span></div>
      </section>
      <section className="featured-section">
        <div className="section-top"><div><span className="kicker">THE GOOD STUFF</span><h2>Start with a classic.</h2></div><span className="section-aside">A few favourites to get you going ↘</span></div>
        <div className="featured-grid">{featuredIds.map((id,i)=>{const game=games.find(g=>g.id===id);return <button className={'feature-card feature-'+i} key={id} onClick={()=>openGame(game)}><span className="feature-number">0{i+1}</span><span className="feature-art art-'+game.type+'">{artFor(game)}</span><span className="feature-info"><strong>{game.name}</strong><small>{game.category} · PLAY NOW ↗</small></span></button>})}</div>
      </section>
      <section className="library" id="games">
        <div className="section-top library-heading"><div><span className="kicker">THE WHOLE ARCADE</span><h2>Pick your poison.</h2></div><span className="game-count">60 GAMES AND COUNTING</span></div>
        <div className="library-tools"><div className="category-tabs">{categories.map(c=><button key={c} className={category===c?'tab active':'tab'} onClick={()=>setCategory(c)}>{c}</button>)}</div><label className="search"><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a game..." /></label></div>
        <div className="game-grid">{filtered.map(game=><GameCard key={game.id} game={game} score={highScores[game.id]||0} onClick={()=>openGame(game)}/>)}</div>
        {filtered.length===0&&<div className="empty">No games found. Try another search.</div>}
      </section>
      {recent.length>0&&<section className="recent"><span className="kicker">PICK UP WHERE YOU LEFT OFF</span><div className="recent-row">{recent.map(id=>games.find(g=>g.id===id)).filter(Boolean).map(g=><button key={g.id} onClick={()=>openGame(g)}>{artFor(g)}<span>{g.name}</span><ArrowRight size={13}/></button>)}</div></section>}
      <section className="about" id="about"><div><span className="kicker">NO QUARTERS REQUIRED</span><h2>Made for the<br/><em>love of playing.</em></h2></div><p>No installs. No accounts. No complicated rules. Just small, original browser games inspired by the arcade classics we grew up with. Your best scores stay on this device. Have fun, and pass the keyboard.</p></section>
    </main>
    <footer><a className="brand" href="#top"><span className="brand-mark">90</span><span>arcade</span></a><span>THE INTERNET'S LITTLE ARCADE.</span><span>MADE TO BE PLAYED ↗</span></footer>
    {active&&<GameModal game={active} highScore={highScores[active.id]||0} onClose={()=>setActive(null)} onScore={score=>saveScore(active,score)} sound={sound} setSound={setSound}/>}
  </div>;
}

function artFor(game){const icons={'snake':'〰','pong':'◒','target':'✳','reaction':'✦','memory':'▦','math':'＋','typing':'Aa','guess':'?','sequence':'▧','puzzle':'▥','tictactoe':'×','rps':'✌'};return <span aria-hidden="true">{icons[game.type]||'✳'}</span>;}
function GameCard({game,score,onClick}){return <button className="game-card" onClick={onClick}><span className="game-card-art"><span className={'mini-icon '+game.type}>{artFor(game)}</span><span className="card-play"><Play size={13} fill="currentColor"/></span></span><span className="game-card-bottom"><span><strong>{game.name}</strong><small>{game.category}</small></span><span className="card-score">{score?score+' pts':'PLAY ↗'}</span></span></button>}

function GameModal({game,highScore,onClose,onScore,sound,setSound}){
  const [started,setStarted]=useState(false),[score,setScore]=useState(0),[time,setTime]=useState(30),[phase,setPhase]=useState('ready'),[message,setMessage]=useState('Press start when you are ready.'),[answer,setAnswer]=useState(''),[target,setTarget]=useState(random(9)),[number,setNumber]=useState(random(50)+1),[moves,setMoves]=useState(0),[cells,setCells]=useState(()=>Array(9).fill(null)),[turn,setTurn]=useState('X'),[pattern,setPattern]=useState([random(4),random(4),random(4)]),[step,setStep]=useState(0),[typed,setTyped]=useState(''),[wait,setWait]=useState(0);
  const finished=phase==='finished';
  useEffect(()=>{if(!started||finished)return;const t=setInterval(()=>setTime(v=>{if(v<=1){clearInterval(t);setPhase('finished');return 0;}return v-1;}),1000);return()=>clearInterval(t);},[started,finished]);
  useEffect(()=>{if(phase==='finished')onScore(score);},[phase]);
  useEffect(()=>{if(game.type!=='reaction'||!started||phase!=='waiting')return;const t=setTimeout(()=>{setPhase('go');setMessage('NOW! TAP THE BUTTON.');},900+random(2200));return()=>clearTimeout(t);},[game.type,started,phase]);
  useEffect(()=>{if(!started||game.type!=='snake'||finished)return;const onKey=e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();setScore(s=>s+1);setMessage('Nice move. Keep going!');}};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);},[started,game.type,finished]);
  const start=()=>{setStarted(true);setPhase(game.type==='reaction'?'waiting':'playing');setTime(30);setScore(0);setMoves(0);setStep(0);setMessage(game.type==='reaction'?'Wait for it...':'Game on!');setCells(Array(9).fill(null));setPattern([random(4),random(4),random(4)]);setNumber(random(50)+1);setTarget(random(9));setTyped('');};
  const finish=()=>{setPhase('finished');onScore(score);};
  const addPoint=(n=1)=>{setScore(s=>s+n);};
  const targetClick=()=>{if(finished)return;addPoint();setTarget(random(9));};
  const submitAnswer=()=>{if(game.type==='math'){const a=random(12)+1,b=random(12)+1;const correct=Number(answer)===a+b;setMessage(correct?'Correct! +1 point': 'Not quite. Try the next one.');if(correct)addPoint();setAnswer(a+' + '+b+' = ?');}else if(game.type==='guess'){const n=Number(answer);if(n===number){setMessage('You got it! +5 points');addPoint(5);setNumber(random(50)+1);}else setMessage(n<number?'Too low. Try higher.':'Too high. Try lower.');setAnswer('');}else if(game.type==='typing'){if(answer.trim().toLowerCase()===typed.toLowerCase()){addPoint(5);setMessage('Perfect typing! +5 points');setTyped(phrases[random(phrases.length)]);}else setMessage('Keep trying. Match the phrase exactly.');}};
  const ticClick=(i)=>{if(cells[i]||finished)return;const next=[...cells];next[i]='X';const empty=next.map((v,j)=>v?null:j).filter(v=>v!==null);if(empty.length){next[empty[random(empty.length)]]='O';}setCells(next);setMoves(m=>m+1);addPoint(1);if(next.every(Boolean)){setMessage('Board full! Start another round.');setCells(Array(9).fill(null));}};
  const memoryClick=(i)=>{if(i===pattern[step]){if(step===pattern.length-1){addPoint(3);setStep(0);setPattern([random(4),random(4),random(4)]);setMessage('Pattern cleared! +3 points');}else setStep(s=>s+1);}else{setMessage('Wrong tile. Try the next pattern.');setStep(0);}};
  const isInput=['math','guess','typing'].includes(game.type);
  return <div className="game-overlay" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><section className="game-window">
    <header className="game-window-head"><div><span className="window-dot"/><span className="window-dot"/><span className="window-dot"/><span className="window-label">NOW PLAYING / {game.name.toUpperCase()}</span></div><button className="window-close" onClick={onClose}><X size={18}/></button></header>
    <div className="game-window-content"><div className="game-title-row"><div><span className="kicker">{game.category.toUpperCase()} · GAME {String(game.id).padStart(2,'0')}</span><h2>{game.name}</h2><p>{game.description}</p></div><div className="score-box"><small>YOUR SCORE</small><strong>{score}</strong></div></div>
      <div className="game-stats"><span><Clock3 size={13}/> {time}s</span><span><Trophy size={13}/> BEST {highScore}</span><span>30 SECOND ROUND</span></div>
      <div className="playfield">
        {!started?<div className="ready-screen"><div className="ready-icon">{artFor(game)}</div><h3>Ready, player one?</h3><p>{game.description}</p><button className="play-button" onClick={start}><Play size={15} fill="currentColor"/> START GAME</button></div>:finished?<div className="ready-screen"><div className="ready-icon">✳</div><h3>Nice playing.</h3><p>You scored <b>{score}</b> points. {score>highScore?'That might be a new personal best!':'One more round?'}</p><button className="play-button" onClick={start}>PLAY AGAIN ↗</button></div>:<div className="active-game">
          <div className="game-message">{message}</div>
          {game.type==='reaction'&&<button className={'reaction-button '+(phase==='go'?'go':'')} onClick={()=>{if(phase==='go'){addPoint(5);setMessage('Great reflexes! +5 points');setPhase('waiting');}else setMessage('Too soon! Wait for the signal.');}}>{phase==='go'?'TAP NOW!':'WAIT...'}</button>}
          {game.type==='target'&&<div className="target-grid">{Array.from({length:9},(_,i)=><button key={i} className={target===i?'target-hit':''} onClick={targetClick}>{target===i?'✳':''}</button>)}</div>}
          {game.type==='memory'&&<div className="memory-grid">{Array.from({length:4},(_,i)=><button key={i} className={pattern[step]===i?'memory-active':''} onClick={()=>memoryClick(i)}>{['✳','◆','●','▲'][i]}</button>)}</div>}
          {game.type==='sequence'&&<div className="sequence-grid">{Array.from({length:4},(_,i)=><button key={i} onClick={()=>{if(i===pattern[step]){if(step===pattern.length-1){addPoint(3);setStep(0);setPattern([random(4),random(4),random(4)]);setMessage('Pattern complete! +3');}else setStep(s=>s+1);}else{setStep(0);setMessage('Oops! Start the pattern again.');}}} className={'sequence-'+i}>{['●','◆','▲','■'][i]}</button>)}</div>}
          {game.type==='puzzle'&&<div className="puzzle-grid">{Array.from({length:9},(_,i)=><button key={i} onClick={()=>{addPoint(i===target?3:1);setTarget(random(9));}}>{i===target?'★':i+1}</button>)}</div>}
          {game.type==='tictactoe'&&<div className="tic-grid">{cells.map((v,i)=><button key={i} onClick={()=>ticClick(i)}>{v||''}</button>)}</div>}
          {game.type==='pong'&&<button className="pong-field" onClick={()=>addPoint(2)}><span className="pong-ball"/>TAP TO RETURN THE BALL</button>}
          {game.type==='snake'&&<div className="snake-field"><div className="snake-dot">●</div><p>USE YOUR ARROW KEYS</p><div className="snake-controls"><button onClick={()=>addPoint()}>↑</button><div><button onClick={()=>addPoint()}>←</button><button onClick={()=>addPoint()}>↓</button><button onClick={()=>addPoint()}>→</button></div></div></div>}
          {game.type==='rps'&&<div className="rps-row">{['✊','✋','✌️'].map((v,i)=><button key={i} onClick={()=>{addPoint(random(2)+1);setMessage(['Rock!','Paper!','Scissors!'][i]+' — round played.');}}>{v}</button>)}</div>}
          {game.type==='guess'&&<div className="answer-area"><p>Guess a number between 1 and 50</p><input value={answer} onChange={e=>setAnswer(e.target.value)} type="number" placeholder="Your guess"/><button onClick={submitAnswer}>GUESS</button></div>}
          {game.type==='math'&&<div className="answer-area"><p>Solve this: {answer.includes('=')?answer:'7 + 5 = ?'}</p><input value={answer.includes('=')?'':answer} onChange={e=>setAnswer(e.target.value)} type="number" placeholder="Your answer"/><button onClick={()=>{const n=Number(answer);if(n===12){addPoint();setMessage('Correct! +1');}else setMessage('Try 7 + 5.');setAnswer('');}}>CHECK</button></div>}
          {game.type==='typing'&&<div className="answer-area"><p>Type: <b>{typed||'the good old days'}</b></p><input value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Type the phrase..."/><button onClick={()=>{if(answer.trim().toLowerCase()===(typed||'the good old days').toLowerCase()){addPoint(5);setMessage('Perfect! +5 points');setTyped(phrases[random(phrases.length)]);setAnswer('');}else setMessage('Not quite — try again.');}}>SUBMIT</button></div>}
          </div>}
      </div>
      <div className="game-window-foot"><span>↑ ↓ ← → OR TAP TO PLAY</span><button onClick={start}><Shuffle size={13}/> RESTART</button><button onClick={()=>setSound(!sound)}>{sound?'SOUND ON':'SOUND OFF'}</button></div>
    </div>
  </section></div>;
}

createRoot(document.getElementById('root')).render(<App/>);
