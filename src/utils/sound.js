// Web Audio API Retro 8-bit Sound Synthesizer
// Sound is disabled by default until the player enables it.

const SOUND_KEY = 'arcade_sound_enabled';

class RetroSoundEngine {
  constructor() {
    this.ctx = null;
    try {
      this.enabled = localStorage.getItem(SOUND_KEY) === 'true';
    } catch {
      this.enabled = false;
    }
    this.listeners = new Set();
  }

  isEnabled() {
    return this.enabled;
  }

  setEnabled(val) {
    this.enabled = Boolean(val);
    try {
      localStorage.setItem(SOUND_KEY, String(this.enabled));
    } catch {}
    if (this.enabled) {
      this._ensureContext();
      this.play('click');
    }
    this.listeners.forEach((fn) => fn(this.enabled));
  }

  toggle() {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _ensureContext() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _tone(freq, duration, type = 'square', volume = 0.08, delay = 0, slideTo = null) {
    if (!this.enabled) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  play(effect, customFreq = null) {
    if (!this.enabled) return;
    switch (effect) {
      case 'click':
        this._tone(620, 0.05, 'square', 0.06, 0, 880);
        break;
      case 'move':
        this._tone(340, 0.04, 'triangle', 0.05);
        break;
      case 'jump':
        this._tone(240, 0.14, 'square', 0.07, 0, 620);
        break;
      case 'shoot':
        this._tone(780, 0.11, 'sawtooth', 0.06, 0, 180);
        break;
      case 'collect':
        this._tone(587, 0.07, 'square', 0.07, 0);
        this._tone(880, 0.1, 'square', 0.07, 0.06);
        break;
      case 'score':
        this._tone(523, 0.07, 'square', 0.07, 0);
        this._tone(659, 0.07, 'square', 0.07, 0.06);
        this._tone(784, 0.11, 'square', 0.07, 0.12);
        break;
      case 'hit':
      case 'collision':
        this._tone(160, 0.18, 'sawtooth', 0.09, 0, 55);
        break;
      case 'start':
        this._tone(330, 0.08, 'square', 0.07, 0);
        this._tone(440, 0.08, 'square', 0.07, 0.08);
        this._tone(660, 0.14, 'square', 0.08, 0.16);
        break;
      case 'levelUp':
        this._tone(440, 0.08, 'square', 0.07, 0);
        this._tone(554, 0.08, 'square', 0.07, 0.08);
        this._tone(659, 0.08, 'square', 0.07, 0.16);
        this._tone(880, 0.18, 'square', 0.08, 0.24);
        break;
      case 'gameOver':
        this._tone(392, 0.14, 'sawtooth', 0.08, 0);
        this._tone(349, 0.14, 'sawtooth', 0.08, 0.14);
        this._tone(311, 0.14, 'sawtooth', 0.08, 0.28);
        this._tone(261, 0.32, 'sawtooth', 0.08, 0.42);
        break;
      case 'note':
        this._tone(customFreq || 440, 0.18, 'triangle', 0.09);
        break;
      default:
        this._tone(440, 0.06, 'square', 0.06);
    }
  }
}

export const sound = new RetroSoundEngine();
