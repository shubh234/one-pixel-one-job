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
  const [started,setStarted]=useState(false),[score,setScore]=useState(0),[phase,setPhase]=useState('ready'),[time,setTime]=useState(180);
  const isClassic=['Snake','Pong','Brick Breaker','Space Invaders','Falling Blocks','Minesweeper','Memory Match','Tic-Tac-Toe'].includes(game.name);
  useEffect(()=>{if(!started||phase==='finished')return;const timer=setInterval(()=>setTime(t=>{if(t<=1){setPhase('finished');return 0;}return t-1;}),1000);return()=>clearInterval(timer);},[started,phase]);
  useEffect(()=>{if(phase==='finished')onScore(score);},[phase]);
  const endGame=React.useCallback(()=>setPhase('finished'),[]);
  const start=()=>{setScore(0);setTime(isClassic?180:30);setStarted(true);setPhase('playing');};
  return <div className="game-overlay" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><section className="game-window">
    <header className="game-window-head"><div><span className="window-dot"/><span className="window-dot"/><span className="window-dot"/><span className="window-label">NOW PLAYING / {game.name.toUpperCase()}</span></div><button className="window-close" onClick={onClose}><X size={18}/></button></header>
    <div className="game-window-content"><div className="game-title-row"><div><span className="kicker">{game.category.toUpperCase()} · GAME {String(game.id).padStart(2,'0')}</span><h2>{game.name}</h2><p>{game.description}</p></div><div className="score-box"><small>YOUR SCORE</small><strong>{score}</strong></div></div>
      <div className="game-stats"><span><Clock3 size={13}/> {time}s</span><span><Trophy size={13}/> BEST {highScore}</span><span>{isClassic?'CLASSIC MODE':'ARCADE MODE'}</span></div>
      <div className="playfield">
        {!started?<div className="ready-screen"><div className="ready-icon">{artFor(game)}</div><h3>Ready, player one?</h3><p>{game.description}</p><button className="play-button" onClick={start}><Play size={15} fill="currentColor"/> START GAME</button></div>:phase==='finished'?<div className="ready-screen"><div className="ready-icon">✳</div><h3>Game over.</h3><p>You scored <b>{score}</b> points. {score>highScore?'A new personal best!':'Fancy another round?'}</p><button className="play-button" onClick={start}>PLAY AGAIN ↗</button></div>:isClassic?<ClassicGame game={game} score={score} setScore={setScore} onEnd={endGame}/>:<QuickGame game={game} score={score} setScore={setScore}/>}
      </div>
      <div className="game-window-foot"><span>{isClassic?'ARROW KEYS / WASD / SPACE':'PLAY WITH YOUR MOUSE OR KEYBOARD'}</span><button onClick={start}><Shuffle size={13}/> RESTART</button><button onClick={()=>setSound(!sound)}>{sound?'SOUND ON':'SOUND OFF'}</button></div>
    </div>
  </section></div>;
}

function QuickGame({game,score,setScore}){
  const [target,setTarget]=useState(4),[answer,setAnswer]=useState(''),[number,setNumber]=useState(random(50)+1),[pattern,setPattern]=useState([0,2,1]),[step,setStep]=useState(0),[cells,setCells]=useState(Array(9).fill(null)),[phrase,setPhrase]=useState('the good old days'),[message,setMessage]=useState('Make your move.');
  const tap=()=>{setScore(score+1);setTarget(random(9));};
  if(game.type==='reaction')return <div className="quick-target"><p>{message}</p><button onClick={()=>{setScore(score+5);setMessage('Nice reflexes! +5');}}>TAP TO SCORE</button></div>;
  if(game.type==='target'||game.type==='puzzle')return <div className="target-grid">{Array.from({length:9},(_,i)=><button key={i} className={i===target?'target-hit':''} onClick={tap}>{i===target?'✳':''}</button>)}</div>;
  if(game.type==='sequence'||game.type==='memory')return <div className="sequence-grid">{Array.from({length:4},(_,i)=><button key={i} className={'sequence-'+i} onClick={()=>{if(i===pattern[step]){if(step===pattern.length-1){setScore(score+3);setStep(0);setPattern([random(4),random(4),random(4)]);}else setStep(step+1);}else{setStep(0);setMessage('Wrong tile. Try again.');}}}>{['●','◆','▲','■'][i]}</button>)}</div>;
  if(game.type==='tictactoe')return <div className="tic-grid">{cells.map((v,i)=><button key={i} onClick={()=>{if(v)return;const n=[...cells];n[i]='X';const free=n.map((x,j)=>x?null:j).filter(x=>x!==null);if(free.length)n[free[random(free.length)]]='O';setCells(n);setScore(score+1);if(n.every(Boolean))setCells(Array(9).fill(null));}}>{v||''}</button>)}</div>;
  if(game.type==='rps')return <div className="rps-row">{['✊','✋','✌️'].map((v,i)=><button key={i} onClick={()=>setScore(score+1)}>{v}</button>)}</div>;
  if(game.type==='guess'||game.type==='math'||game.type==='typing')return <div className="answer-area"><p>{game.type==='guess'?'Guess a number between 1 and 50':game.type==='math'?'What is 7 + 5?':'Type: '+phrase}</p><input value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Your answer"/><button onClick={()=>{const ok=game.type==='guess'?Number(answer)===number:game.type==='math'?Number(answer)===12:answer.trim().toLowerCase()===phrase;if(ok){setScore(score+(game.type==='typing'?5:1));setNumber(random(50)+1);setPhrase(phrases[random(phrases.length)]);}setMessage(ok?'Correct!':'Try again.');setAnswer('');}}>SUBMIT</button><small>{message}</small></div>;
  return <div className="quick-target"><p>{game.description}</p><button onClick={tap}>TAP TO PLAY · +1</button></div>;
}

const SHAPE_SET=[[[1,1,1,1]],[[1,1],[1,1]],[[0,1,0],[1,1,1]],[[1,0,0],[1,1,1]],[[0,0,1],[1,1,1]],[[1,1,0],[0,1,1]],[[0,1,1],[1,1,0]]];
const emptyBoard=()=>Array.from({length:20},()=>Array(10).fill(0));
const makeMines=()=>{const a=Array(81).fill(0),used=new Set();while(used.size<10)used.add(random(81));used.forEach(n=>a[n]=-1);return a;};
function ClassicGame({game,score,setScore,onEnd}){
  if(game.name==='Snake')return <SnakeGame score={score} setScore={setScore} onEnd={onEnd}/>;
  if(game.name==='Pong')return <PongGame score={score} setScore={setScore} onEnd={onEnd}/>;
  if(game.name==='Brick Breaker')return <BreakoutGame score={score} setScore={setScore} onEnd={onEnd}/>;
  if(game.name==='Space Invaders')return <InvadersGame score={score} setScore={setScore} onEnd={onEnd}/>;
  if(game.name==='Falling Blocks')return <TetrisGame score={score} setScore={setScore} onEnd={onEnd}/>;
  if(game.name==='Minesweeper')return <MinesGame score={score} setScore={setScore} onEnd={onEnd}/>;
  if(game.name==='Memory Match')return <MemoryGame score={score} setScore={setScore} onEnd={onEnd}/>;
  return <TicTacToeGame score={score} setScore={setScore} onEnd={onEnd}/>;
}
function SnakeGame({score,setScore,onEnd}){
  const [snake,setSnake]=useState([{x:8,y:7},{x:7,y:7},{x:6,y:7}]),[food,setFood]=useState({x:12,y:7}),[dir,setDir]=useState({x:1,y:0});
  const dirRef=React.useRef(dir);dirRef.current=dir;
  useEffect(()=>{const key=e=>{const m={ArrowUp:{x:0,y:-1},w:{x:0,y:-1},ArrowDown:{x:0,y:1},s:{x:0,y:1},ArrowLeft:{x:-1,y:0},a:{x:-1,y:0},ArrowRight:{x:1,y:0},d:{x:1,y:0}};const n=m[e.key];if(n){e.preventDefault();if(n.x!==-dirRef.current.x||n.y!==-dirRef.current.y)setDir(n);}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[]);
  useEffect(()=>{const t=setInterval(()=>{setSnake(old=>{const d=dirRef.current,head={x:old[0].x+d.x,y:old[0].y+d.y};if(head.x<0||head.x>=18||head.y<0||head.y>=14||old.some((p,i)=>i<old.length-1&&p.x===head.x&&p.y===head.y)){onEnd();return old;}const ate=head.x===food.x&&head.y===food.y,next=[head,...old];if(!ate)next.pop();else{setScore(s=>s+10);setFood({x:random(18),y:random(14)});}return next;});},135);return()=>clearInterval(t);},[food,onEnd,setScore]);
  return <div className="snake-game"><div className="snake-board">{Array.from({length:252},(_,i)=>{const x=i%18,y=Math.floor(i/18),head=snake[0].x===x&&snake[0].y===y,body=snake.some((p,j)=>j>0&&p.x===x&&p.y===y);return <i key={i} className={head?'snake-head':body?'snake-body':food.x===x&&food.y===y?'snake-food':''}/>})}</div><p>ARROW KEYS OR WASD · EAT THE DOTS · DON'T HIT YOURSELF</p><div className="touch-pad"><button onClick={()=>setDir({x:0,y:-1})}>↑</button><div><button onClick={()=>setDir({x:-1,y:0})}>←</button><button onClick={()=>setDir({x:0,y:1})}>↓</button><button onClick={()=>setDir({x:1,y:0})}>→</button></div></div></div>;
}
function PongGame({score,setScore,onEnd}){
  const [ball,setBall]=useState({x:50,y:45,vx:.65,vy:.5}),[paddle,setPaddle]=useState(50),[cpu,setCpu]=useState(50),[misses,setMisses]=useState(0);
  useEffect(()=>{const key=e=>{if(e.key==='ArrowLeft'||e.key==='a')setPaddle(p=>Math.max(8,p-7));if(e.key==='ArrowRight'||e.key==='d')setPaddle(p=>Math.min(92,p+7));};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[]);
  useEffect(()=>{const t=setInterval(()=>setBall(b=>{let x=b.x+b.vx,y=b.y+b.vy,vx=b.vx,vy=b.vy;if(x<2||x>98)vx=-vx;if(y<10&&Math.abs(x-cpu)<15)vy=Math.abs(vy);if(y<3)vy=-vy;if(y>88&&Math.abs(x-paddle)<15){vy=-Math.abs(vy);vx+=(x-paddle)*.025;setScore(s=>s+1);}if(y>100){setMisses(m=>{if(m>=2)onEnd();return m+1;});return {x:50,y:45,vx:(Math.random()>.5?1:-1)*.65,vy:.5};}if(y>72)setCpu(c=>c+(x-c)*.07);return {x,y,vx,vy};}),16);return()=>clearInterval(t);},[paddle,onEnd,setScore]);
  return <div className="pong-game"><div className="pong-score">MISSES {misses}/3</div><div className="pong-court"><i className="pong-midline"/><i className="pong-ball-live" style={{left:ball.x+'%',top:ball.y+'%'}}/><i className="pong-paddle cpu" style={{left:cpu+'%'}}/><i className="pong-paddle player" style={{left:paddle+'%'}}/></div><p>MOVE WITH ← → OR A / D · RETURN THE BALL</p><div className="touch-pad"><div><button onClick={()=>setPaddle(p=>Math.max(8,p-8))}>←</button><button onClick={()=>setPaddle(p=>Math.min(92,p+8))}>→</button></div></div></div>;
}
function BreakoutGame({score,setScore,onEnd}){
  const [bricks,setBricks]=useState(Array(35).fill(true)),[ball,setBall]=useState({x:50,y:72,vx:.55,vy:-.65}),[paddle,setPaddle]=useState(50),[lives,setLives]=useState(3);
  useEffect(()=>{const key=e=>{if(e.key==='ArrowLeft'||e.key==='a')setPaddle(p=>Math.max(10,p-6));if(e.key==='ArrowRight'||e.key==='d')setPaddle(p=>Math.min(90,p+6));};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[]);
  useEffect(()=>{const t=setInterval(()=>setBall(b=>{let x=b.x+b.vx,y=b.y+b.vy,vx=b.vx,vy=b.vy;if(x<2||x>98)vx=-vx;if(y<3)vy=Math.abs(vy);const bi=Math.floor(y/7)*7+Math.floor(x/14.3);if(y<35&&bi>=0&&bi<35&&bricks[bi]){const n=[...bricks];n[bi]=false;setBricks(n);setScore(s=>s+10);vy=-vy;if(n.every(v=>!v))onEnd();}if(y>88&&Math.abs(x-paddle)<13)vy=-Math.abs(vy);if(y>100){setLives(l=>{if(l<=1)onEnd();return l-1;});return {x:50,y:72,vx:.55,vy:-.65};}return {x,y,vx,vy};}),16);return()=>clearInterval(t);},[bricks,paddle,onEnd,setScore]);
  return <div className="breakout-game"><div className="breakout-status">LIVES {lives}</div><div className="breakout-board">{bricks.map((v,i)=><i key={i} className={v?'brick brick-'+Math.floor(i/7):'brick empty'}/ >)}<i className="breakout-ball" style={{left:ball.x+'%',top:ball.y+'%'}}/><i className="breakout-paddle" style={{left:paddle+'%'}}/></div><p>MOVE THE PADDLE WITH ← → OR A / D</p><div className="touch-pad"><div><button onClick={()=>setPaddle(p=>Math.max(10,p-8))}>←</button><button onClick={()=>setPaddle(p=>Math.min(90,p+8))}>→</button></div></div></div>;
}
function InvadersGame({score,setScore,onEnd}){
  const [player,setPlayer]=useState(50),[enemies,setEnemies]=useState(Array.from({length:24},(_,i)=>({x:12+(i%8)*10,y:12+Math.floor(i/8)*10}))),[bullets,setBullets]=useState([]),[direction,setDirection]=useState(1);
  useEffect(()=>{const key=e=>{if(e.key==='ArrowLeft'||e.key==='a')setPlayer(p=>Math.max(5,p-4));if(e.key==='ArrowRight'||e.key==='d')setPlayer(p=>Math.min(95,p+4));if(e.code==='Space'){e.preventDefault();setBullets(b=>[...b,{x:player,y:84}]);}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[player]);
  useEffect(()=>{const t=setInterval(()=>{setEnemies(old=>{const edge=old.some(v=>v.x>94||v.x<5);return old.map(v=>({x:v.x+(edge?-direction:direction)*.8,y:v.y+(edge?3:0)}));});setBullets(old=>{const next=old.map(b=>({...b,y:b.y-3})).filter(b=>b.y>0);setEnemies(es=>es.filter(en=>{const hit=next.some(b=>Math.abs(b.x-en.x)<4&&Math.abs(b.y-en.y)<4);if(hit)setScore(s=>s+10);return !hit;}));return next;});},80);return()=>clearInterval(t);},[direction,setScore]);
  useEffect(()=>{if(enemies.length===0)onEnd();},[enemies.length,onEnd]);
  return <div className="invaders-game"><div className="invaders-board">{enemies.map((e,i)=><i key={i} className="invader" style={{left:e.x+'%',top:e.y+'%'}}>✦</i>)}{bullets.map((b,i)=><i key={i} className="invader-shot" style={{left:b.x+'%',top:b.y+'%'}}/>)}<i className="invader-player" style={{left:player+'%'}}>▲</i></div><p>← → TO MOVE · SPACE TO FIRE</p><div className="touch-pad"><div><button onClick={()=>setPlayer(p=>Math.max(5,p-7))}>←</button><button onClick={()=>setBullets(b=>[...b,{x:player,y:84}])}>FIRE</button><button onClick={()=>setPlayer(p=>Math.min(95,p+7))}>→</button></div></div></div>;
}
function TetrisGame({score,setScore,onEnd}){
  const [board,setBoard]=useState(emptyBoard),[piece,setPiece]=useState(()=>({shape:SHAPE_SET[0],x:3,y:0}));
  const valid=(shape,x,y,b=board)=>shape.every((row,dy)=>row.every((v,dx)=>!v||(x+dx>=0&&x+dx<10&&y+dy<20&&(y+dy<0||!b[y+dy][x+dx]))));
  const rotate=shape=>shape[0].map((_,i)=>shape.map(row=>row[i]).reverse());
  const lock=p=>{const n=board.map(r=>[...r]);p.shape.forEach((row,dy)=>row.forEach((v,dx)=>{if(v&&p.y+dy>=0)n[p.y+dy][p.x+dx]=1;}));const full=n.filter(r=>r.every(Boolean)).length,kept=n.filter(r=>!r.every(Boolean));while(kept.length<20)kept.unshift(Array(10).fill(0));setBoard(kept);if(full)setScore(s=>s+full*100);const shape=SHAPE_SET[random(SHAPE_SET.length)],next={shape,x:3,y:0};if(!valid(shape,3,0,kept))onEnd();else setPiece(next);};
  useEffect(()=>{const key=e=>{if(e.key==='ArrowLeft'&&valid(piece.shape,piece.x-1,piece.y))setPiece(p=>({...p,x:p.x-1}));if(e.key==='ArrowRight'&&valid(piece.shape,piece.x+1,piece.y))setPiece(p=>({...p,x:p.x+1}));if(e.key==='ArrowDown'&&valid(piece.shape,piece.x,piece.y+1))setPiece(p=>({...p,y:p.y+1}));if(e.key==='ArrowUp'){const s=rotate(piece.shape);if(valid(s,piece.x,piece.y))setPiece(p=>({...p,shape:s}));}if(e.code==='Space'){e.preventDefault();let y=piece.y;while(valid(piece.shape,piece.x,y+1))y++;lock({...piece,y});}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[piece,board]);
  useEffect(()=>{const t=setInterval(()=>setPiece(p=>{if(valid(p.shape,p.x,p.y+1))return {...p,y:p.y+1};lock(p);return p;}),550);return()=>clearInterval(t);},[board,piece]);
  const cells=board.map(r=>[...r]);piece.shape.forEach((r,dy)=>r.forEach((v,dx)=>{if(v&&piece.y+dy>=0&&piece.y+dy<20&&piece.x+dx>=0&&piece.x+dx<10)cells[piece.y+dy][piece.x+dx]=2;}));
  return <div className="tetris-game"><div className="tetris-board">{cells.flat().map((v,i)=><i key={i} className={v?'tetris-cell filled-'+v:''}/>)}</div><p>← → MOVE · ↑ ROTATE · ↓ DROP · SPACE HARD DROP</p><div className="touch-pad"><div><button onClick={()=>valid(piece.shape,piece.x-1,piece.y)&&setPiece(p=>({...p,x:p.x-1}))}>←</button><button onClick={()=>setPiece(p=>({...p,shape:rotate(p.shape)}))}>ROTATE</button><button onClick={()=>valid(piece.shape,piece.x+1,piece.y)&&setPiece(p=>({...p,x:p.x+1}))}>→</button><button onClick={()=>valid(piece.shape,piece.x,piece.y+1)&&setPiece(p=>({...p,y:p.y+1}))}>↓</button></div></div></div>;
}
function MinesGame({score,setScore,onEnd}){
  const [mines]=useState(()=>makeMines()),[revealed,setRevealed]=useState([]),[flags,setFlags]=useState([]);
  const count=i=>[i-9,i+9,...(i%9?[i-1]:[]),...(i%9!==8?[i+1]:[]),...(i%9?[i-10]:[]),...(i%9!==8?[i-8]:[]),...(i%9?[i+8]:[]),...(i%9!==8?[i+10]:[])].filter(n=>n>=0&&n<81&&Math.abs((n%9)-(i%9))<=1).filter(n=>mines[n]===-1).length;
  const reveal=i=>{if(revealed.includes(i)||flags.includes(i))return;if(mines[i]===-1){onEnd();return;}const next=[...revealed,i];if(count(i)===0){[i-9,i+9,i-1,i+1].filter(n=>n>=0&&n<81&&Math.abs(n%9-i%9)<=1&&!next.includes(n)&&mines[n]!==-1).forEach(n=>next.push(n));}setRevealed(next);setScore(s=>s+1);if(next.length>=71)onEnd();};
  return <div className="mines-game"><p>10 MINES · CLICK TO REVEAL · RIGHT-CLICK TO FLAG</p><div className="mines-board">{mines.map((m,i)=><button key={i} className={revealed.includes(i)?'revealed':''} onContextMenu={e=>{e.preventDefault();setFlags(f=>f.includes(i)?f.filter(x=>x!==i):[...f,i]);}} onClick={()=>reveal(i)}>{flags.includes(i)?'⚑':revealed.includes(i)?m===-1?'✹':count(i)||'':''}</button>)}</div><small>Flags: {flags.length}/10</small></div>;
}
function MemoryGame({score,setScore,onEnd}){
  const [deck]=useState(()=>['🍒','🍋','🍇','🍉','⭐','🚀','🎮','👾','🍒','🍋','🍇','🍉','⭐','🚀','🎮','👾'].sort(()=>Math.random()-.5)),[open,setOpen]=useState([]),[matched,setMatched]=useState([]);
  useEffect(()=>{if(open.length!==2)return;const t=setTimeout(()=>{if(deck[open[0]]===deck[open[1]]){const n=[...matched,...open];setMatched(n);setScore(s=>s+20);if(n.length===16)onEnd();}setOpen([]);},650);return()=>clearTimeout(t);},[open]);
  return <div className="memory-game"><div className="memory-cards">{deck.map((v,i)=><button key={i} className={open.includes(i)||matched.includes(i)?'flipped':''} onClick={()=>{if(open.length<2&&!open.includes(i)&&!matched.includes(i))setOpen([...open,i]);}}>{open.includes(i)||matched.includes(i)?v:'?'}</button>)}</div><p>FIND ALL 8 MATCHING PAIRS</p></div>;
}
function TicTacToeGame({score,setScore,onEnd}){
  const [cells,setCells]=useState(Array(9).fill('')),[message,setMessage]=useState('Your turn — you are X.');
  const winner=b=>{for(const [a,c,d] of [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]])if(b[a]&&b[a]===b[c]&&b[a]===b[d])return b[a];return null;};
  const play=i=>{if(cells[i]||winner(cells))return;const n=[...cells];n[i]='X';if(winner(n)){setCells(n);setMessage('You win!');setScore(s=>s+100);onEnd();return;}const free=n.map((v,j)=>v?null:j).filter(v=>v!==null);if(!free.length){setCells(n);setMessage('Draw!');onEnd();return;}let move=free.find(j=>{const test=[...n];test[j]='O';return winner(test)==='O';});if(move===undefined)move=free.find(j=>{const test=[...n];test[j]='X';return winner(test)==='X';});if(move===undefined)move=free[random(free.length)];n[move]='O';setCells(n);if(winner(n)){setMessage('Computer wins this round.');onEnd();}else if(n.every(Boolean)){setMessage('Draw!');onEnd();}else setMessage('Your turn.');};
  return <div className="ttt-game"><p>{message}</p><div className="tic-grid">{cells.map((v,i)=><button key={i} onClick={()=>play(i)}>{v}</button>)}</div><button className="play-button" onClick={()=>{setCells(Array(9).fill(''));setMessage('Your turn — you are X.');}}>NEW ROUND</button></div>;
}

createRoot(document.getElementById('root')).render(<App/>);
