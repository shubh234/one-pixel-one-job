import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowUpRight, Copy, X, Check, Globe2 } from 'lucide-react';
import './style.css';

const SIZE = 32;
const KEY = 'onepixelonejob-v1';
const statuses = [
  { id: 'employed', label: 'Employed', color: '#72c79a', note: 'I have a job' },
  { id: 'freelance', label: 'Freelancing', color: '#83b7ed', note: 'I work for myself' },
  { id: 'looking', label: 'Looking for work', color: '#efbd62', note: 'I’m looking for a job' },
  { id: 'student', label: 'Student', color: '#bd9be8', note: 'I’m still learning' },
  { id: 'founder', label: 'Building something', color: '#e98d9b', note: 'I’m building my own thing' },
  { id: 'between', label: 'In between', color: '#a6a6a6', note: 'Figuring out what’s next' },
];
const seed = Array.from({ length: SIZE * SIZE }, (_, i) => {
  const n = (i * 73 + Math.floor(i / SIZE) * 19) % 101;
  return n < 5 ? 'looking' : n < 18 ? 'employed' : n < 25 ? 'freelance' : n < 30 ? 'student' : n < 34 ? 'founder' : n < 38 ? 'between' : null;
});
function loadPixels() {
  try { const saved = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(saved?.pixels) ? saved.pixels : seed; }
  catch { return seed; }
}
function App() {
  const [pixels, setPixels] = useState(loadPixels);
  const [mine, setMine] = useState(() => { try { return JSON.parse(localStorage.getItem(KEY))?.mine || null; } catch { return null; } });
  const [showForm, setShowForm] = useState(false);
  const [status, setStatus] = useState('looking');
  const [country, setCountry] = useState('');
  const [role, setRole] = useState('');
  const [toast, setToast] = useState('');
  const [showAbout, setShowAbout] = useState(false);
  const total = useMemo(() => pixels.filter(Boolean).length, [pixels]);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify({ pixels, mine })); }, [pixels, mine]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2400); return () => clearTimeout(t); }, [toast]);
  const addPixel = () => {
    if (mine) { setToast('You’ve already added your pixel.'); return; }
    const next = [...pixels];
    let empty = next.map((v, i) => v === null ? i : -1).filter(i => i >= 0);
    let index = empty.length ? empty[Math.floor(Math.random() * empty.length)] : Math.floor(Math.random() * next.length);
    next[index] = status;
    const contribution = { index, status, country: country.trim(), role: role.trim() };
    setPixels(next); setMine(contribution); setShowForm(false); setToast('Your pixel is on the board.');
  };
  const share = async () => {
    const s = statuses.find(x => x.id === mine?.status);
    const text = `I added my pixel to One Pixel, One Job. ${s?.label || ''}${mine?.role ? ` · ${mine.role}` : ''}${mine?.country ? ` · ${mine.country}` : ''}\nOne pixel. One job.`;
    try { if (navigator.share) await navigator.share({ title: 'One Pixel, One Job', text, url: location.href }); else { await navigator.clipboard.writeText(text + '\n' + location.href); setToast('Share text copied.'); } }
    catch (e) { if (e.name !== 'AbortError') setToast('Could not share right now.'); }
  };
  const copyLink = async () => { try { await navigator.clipboard.writeText(location.href); setToast('Link copied.'); } catch { setToast('Copy is not available in this browser.'); } };
  const myStatus = statuses.find(s => s.id === mine?.status);
  return <main className="page">
    <header className="topbar"><a className="wordmark" href="#top">onepixel<span>.</span></a><button className="about-link" onClick={() => setShowAbout(true)}>what is this?</button></header>
    <section className="hero" id="top">
      <div className="eyebrow"><span className="live-dot"/> A tiny experiment about work</div>
      <h1>one pixel.<br/><span>one job.</span></h1>
      <p className="intro">A little corner of the internet for everyone at work,<br className="desktop"/> looking for work, or figuring out what’s next.</p>
      <div className="board-wrap">
        <div className="board-head"><span>THE WORLD AT WORK</span><span>{total.toLocaleString()} / {SIZE * SIZE} PIXELS</span></div>
        <div className="pixel-board" role="img" aria-label="A shared mosaic of work statuses">
          {pixels.map((value, i) => <div key={i} className="pixel" style={{ background: value ? statuses.find(s => s.id === value)?.color : 'var(--empty)' }} title={value ? statuses.find(s => s.id === value)?.label : 'An open pixel'} />)}
        </div>
        <div className="legend">{statuses.map(s => <span key={s.id}><i style={{ background: s.color }}/>{s.label}</span>)}</div>
      </div>
      <div className="action-area">
        {mine ? <div className="your-pixel"><div className="success-line"><Check size={15}/> YOUR PIXEL IS ON THE BOARD</div><div className="result"><span className="result-swatch" style={{background:myStatus?.color}}/><div><strong>{myStatus?.label}</strong><small>{[mine.role, mine.country].filter(Boolean).join(' · ') || 'One of the people behind this canvas'}</small></div></div><div className="result-actions"><button className="primary" onClick={share}>Share your pixel <ArrowUpRight size={16}/></button><button className="secondary" onClick={copyLink}><Copy size={15}/> Copy link</button></div></div> : <><button className="primary contribute" onClick={() => setShowForm(true)}>add your pixel <ArrowUpRight size={17}/></button><p className="no-account">No signup. No resume. Just one pixel.</p></>}
      </div>
    </section>
    <footer><span>ONE PIXEL, ONE JOB</span><span>Made for the people behind the numbers.</span></footer>
    {showForm && <div className="overlay" onMouseDown={e => e.target === e.currentTarget && setShowForm(false)}><section className="modal"><button className="close" onClick={() => setShowForm(false)} aria-label="Close"><X size={19}/></button><div className="modal-kicker">YOUR TURN</div><h2>What’s your work story?</h2><p className="modal-copy">Choose the color that feels right. The details are optional.</p><div className="status-list">{statuses.map(s => <button key={s.id} className={`status-option ${status === s.id ? 'selected' : ''}`} onClick={() => setStatus(s.id)}><i style={{background:s.color}}/><span><b>{s.label}</b><small>{s.note}</small></span>{status === s.id && <Check size={17}/>}</button>)}</div><label className="field-label">COUNTRY <span>OPTIONAL</span></label><input value={country} onChange={e => setCountry(e.target.value)} placeholder="e.g. India" maxLength={40}/><label className="field-label">WHAT DO YOU DO? <span>OPTIONAL</span></label><input value={role} onChange={e => setRole(e.target.value)} placeholder="e.g. Product designer" maxLength={50}/><p className="privacy-note">Your country and role will be saved with your pixel on this device in this demo.</p><button className="primary modal-submit" onClick={addPixel}>place my pixel <ArrowUpRight size={17}/></button></section></div>}
    {showAbout && <div className="overlay" onMouseDown={e => e.target === e.currentTarget && setShowAbout(false)}><section className="modal about-modal"><button className="close" onClick={() => setShowAbout(false)} aria-label="Close"><X size={19}/></button><div className="modal-kicker">A SMALL INTERNET EXPERIMENT</div><h2>Everyone has a place in the picture.</h2><p className="modal-copy">One Pixel, One Job is a shared canvas. Pick the color that represents your work life and add one pixel. That’s it.</p><p className="modal-copy">There are no profiles, no applications, and no competition. Just a snapshot of people and where they are right now.</p><button className="primary modal-submit" onClick={() => {setShowAbout(false); if (!mine) setShowForm(true);}}>add your pixel <ArrowUpRight size={17}/></button></section></div>}
    {toast && <div className="toast">{toast}</div>}
  </main>;
}

createRoot(document.getElementById('root')).render(<App/>);
