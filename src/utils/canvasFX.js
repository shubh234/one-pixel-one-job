// Shared Canvas Graphics, Particle VFX, Floating Popups & Screen Shake

export class ParticleFX {
  constructor() {
    this.list = [];
    this.popups = [];
    this.shake = 0;
  }

  triggerShake(amount = 6) {
    this.shake = Math.max(this.shake, amount);
  }

  popup(x, y, text, color = '#c6f432') {
    this.popups.push({ x, y, text, color, life: 34, maxLife: 34 });
  }

  burst(x, y, color = '#facc15', count = 12, speed = 3.5) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * speed;
      this.list.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2.5 + Math.random() * 3.5,
        life: 20 + Math.random() * 14,
        maxLife: 34,
        color,
      });
    }
  }

  applyShake(ctx) {
    if (this.shake > 0.2) {
      const dx = (Math.random() - 0.5) * this.shake;
      const dy = (Math.random() - 0.5) * this.shake;
      ctx.translate(dx, dy);
      this.shake *= 0.84;
    } else {
      this.shake = 0;
    }
  }

  updateAndDraw(ctx, dt = 1) {
    this.list = this.list.filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 0.08 * dt;
      p.life -= dt;
      if (p.life <= 0) return false;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      return true;
    });

    this.popups = this.popups.filter((pop) => {
      pop.y -= 0.75 * dt;
      pop.life -= dt;
      if (pop.life <= 0) return false;
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.fillStyle = pop.color;
      ctx.font = 'bold 14px Silkscreen, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(pop.text, pop.x, pop.y);
      return true;
    });
    ctx.globalAlpha = 1;
  }
}

export function drawSkyBackdrop(ctx, w, h, topColor = '#0ea5e9', botColor = '#bae6fd') {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, topColor);
  g.addColorStop(1, botColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

export function drawRollingHills(ctx, w, groundY, offset = 0, color1 = '#16a34a', color2 = '#15803d') {
  ctx.fillStyle = color1;
  for (let i = -1; i < 6; i++) {
    const hx = ((i * 180 - (offset * 0.3) % 180) + w + 180) % (w + 180) - 90;
    ctx.beginPath();
    ctx.arc(hx, groundY + 12, 75, Math.PI, 0);
    ctx.fill();
  }
  ctx.fillStyle = color2;
  for (let i = -1; i < 6; i++) {
    const hx = ((i * 140 - (offset * 0.5) % 140) + w + 140) % (w + 140) - 70;
    ctx.beginPath();
    ctx.arc(hx, groundY + 10, 48, Math.PI, 0);
    ctx.fill();
  }
}

export function drawClouds(ctx, w, offset = 0) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 150 - offset * 0.15) % (w + 120) + (w + 120)) % (w + 120) - 60;
    const cy = 36 + (i % 3) * 24;
    ctx.fillRect(cx, cy, 42, 14);
    ctx.fillRect(cx + 8, cy - 8, 24, 10);
  }
}

export function drawSpaceBackdrop(ctx, w, h, stars) {
  const g = ctx.createRadialGradient(w * 0.5, h * 0.35, 20, w * 0.5, h * 0.5, w * 0.8);
  g.addColorStop(0, '#1e1b4b');
  g.addColorStop(1, '#05060d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  stars.forEach((s) => {
    ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(performance.now() * 0.002 + s.x));
    ctx.fillStyle = s.c || '#e2e8f0';
    ctx.fillRect(s.x, s.y, s.s, s.s);
  });
  ctx.globalAlpha = 1;
}
