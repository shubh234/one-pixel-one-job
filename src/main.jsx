import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowUpRight, Copy, X, Check, Search, Users, Globe2, BriefcaseBusiness } from 'lucide-react';
import './style.css';

const KEY = 'onepixelonejob-world-v2';
const DEVICE_KEY = 'onepixelonejob-device';
const statuses = [
  { id: 'employed', label: 'Employed', color: '#72c79a', note: 'I have a job' },
  { id: 'freelance', label: 'Freelancing', color: '#83b7ed', note: 'I work for myself' },
  { id: 'looking', label: 'Looking for work', color: '#efbd62', note: 'I’m looking for a job' },
  { id: 'student', label: 'Student', color: '#bd9be8', note: 'I’m still learning' },
  { id: 'founder', label: 'Building something', color: '#e98d9b', note: 'I’m building my own thing' },
  { id: 'between', label: 'In between', color: '#a6a6a6', note: 'Figuring out what’s next' },
];
const land = [
  [[-168,70],[-150,72],[-132,62],[-124,50],[-117,32],[-106,23],[-98,17],[-84,9],[-77,8],[-80,25],[-97,28],[-105,48],[-124,55],[-130,70]],
  [[-52,60],[-42,82],[-20,78],[-28,60]], [[-81,12],[-68,10],[-50,-2],[-44,-20],[-54,-35],[-70,-55],[-78,-35],[-82,-5]],
  [[-11,72],[10,71],[32,60],[48,52],[42,38],[27,35],[12,44],[-5,48],[-11,60]],
  [[-18,36],[10,38],[34,31],[48,12],[40,-12],[30,-34],[17,-35],[2,-25],[-10,5],[-17,20]],
  [[30,70],[60,72],[90,68],[120,60],[145,55],[165,48],[155,35],[135,30],[122,18],[108,8],[95,8],[80,22],[65,25],[52,40],[40,48]],
  [[43,12],[52,12],[51,-12],[44,-25],[39,-18]], [[112,-11],[132,-10],[153,-25],[146,-40],[126,-44],[114,-30]],
  [[-8,58],[2,59],[0,51],[-6,50]], [[95,5],[120,8],[128,-4],[115,-10],[104,-5]], [[130,32],[143,44],[146,38],[137,30]],
  [[-180,-72],[-120,-72],[-60,-72],[0,-72],[60,-72],[120,-72],[180,-72],[180,-90],[-180,-90]]
];
const inside = (x,y,poly) => { let hit=false; for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if(((yi>y)!==(yj>y))&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)hit=!hit;}return hit; };
const cells=[];
for(let lat=-57;lat<=77;lat+=5)for(let lon=-177;lon<=177;lon+=5)if(land.some(p=>inside(lon+2.5,lat+2.5,p)))cells.push({lon,lat,x:(lon+180)/360*1000,y:(90-(lat+2.5))/180*500});
const getDeviceId=()=>{let id=localStorage.getItem(DEVICE_KEY);if(!id){id=crypto.randomUUID?.()||String(Date.now())+Math.random();localStorage.setItem(DEVICE_KEY,id);}return id;};
function readSaved(){try{return JSON.parse(localStorage.getItem(KEY))||{pixels:{},mine:null};}catch{return {pixels:{},mine:null};}}
function WorldMap({pixels,onInspect,onHoverEnd,onHoverMove,selectedIndex,filter}) {
  return <svg className="world-map" viewBox="0 0 1000 500" role="group" aria-label="Interactive pixel map of work situations around the world" onMouseLeave={onHoverEnd}>
    <defs><pattern id="map-grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M 25 0 L 0 0 0 25" fill="none" stroke="#292927" strokeWidth=".7"/></pattern></defs>
    <rect width="1000" height="500" fill="url(#map-grid)" opacity=".55"/>
    {cells.map((cell,i)=>{const entry=pixels[i],status=statuses.find(s=>s.id===entry?.status);return <rect key={i} x={cell.x+1} y={cell.y+1} width="5.2" height="5.2" rx="1" fill={status?.color||'#343431'} className={`map-pixel ${entry?'occupied':''} ${entry&&filter!=='all'&&entry.status!==filter?'filtered-out':''} ${selectedIndex===i?'inspected':''}`} onMouseEnter={event=>onInspect(i,event)} onMouseMove={event=>onHoverMove(i,event)} onClick={event=>onInspect(i,event)} aria-label={entry?`${status?.label}: ${entry.role||'role not shared'}, ${entry.country||'country not shared'}`:'Open pixel'}/>;})}
  </svg>;
}
function App(){
  const [saved,setSaved]=useState(readSaved);
  const [showForm,setShowForm]=useState(false),[status,setStatus]=useState('looking'),[country,setCountry]=useState(''),[role,setRole]=useState(''),[lookingFor,setLookingFor]=useState(''),[canOffer,setCanOffer]=useState(''),[linkedin,setLinkedin]=useState(''),[portfolio,setPortfolio]=useState(''),[github,setGithub]=useState('');
  const [toast,setToast]=useState(''),[showAbout,setShowAbout]=useState(false),[filter,setFilter]=useState('all'),[search,setSearch]=useState('');
  const [selectedIndex,setSelectedIndex]=useState(null),[loading,setLoading]=useState(false),[hover,setHover]=useState(null);
  const pixels=saved.pixels||{},mine=saved.mine;
  const entries=useMemo(()=>Object.entries(pixels).map(([index,value])=>({index:Number(index),...value})).filter(p=>!p.sample),[pixels]);
  const visibleEntries=useMemo(()=>entries.filter(p=>(filter==='all'||p.status===filter)&&(!search||[p.role,p.country,p.lookingFor,p.canOffer].join(' ').toLowerCase().includes(search.toLowerCase()))),[entries,filter,search]);
  const stats=useMemo(()=>{const counts=Object.fromEntries(statuses.map(s=>[s.id,entries.filter(p=>p.status===s.id).length]));const countries=new Set(entries.map(p=>p.country?.trim()).filter(Boolean));const roles=new Set(entries.map(p=>p.role?.trim()).filter(Boolean));return {counts,countries:countries.size,roles:roles.size,total:entries.length};},[entries]);
  useEffect(()=>{localStorage.setItem(KEY,JSON.stringify(saved));},[saved]);
  useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),2600);return()=>clearTimeout(t);},[toast]);
  const addPixel=()=>{if(mine){setToast('You’ve already added your pixel.');return;}const available=cells.map((_,i)=>i).filter(i=>!pixels[i]);if(!available.length){setToast('The map is full.');return;}const index=available[Math.floor(Math.random()*available.length)];const cleanUrl=value=>{const raw=value.trim();if(!raw)return '';try{const url=new URL(raw.startsWith('http://')||raw.startsWith('https://')?raw:'https://'+raw);return url.protocol==='http:'||url.protocol==='https:'?url.href:'';}catch{return '';}};const contribution={status,country:country.trim(),role:role.trim(),lookingFor:lookingFor.trim(),canOffer:canOffer.trim(),links:{linkedin:cleanUrl(linkedin),portfolio:cleanUrl(portfolio),github:cleanUrl(github)},createdAt:new Date().toISOString()};setSaved(prev=>({pixels:{...prev.pixels,[index]:contribution},mine:{...contribution,index}}));setSelectedIndex(index);setShowForm(false);setToast('Your pixel is on the map.');};
  const share=async()=>{const s=statuses.find(x=>x.id===mine?.status);const message=`I added my pixel to One Pixel, One Job. ${s?.label||''}${mine?.role?` · ${mine.role}`:''}${mine?.country?` · ${mine.country}`:''}\nAdd yours: ${location.href}`;try{if(navigator.share)await navigator.share({title:'One Pixel, One Job',text:message,url:location.href});else{await navigator.clipboard.writeText(message);setToast('Share text copied.');}}catch(e){if(e.name!=='AbortError')setToast('Could not share right now.');}};
  const copyLink=async()=>{try{await navigator.clipboard.writeText(location.href);setToast('Link copied.');}catch{setToast('Copy is not available.');}};
  const inspect=(index,event)=>{setSelectedIndex(index);if(event)setHover({index,x:event.clientX,y:event.clientY});};
  const selected=selectedIndex===null?null:pixels[selectedIndex];
  const selectedStatus=statuses.find(s=>s.id===selected?.status);
  const myStatus=statuses.find(s=>s.id===mine?.status);
  const topRoles=Object.entries(entries.reduce((acc,p)=>{if(p.role)acc[p.role]=(acc[p.role]||0)+1;return acc;},{})).sort((a,b)=>b[1]-a[1]).slice(0,4);
  return <main className="page">
    <header className="topbar"><a className="wordmark" href="#top">onepixel<span>.</span></a><button className="about-link" onClick={()=>setShowAbout(true)}>what is this?</button></header>
    <section className="hero" id="top">
      <div className="eyebrow"><span className="live-dot"/> A snapshot of work around the world</div>
      <h1>the world’s work.<br/><span>one pixel at a time.</span></h1>
      <p className="intro">See who’s working, searching, freelancing, studying, or building something.<br className="desktop"/> Add your pixel. Explore the people behind the numbers.</p>
      <div className="board-wrap">
        <div className="board-head"><span>GLOBAL WORK MAP</span><span>{stats.total.toLocaleString()} PEOPLE ON THE MAP</span></div>
        <div className="map-stage"><WorldMap pixels={pixels} onInspect={inspect} onHoverMove={(index,event)=>setHover({index,x:event.clientX,y:event.clientY})} onHoverEnd={()=>setHover(null)} selectedIndex={selectedIndex} filter={filter}/></div>
        <div className="legend">{statuses.map(s=><button key={s.id} className={filter===s.id?'legend-active':''} onClick={()=>setFilter(filter===s.id?'all':s.id)}><i style={{background:s.color}}/>{s.label}</button>)}</div>
        <p className="map-hint">{selected?selected.sample?'Preview pixel — add yours to make the map yours.':selectedStatus?.label+' · '+[selected.role,selected.country].filter(Boolean).join(' · '):'Hover over a pixel or tap it to see what that person needs and can offer.'}</p>
        {selected&&!selected.sample&&<div className="pixel-detail"><div className="pixel-detail-top"><span className="detail-dot" style={{background:selectedStatus?.color}}/><div><strong>{selected.role||selectedStatus?.label||'Community member'}</strong><small>{[selectedStatus?.label,selected.country].filter(Boolean).join(' · ')}</small></div><span className="pixel-number">PIXEL #{selectedIndex+1}</span></div>{selected.lookingFor&&<p><b>Looking for</b>{selected.lookingFor}</p>}{selected.canOffer&&<p><b>Can offer</b>{selected.canOffer}</p>}<div className="contact-links">{selected.links?.linkedin&&<a href={selected.links.linkedin} target="_blank" rel="noreferrer">LinkedIn <ArrowUpRight size={12}/></a>}{selected.links?.portfolio&&<a href={selected.links.portfolio} target="_blank" rel="noreferrer">Portfolio <ArrowUpRight size={12}/></a>}{selected.links?.github&&<a href={selected.links.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={12}/></a>}{!selected.links?.linkedin&&!selected.links?.portfolio&&!selected.links?.github&&<span className="no-contact">Anonymous · no contact link shared</span>}</div></div>}
      </div>
      <div className="action-area">{mine?<div className="your-pixel"><div className="success-line"><Check size={15}/> YOUR PIXEL IS ON THE MAP</div><div className="result"><span className="result-swatch" style={{background:myStatus?.color}}/><div><strong>{myStatus?.label}</strong><small>{[mine.role,mine.country].filter(Boolean).join(' · ')||'Your place on the map'}</small></div></div><div className="result-actions"><button className="primary" onClick={share}>Share your pixel <ArrowUpRight size={16}/></button><button className="secondary" onClick={copyLink}><Copy size={15}/> Copy link</button></div></div>:<><button className="primary contribute" onClick={()=>setShowForm(true)}>add your pixel <ArrowUpRight size={17}/></button><p className="no-account">No signup. No resume. Just one pixel.</p></>}</div>
    </section>
    <section className="insights">
      <div className="section-heading"><div><span className="eyebrow-left">THE COMMUNITY</span><h2>A little more than a map.</h2></div><span className="local-note">Live snapshot · {stats.total} contributions</span></div>
      <div className="stat-grid"><article className="stat-card"><Users/><strong>{stats.total.toLocaleString()}</strong><span>People represented</span></article><article className="stat-card"><Globe2/><strong>{stats.countries}</strong><span>Countries shared</span></article><article className="stat-card"><BriefcaseBusiness/><strong>{stats.roles}</strong><span>Different roles shared</span></article></div>
      <div className="explore-panel"><div className="explore-head"><div><h3>Explore people on the map</h3><p>Filter by work status or search a role or country.</p></div><div className="search-box"><Search size={15}/><input aria-label="Search roles or countries" placeholder="e.g. designer, India, referrals" value={search} onChange={e=>setSearch(e.target.value)}/></div></div>
        <div className="filter-row"><button className={filter==='all'?'filter-chip active':'filter-chip'} onClick={()=>setFilter('all')}>Everyone <b>{stats.total}</b></button>{statuses.map(s=><button key={s.id} className={filter===s.id?'filter-chip active':'filter-chip'} onClick={()=>setFilter(filter===s.id?'all':s.id)}><i style={{background:s.color}}/>{s.label}<b>{stats.counts[s.id]}</b></button>)}</div>
        <div className="people-list">{visibleEntries.slice(0,8).map(p=>{const s=statuses.find(x=>x.id===p.status);return <button className="person-row" key={p.index} onClick={()=>{setSelectedIndex(p.index);document.querySelector('.board-wrap')?.scrollIntoView({behavior:'smooth',block:'center'});}}><i style={{background:s?.color}}/><div><strong>{p.role||s?.label||'Community member'}</strong><small>{[s?.label,p.country].filter(Boolean).join(' · ')}</small></div><span>view pixel #{p.index+1} ↗</span></button>;})}{visibleEntries.length===0&&<p className="empty-state">No matching pixels yet. Try another search or status.</p>}{visibleEntries.length>8&&<p className="list-foot">Showing 8 of {visibleEntries.length} matching pixels.</p>}</div>
      </div>
      {topRoles.length>0&&<div className="role-strip"><span>ROLES SHARED</span>{topRoles.map(([name,count])=><span className="role-pill" key={name}>{name} <b>{count}</b></span>)}</div>}
      <p className="data-note">This version saves contributions in this browser only. A shared database is needed before these numbers represent the global community.</p>
    </section>
    <footer><span>ONE PIXEL, ONE JOB</span><span>For everyone figuring out work.</span></footer>
    {showForm&&<div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&setShowForm(false)}><section className="modal"><button className="close" onClick={()=>setShowForm(false)} aria-label="Close"><X size={19}/></button><div className="modal-kicker">YOUR TURN</div><h2>Where are you in your work life?</h2><p className="modal-copy">Choose your status, then say what help you need or can offer. Stay anonymous, or add a public contact link if you want people to reach you.</p><div className="status-list">{statuses.map(s=><button key={s.id} className={`status-option ${status===s.id?'selected':''}`} onClick={()=>setStatus(s.id)}><i style={{background:s.color}}/><span><b>{s.label}</b><small>{s.note}</small></span>{status===s.id&&<Check size={17}/>}</button>)}</div><label className="field-label">COUNTRY <span>OPTIONAL</span></label><input value={country} onChange={e=>setCountry(e.target.value)} placeholder="e.g. India" maxLength={40}/><label className="field-label">ROLE OR PROFESSION <span>OPTIONAL</span></label><input value={role} onChange={e=>setRole(e.target.value)} placeholder="e.g. Frontend developer" maxLength={50}/><label className="field-label">I'M LOOKING FOR <span>OPTIONAL</span></label><input value={lookingFor} onChange={e=>setLookingFor(e.target.value)} placeholder="e.g. remote React role, referrals" maxLength={100}/><label className="field-label">I CAN OFFER <span>OPTIONAL</span></label><input value={canOffer} onChange={e=>setCanOffer(e.target.value)} placeholder="e.g. resume reviews, mock interviews" maxLength={100}/><div className="optional-links"><div className="field-label">OPTIONAL CONTACT LINKS <span>ANONYMOUS BY DEFAULT</span></div><input value={linkedin} onChange={e=>setLinkedin(e.target.value)} placeholder="LinkedIn URL" maxLength={160}/><input value={portfolio} onChange={e=>setPortfolio(e.target.value)} placeholder="Portfolio or personal website" maxLength={160}/><input value={github} onChange={e=>setGithub(e.target.value)} placeholder="GitHub URL" maxLength={160}/></div><p className="privacy-note">No name, email, or resume. Contact links are optional and visible to everyone if added. Share only what you’re comfortable making public.</p><button className="primary modal-submit" onClick={addPixel}>place my pixel <ArrowUpRight size={17}/></button></section></div>}
    {showAbout&&<div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&setShowAbout(false)}><section className="modal about-modal"><button className="close" onClick={()=>setShowAbout(false)} aria-label="Close"><X size={19}/></button><div className="modal-kicker">A SMALL INTERNET EXPERIMENT</div><h2>The world’s work story, told by people.</h2><p className="modal-copy">Each pixel represents one person and their current work situation. Discover people who need the same help, or who can offer referrals, feedback, mentorship, and collaboration.</p><p className="modal-copy">Everyone is anonymous by default. People can choose to share LinkedIn, GitHub, or a portfolio link. Never add contact details you don't want public.</p><button className="primary modal-submit" onClick={()=>{setShowAbout(false);if(!mine)setShowForm(true);}}>add your pixel <ArrowUpRight size={17}/></button></section></div>}
    {hover&&pixels[hover.index]&&<div className="pixel-hover-card" style={{left:hover.x+14,top:hover.y+14}}><strong>{pixels[hover.index].role||statuses.find(s=>s.id===pixels[hover.index].status)?.label||'Community member'}</strong><span>{[statuses.find(s=>s.id===pixels[hover.index].status)?.label,pixels[hover.index].country].filter(Boolean).join(' · ')}</span>{pixels[hover.index].lookingFor&&<span><b>Looking for:</b> {pixels[hover.index].lookingFor}</span>}{pixels[hover.index].canOffer&&<span><b>Can offer:</b> {pixels[hover.index].canOffer}</span>}<small>Click to view contact options</small></div>}
    {toast&&<div className="toast">{toast}</div>}
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);
