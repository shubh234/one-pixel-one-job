import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowUpRight, Copy, X, Check } from 'lucide-react';
import './style.css';

const KEY = 'onepixelonejob-world-v1';
const statuses = [
  { id: 'employed', label: 'Employed', color: '#72c79a', note: 'I have a job' },
  { id: 'freelance', label: 'Freelancing', color: '#83b7ed', note: 'I work for myself' },
  { id: 'looking', label: 'Looking for work', color: '#efbd62', note: 'I’m looking for a job' },
  { id: 'student', label: 'Student', color: '#bd9be8', note: 'I’m still learning' },
  { id: 'founder', label: 'Building something', color: '#e98d9b', note: 'I’m building my own thing' },
  { id: 'between', label: 'In between', color: '#a6a6a6', note: 'Figuring out what’s next' },
];

// Simplified continent outlines in longitude/latitude. The map is intentionally pixelated.
const land = [
  [[-168,70],[-150,72],[-132,62],[-124,50],[-117,32],[-106,23],[-98,17],[-84,9],[-77,8],[-80,25],[-97,28],[-105,48],[-124,55],[-130,70]],
  [[-52,60],[-42,82],[-20,78],[-28,60]],
  [[-81,12],[-68,10],[-50,-2],[-44,-20],[-54,-35],[-70,-55],[-78,-35],[-82,-5]],
  [[-11,72],[10,71],[32,60],[48,52],[42,38],[27,35],[12,44],[-5,48],[-11,60]],
  [[-18,36],[10,38],[34,31],[48,12],[40,-12],[30,-34],[17,-35],[2,-25],[-10,5],[-17,20]],
  [[30,70],[60,72],[90,68],[120,60],[145,55],[165,48],[155,35],[135,30],[122,18],[108,8],[95,8],[80,22],[65,25],[52,40],[40,48]],
  [[43,12],[52,12],[51,-12],[44,-25],[39,-18]],
  [[112,-11],[132,-10],[153,-25],[146,-40],[126,-44],[114,-30]],
  [[-8,58],[2,59],[0,51],[-6,50]],
  [[95,5],[120,8],[128,-4],[115,-10],[104,-5]],
  [[130,32],[143,44],[146,38],[137,30]],
  [[-180,-72],[-120,-72],[-60,-72],[0,-72],[60,-72],[120,-72],[180,-72],[180,-90],[-180,-90]]
];
const inside = (x, y, poly) => {
  let hit = false;
  for (let i=0,j=poly.length-1;i<poly.length;j=i++) {
    const [xi,yi]=poly[i], [xj,yj]=poly[j];
    if (((yi>y)!==(yj>y)) && x < (xj-xi)*(y-yi)/(yj-yi)+xi) hit=!hit;
  }
  return hit;
};
const cells = [];
for (let lat=-57; lat<=77; lat+=5) {
  for (let lon=-177; lon<=177; lon+=5) {
    if (land.some(poly=>inside(lon+2.5,lat+2.5,poly))) {
      cells.push({ lon, lat, x: (lon+180)/360*1000, y: (90-(lat+2.5))/180*500 });
    }
  }
}
const seeded = () => {
  const result = {};
  // A few muted sample pixels make the world map feel alive in the first preview.
  cells.forEach((cell,i) => {
    const n=(i*37+Math.floor(i/11)*13)%173;
    if(n<3) result[i]={status:['employed','freelance','looking','student','founder','between'][i%6],country:'',role:'',sample:true};
  });
  return result;
};
function readSaved() {
  try { const value=JSON.parse(localStorage.getItem(KEY)); return value?.pixels ? value : {pixels:seeded(),mine:null}; }
  catch { return {pixels:seeded(),mine:null}; }
}
function WorldMap({ pixels, onHover, onLeave }) {
  return <svg className="world-map" viewBox="0 0 1000 500" role="group" aria-label="Pixel map of people around the world">
    <defs><pattern id="map-grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M 25 0 L 0 0 0 25" fill="none" stroke="#292927" strokeWidth="0.7"/></pattern></defs>
    <rect width="1000" height="500" fill="url(#map-grid)" opacity=".55"/>
    {cells.map((cell,i) => {
      const entry=pixels[i], status=statuses.find(s=>s.id===entry?.status);
      return <rect key={i} x={cell.x+1} y={cell.y+1} width="5.2" height="5.2" rx="1"
        fill={status?.color || '#343431'} className={entry ? 'map-pixel occupied' : 'map-pixel'}
        onMouseEnter={e=>onHover({cell,entry,status,clientX:e.clientX,clientY:e.clientY})}
        onMouseMove={e=>onHover({cell,entry,status,clientX:e.clientX,clientY:e.clientY})}
        onMouseLeave={onLeave}
        aria-label={entry ? status?.label : 'Open pixel'}/>;
    })}
  </svg>;
}
function App() {
  const [saved,setSaved]=useState(readSaved);
  const pixels=saved.pixels;
  const mine=saved.mine;
  const [showForm,setShowForm]=useState(false);
  const [status,setStatus]=useState('looking');
  const [country,setCountry]=useState('');
  const [role,setRole]=useState('');
  const [toast,setToast]=useState('');
  const [showAbout,setShowAbout]=useState(false);
  const [hover,setHover]=useState(null);
  const total=useMemo(()=>Object.values(pixels).filter(p=>!p.sample).length,[pixels]);
  useEffect(()=>{localStorage.setItem(KEY,JSON.stringify(saved));},[saved]);
  useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),2400);return()=>clearTimeout(t);},[toast]);
  const addPixel=()=>{
    if(mine){setToast('You’ve already added your pixel.');return;}
    const available=cells.map((_,i)=>i).filter(i=>!pixels[i]);
    if(!available.length){setToast('The map is full. Thanks for being here.');return;}
    const index=available[Math.floor(Math.random()*available.length)];
    const contribution={status,country:country.trim(),role:role.trim()};
    setSaved(prev=>({pixels:{...prev.pixels,[index]:contribution},mine:{...contribution,index}}));
    setShowForm(false);setToast('Your pixel is on the map.');
  };
  const share=async()=>{
    const s=statuses.find(x=>x.id===mine?.status);
    const message=`I added my pixel to One Pixel, One Job. ${s?.label||''}${mine?.role?` · ${mine.role}`:''}${mine?.country?` · ${mine.country}`:''}\nOne pixel. One job.`;
    try{if(navigator.share)await navigator.share({title:'One Pixel, One Job',text:message,url:location.href});else{await navigator.clipboard.writeText(message+'\n'+location.href);setToast('Share text copied.');}}catch(e){if(e.name!=='AbortError')setToast('Could not share right now.');}
  };
  const copyLink=async()=>{try{await navigator.clipboard.writeText(location.href);setToast('Link copied.');}catch{setToast('Copy is not available in this browser.');}};
  const myStatus=statuses.find(s=>s.id===mine?.status);
  const handleHover=info=>setHover(info);
  return <main className="page">
    <header className="topbar"><a className="wordmark" href="#top">onepixel<span>.</span></a><button className="about-link" onClick={()=>setShowAbout(true)}>what is this?</button></header>
    <section className="hero" id="top">
      <div className="eyebrow"><span className="live-dot"/> A tiny experiment about work</div>
      <h1>one pixel.<br/><span>one job.</span></h1>
      <p className="intro">A little corner of the internet for everyone at work,<br className="desktop"/> looking for work, or figuring out what’s next.</p>
      <div className="board-wrap">
        <div className="board-head"><span>THE WORLD AT WORK</span><span>{total.toLocaleString()} PIXELS PLACED</span></div>
        <div className="map-stage" onMouseLeave={()=>setHover(null)}>
          <WorldMap pixels={pixels} onHover={handleHover} onLeave={()=>setHover(null)}/>
          {hover&&<div className="pixel-tooltip" style={{left:`clamp(8px, ${hover.clientX}px, calc(100% - 205px))`,top:`clamp(8px, ${hover.clientY}px, calc(100% - 90px))`}}>
            {hover.entry?<><b><i style={{background:hover.status?.color}}/>{hover.status?.label}</b><span>{[hover.entry.role,hover.entry.country].filter(Boolean).join(' · ')||'A person in the world of work'}</span></>:<><b>Open pixel</b><span>Everyone gets one.</span></>}
          </div>}
        </div>
        <div className="legend">{statuses.map(s=><span key={s.id}><i style={{background:s.color}}/>{s.label}</span>)}</div>
        <p className="map-hint">Hover over a pixel to see its story.</p>
      </div>
      <div className="action-area">
        {mine?<div className="your-pixel"><div className="success-line"><Check size={15}/> YOUR PIXEL IS ON THE MAP</div><div className="result"><span className="result-swatch" style={{background:myStatus?.color}}/><div><strong>{myStatus?.label}</strong><small>{[mine.role,mine.country].filter(Boolean).join(' · ')||'One of the people behind this map'}</small></div></div><div className="result-actions"><button className="primary" onClick={share}>Share your pixel <ArrowUpRight size={16}/></button><button className="secondary" onClick={copyLink}><Copy size={15}/> Copy link</button></div></div>:<><button className="primary contribute" onClick={()=>setShowForm(true)}>add your pixel <ArrowUpRight size={17}/></button><p className="no-account">No signup. No resume. Just one pixel.</p></>}
      </div>
    </section>
    <footer><span>ONE PIXEL, ONE JOB</span><span>Made for the people behind the numbers.</span></footer>
    {showForm&&<div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&setShowForm(false)}><section className="modal"><button className="close" onClick={()=>setShowForm(false)} aria-label="Close"><X size={19}/></button><div className="modal-kicker">YOUR TURN</div><h2>What’s your work story?</h2><p className="modal-copy">Choose the color that feels right. The details are optional.</p><div className="status-list">{statuses.map(s=><button key={s.id} className={`status-option ${status===s.id?'selected':''}`} onClick={()=>setStatus(s.id)}><i style={{background:s.color}}/><span><b>{s.label}</b><small>{s.note}</small></span>{status===s.id&&<Check size={17}/>}</button>)}</div><label className="field-label">COUNTRY <span>OPTIONAL</span></label><input value={country} onChange={e=>setCountry(e.target.value)} placeholder="e.g. India" maxLength={40}/><label className="field-label">WHAT DO YOU DO? <span>OPTIONAL</span></label><input value={role} onChange={e=>setRole(e.target.value)} placeholder="e.g. Product designer" maxLength={50}/><p className="privacy-note">Your country and role are visible when someone hovers over your pixel. Keep them general if you prefer.</p><button className="primary modal-submit" onClick={addPixel}>place my pixel <ArrowUpRight size={17}/></button></section></div>}
    {showAbout&&<div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&setShowAbout(false)}><section className="modal about-modal"><button className="close" onClick={()=>setShowAbout(false)} aria-label="Close"><X size={19}/></button><div className="modal-kicker">A SMALL INTERNET EXPERIMENT</div><h2>Everyone has a place in the picture.</h2><p className="modal-copy">One Pixel, One Job is a world map made of tiny pixels. Pick the color that represents your work life and add one pixel. That’s it.</p><p className="modal-copy">There are no profiles, no applications, and no competition. Just a snapshot of people and where they are right now.</p><button className="primary modal-submit" onClick={()=>{setShowAbout(false);if(!mine)setShowForm(true);}}>add your pixel <ArrowUpRight size={17}/></button></section></div>}
    {toast&&<div className="toast">{toast}</div>}
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);

