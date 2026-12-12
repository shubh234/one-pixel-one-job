// Helper to draw crisp pixel-art matrices on HTML5 Canvas
export function drawSprite(ctx, rows, palette, cx, cy, pixelSize = 2) {
  const h = rows.length;
  const w = rows[0].length;
  const ox = Math.round(cx - (w * pixelSize) / 2);
  const oy = Math.round(cy - (h * pixelSize) / 2);

  for (let r = 0; r < h; r++) {
    const row = rows[r];
    for (let c = 0; c < w; c++) {
      const ch = row[c];
      if (ch === '.' || !palette[ch]) continue;
      ctx.fillStyle = palette[ch];
      ctx.fillRect(ox + c * pixelSize, oy + r * pixelSize, pixelSize, pixelSize);
    }
  }
}

export const SPRITES = {
  hero: [
    '..RRRR..',
    '.RRRRRR.',
    '.SSKKSS.',
    '.SSSSSS.',
    '..BBBB..',
    '.BBBBBB.',
    '..B..B..',
    '.KK..KK.',
  ],
  ninja: [
    '..KKKK..',
    '.KRRRRK.',
    '.KWWWWK.',
    '.KKKKKK.',
    '..KKKK..',
    '.KKKKKK.',
    '..K..K..',
    '.KK..KK.',
  ],
  frog: [
    '.GG..GG.',
    'GWG..GWG',
    '.GGGGGG.',
    'GGGGGGGG',
    'G.GGGG.G',
    '..G..G..',
  ],
  duck: [
    '..GGGG..',
    '.GGWWGG.',
    '.GGGGYY.',
    'GGGGGG..',
    '.GGGG...',
    '..Y..Y..',
  ],
  ship: [
    '...CC...',
    '...CC...',
    '..CCCC..',
    '.CRWWRC.',
    'CRRRRRRC',
    'CC....CC',
  ],
  alien: [
    '..G..G..',
    '...GG...',
    '..GGGG..',
    '.GWGGWG.',
    'GGGGGGGG',
    'G.GGGG.G',
    '..G..G..',
  ],
  slime: [
    '..PPPP..',
    '.PPPPPP.',
    'PPWPPWPP',
    'PPPPPPPP',
    '.PPPPPP.',
  ],
  skater: [
    '..OOOO..',
    '.OOWWOO.',
    '..BBBB..',
    '.BBBBBB.',
    'PPPPPPPP',
    '.Y....Y.',
  ],
};

export const PALETTE = {
  R: '#ef4444',
  G: '#22c55e',
  B: '#3b82f6',
  Y: '#facc15',
  W: '#ffffff',
  K: '#18181b',
  S: '#fde68a',
  C: '#38bdf8',
  P: '#a855f7',
  O: '#f97316',
};
