/* Canvas drawing for the framed portrait and the story pages. Ported from the first prototype. */
import type { Aura } from './score';
import qrcode from 'qrcode-generator';
import C from '../content.json';

type Ctx = CanvasRenderingContext2D;
/* Shared drawing state, set by the app before drawing: nickname, number, photo, share background, random seed. */
export const ctxState: { serial: string; appName: string; photo: HTMLCanvasElement | null; name?: string; dark?: boolean; seed?: number; pattern?: number } = { serial: '0000', appName: 'Aura-fy', photo: null };
const SERIF = '"Instrument Serif", Georgia, serif';
const SANS = '"DM Sans Variable", system-ui, sans-serif';
const MONO = '"DM Mono", ui-monospace, monospace';
const pad = (n: number) => String(n).padStart(2, '0');
const SW_ = 1080, SH_ = 1920, SAFE_T = 250, SAFE_B = 1580;

const hex2 = (h: string): number[] => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const rgba = (h: string, a: number) => { const [r, g, b] = hex2(h); return `rgba(${r},${g},${b},${a})`; };
export const tint = (h: string, k: number) => { const [r, g, b] = hex2(h); const m = (v: number) => Math.round(v + (255 - v) * k); return `rgb(${m(r)},${m(g)},${m(b)})`; };
function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function sparkle(ctx: Ctx, cx: number, cy: number, r: number, color: string) { const R = [1.6, 0.34, 1.0, 0.34]; ctx.save(); ctx.fillStyle = color; ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + i * Math.PI / 8, d = r * R[i % 4]; const x = cx + d * Math.cos(a), y = cy + d * Math.sin(a); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.closePath(); ctx.fill(); ctx.restore(); }
export const KIND: Record<string, string> = { 'out-img': 'star', 'out-gnd': 'sun', 'in-img': 'moon', 'in-gnd': 'planet' };
function celestial(ctx: Ctx, kind: string, cx: number, cy: number, r: number, color: string) {
  if (kind === 'star' || !kind) return sparkle(ctx, cx, cy, r, color);
  ctx.save(); ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineCap = 'round';
  if (kind === 'sun') { ctx.beginPath(); ctx.arc(cx, cy, r * 0.45, 0, 7); ctx.fill(); ctx.lineWidth = r * 0.14; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72); ctx.lineTo(cx + Math.cos(a) * r * (i % 2 ? 0.95 : 1.12), cy + Math.sin(a) * r * (i % 2 ? 0.95 : 1.12)); ctx.stroke(); } }
  else if (kind === 'moon') { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.arc(cx + r * 0.5, cy - r * 0.3, r * 0.82, 0, 7); ctx.fill('evenodd'); }
  else if (kind === 'planet') { ctx.beginPath(); ctx.arc(cx, cy, r * 0.55, 0, 7); ctx.fill(); ctx.lineWidth = r * 0.14; ctx.beginPath(); ctx.ellipse(cx, cy, r * 1.25, r * 0.38, -0.4, 0, 7); ctx.stroke(); }
  else if (kind === 'comet') { const hx = cx + r * 0.5, hy = cy - r * 0.5; ctx.beginPath(); ctx.arc(hx, hy, r * 0.36, 0, 7); ctx.fill(); [[0.14, 1.1, 0], [0.09, 0.9, 0.35], [0.07, 0.75, -0.35]].forEach(([lw, len, off]) => { ctx.lineWidth = r * lw; ctx.beginPath(); ctx.moveTo(hx - r * 0.2 + off * r * 0.3, hy + r * 0.2 + off * r * 0.3); ctx.lineTo(cx - r * len + off * r * 0.4, cy + r * len - off * r * 0.4); ctx.stroke(); }); }
  ctx.restore();
}
function spaced(ctx: Ctx, px: number) { try { (ctx as Ctx & { letterSpacing: string }).letterSpacing = px + 'px'; } catch (_) { /* older browsers */ } }
function wrap(ctx: Ctx, text: string, maxW: number) { const words = text.split(' '), lines: string[] = []; let line = ''; for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; } if (line) lines.push(line); return lines; }
let noisePat: CanvasPattern | null = null;
function grain(ctx: Ctx, W: number, H: number, alpha: number, mode?: GlobalCompositeOperation) {
  if (!noisePat) { const n = document.createElement('canvas'); n.width = n.height = 220; const x = n.getContext('2d')!, d = x.createImageData(220, 220); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); noisePat = ctx.createPattern(n, 'repeat'); }
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = mode || 'overlay'; ctx.fillStyle = noisePat!; ctx.fillRect(0, 0, W, H); ctx.restore();
}
const INK = () => (ctxState.dark ? '#eceadf' : '#1c1f1d');
const INK2 = () => (ctxState.dark ? '#d3dad5' : '#2a312d');
function dateStr() { const d = new Date(); return pad(d.getDate()) + ' · ' + pad(d.getMonth() + 1) + ' · ' + d.getFullYear(); }


/* Eight aura patterns. Each reading gets one of them at random, then its own random details.
   weight(a): how much aura sits at angle a (radians, 0 = right, +PI/2 = down). The colour mode decides how the six colours are spread:
   random, split (left/right), vertical (top/bottom), radial (inside/outside), or sweep (along a diagonal). */
export const AURA_PATTERNS = [
  { id: 'lopsided', clouds: [30, 52], reach: [0.9, 1.25], size: 1, plumes: 'any', nPlumes: [4, 12], dust: 340, colour: 'random', wash: 6 },
  { id: 'crown', clouds: [26, 40], reach: [0.95, 1.3], size: 1, plumes: 'up', nPlumes: [8, 14], dust: 280, colour: 'vertical', wash: 5 },
  { id: 'pillars', clouds: [24, 36], reach: [0.9, 1.2], size: 0.9, plumes: 'side', nPlumes: [8, 14], dust: 260, colour: 'split', wash: 4 },
  { id: 'rising', clouds: [28, 44], reach: [1, 1.35], size: 1.1, plumes: 'upFromBottom', nPlumes: [9, 15], dust: 320, colour: 'vertical', wash: 6 },
  { id: 'storm', clouds: [56, 80], reach: [0.9, 1.3], size: 0.55, plumes: 'any', nPlumes: [2, 5], dust: 560, colour: 'random', wash: 3 },
  { id: 'sweep', clouds: [26, 40], reach: [0.95, 1.3], size: 1, plumes: 'diag', nPlumes: [6, 10], dust: 300, colour: 'sweep', wash: 5 },
  { id: 'corona', clouds: [34, 48], reach: [1.05, 1.4], size: 0.8, plumes: 'out', nPlumes: [10, 16], dust: 360, colour: 'radial', wash: 4 },
  { id: 'veil', clouds: [10, 16], reach: [1, 1.3], size: 1.9, plumes: 'none', nPlumes: [0, 0], dust: 90, colour: 'vertical', wash: 9 },
];

function auraLayer(w: number, h: number, pals: string[], I: number, seed: number | string, clear = false) {
  let s = 0; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
  const rand = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5;
  const between = ([lo, hi]: readonly number[]) => lo + rand() * (hi - lo);
  const P = AURA_PATTERNS[ctxState.pattern ?? Math.floor(rand() * AURA_PATTERNS.length)] ?? AURA_PATTERNS[0];
  const L = document.createElement('canvas'); L.width = w; L.height = h; const g = L.getContext('2d')!;
  const cx = w / 2, cy = h * 0.56, rx = w * 0.36, ry = h * 0.43;
  const reach = between(P.reach), tilt = rand() * 6.283, heavy = rand() * 6.283, flip = rand() < 0.5 ? 1 : -1;
  /* colour for a spot at angle a and distance d: the six colours are spread by the pattern's mode */
  const pick = (a: number, d: number) => {
    const n = pals.length, k = (v: number) => pals[Math.max(0, Math.min(n - 1, Math.floor(v * n)))];
    const jitter = (rand() - 0.5) * 0.35;
    if (P.colour === 'split') return k((Math.cos(a) * flip > 0 ? 0 : 0.5) + rand() * 0.5);
    if (P.colour === 'vertical') return k((Math.sin(a) * flip * -0.5 + 0.5) + jitter);
    if (P.colour === 'radial') return k(Math.min(0.999, Math.max(0, (d - 0.5) / 1.1 + jitter)));
    if (P.colour === 'sweep') return k((Math.cos(a - tilt) * 0.5 + 0.5) + jitter);
    return pals[Math.floor(rand() * n)];
  };
  /* how much aura sits at angle a, by pattern */
  const weight = (a: number) => {
    const noise = (rand() - 0.5) * 0.4;
    switch (P.id) {
      case 'crown': return 0.2 + 1.1 * Math.max(0, -Math.sin(a)) + noise;
      case 'pillars': return 0.2 + 1.1 * Math.abs(Math.cos(a)) ** 1.5 + noise;
      case 'rising': return 0.2 + 1.1 * Math.max(0, Math.sin(a)) + noise;
      case 'sweep': return 0.2 + 1.1 * Math.abs(Math.cos(a - tilt)) ** 2 + noise;
      case 'corona': return 0.75 + noise * 1.4;
      case 'storm': return 0.7 + noise;
      case 'veil': return 0.8 + noise;
      default: return 0.45 + 0.6 * Math.cos(a - heavy) + noise;
    }
  };
  const blob = (px: number, py: number, r: number, col: string, a: number, sx = 1, sy = 1, rot = 0) => {
    g.save(); g.translate(px, py); g.rotate(rot); g.scale(sx, sy);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(0.45, rgba(col, a * 0.55)); gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
  };
  g.globalCompositeOperation = 'source-over';
  /* wide soft washes: the base tint of the whole aura */
  for (let i = 0; i < P.wash; i++) { const a = rand() * 6.283; blob(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, (380 + rand() * 300) * (P.id === 'veil' ? 1.35 : 1), pick(a, 1), (P.id === 'veil' ? 0.42 : 0.3) * I); }
  /* clouds */
  const n = Math.floor(between(P.clouds));
  for (let i = 0; i < n; i++) {
    const a = rand() * 6.283, w2 = Math.max(0.06, weight(a)), d = (0.55 + rand() * 0.95) * reach;
    blob(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, (80 + rand() * 280 * (0.5 + w2)) * P.size, pick(a, d), Math.min(1, (0.18 + rand() * 0.6) * w2 * 1.5) * I, 0.7 + rand() * 0.9, 0.7 + rand() * 1.2, rand() * 3.2);
  }
  /* plumes: tall, thin streaks. Direction depends on the pattern. */
  const plumes = Math.floor(between(P.nPlumes));
  for (let i = 0; i < plumes; i++) {
    let a = rand() * 6.283, rot = rand() * 6.283;
    if (P.plumes === 'up') { a = -Math.PI / 2 + gauss() * 0.9; rot = 0; }
    else if (P.plumes === 'side') { a = (rand() < 0.5 ? 0 : Math.PI) + gauss() * 0.5; rot = 0; }
    else if (P.plumes === 'upFromBottom') { a = Math.PI / 2 + gauss() * 1.1; rot = 0; }
    else if (P.plumes === 'diag') { a = tilt + (rand() < 0.5 ? 0 : Math.PI) + gauss() * 0.4; rot = tilt + Math.PI / 2; }
    else if (P.plumes === 'out') { rot = a + Math.PI / 2; }
    const d = 0.8 + rand() * 0.5;
    blob(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, 140 + rand() * 190, pick(a, d), (0.35 + rand() * 0.45) * I, 0.35 + rand() * 0.4, 1.5 + rand() * 1.6, rot);
  }
  /* a little dust. Kept light on purpose. */
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < P.dust; i++) {
    const a = rand() * 6.283, w2 = Math.max(0.2, weight(a)), d = (0.8 + Math.abs(gauss()) * 0.65) * reach * (0.8 + 0.4 * w2), px = cx + Math.cos(a) * rx * d, py = cy + Math.sin(a) * ry * d, r = 0.8 + rand() * 2.4;
    g.fillStyle = rgba(pick(a, d), (0.1 + rand() * 0.3) * I); g.beginPath(); g.arc(px, py, r, 0, 7); g.fill();
  }
  /* keep the middle clear for the face and body */
  g.globalCompositeOperation = 'destination-out'; g.save(); g.translate(cx, cy); g.scale(0.74, 1.12);
  const k = g.createRadialGradient(0, 0, 0, 0, 0, h * 0.5); /* With a photo the middle clears more, so the face stays visible. */
  k.addColorStop(0, `rgba(0,0,0,${clear ? 1 : 0.9})`); k.addColorStop(0.3, `rgba(0,0,0,${clear ? 0.88 : 0.6})`); k.addColorStop(0.65, `rgba(0,0,0,${clear ? 0.45 : 0.2})`); k.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = k; g.fillRect(-w, -h, w * 2, h * 2); g.restore();
  return L;
}

/* aura portrait on instant-film frame */
export function renderCard(canvas: HTMLCanvasElement, photo: HTMLCanvasElement | null, A: Aura) {
  const W = 1080, H = 1350, ctx = canvas.getContext('2d')!;
  canvas.width = W; canvas.height = H;
  ctx.fillStyle = '#f6f4ec'; ctx.fillRect(0, 0, W, H);
  const x = 54, y = 54, w = W - 108, h = 1086;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  if (photo) {
    const r = Math.max(w / photo.width, h / photo.height), sw = w / r, sh = h / r;
    ctx.drawImage(photo, (photo.width - sw) / 2, (photo.height - sh) * 0.3, sw, sh, x, y, w, h);
  } else {
    /* No photo: a soft base in the person's own colours, with a warm light where the face would be. */
    const base = ctx.createLinearGradient(x, y, x, y + h);
    base.addColorStop(0, tint(A.pal2[0], 0.55)); base.addColorStop(0.5, tint(A.pal1[0], 0.62)); base.addColorStop(1, tint(A.pal1[1], 0.5));
    ctx.fillStyle = base; ctx.fillRect(x, y, w, h);
    const glow = ctx.createRadialGradient(x + w / 2, y + h * 0.5, 0, x + w / 2, y + h * 0.5, h * 0.46);
    glow.addColorStop(0, tint(A.pal1[2], 0.82)); glow.addColorStop(0.55, rgba(A.pal1[2], 0.35)); glow.addColorStop(1, rgba(A.pal1[2], 0));
    ctx.fillStyle = glow; ctx.fillRect(x, y, w, h);
  }
  const I = A.intensity, pals = [...A.pal1, ...A.pal2];
  const layer = auraLayer(w, h, pals, I, ctxState.seed || A.key, !!photo);
  ctx.globalAlpha = photo ? 0.85 : 1; ctx.drawImage(layer, x, y);
  ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.28; ctx.drawImage(layer, x, y);
    ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = photo ? 0.5 : 0.7; ctx.drawImage(layer, x, y);
  ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); grain(ctx, W, H, photo ? 0.09 : 0.16, 'overlay'); ctx.restore();
  /* caption */
  ctx.fillStyle = '#1b1f1d'; ctx.textBaseline = 'alphabetic';
  ctx.font = `400 150px ${SERIF}`; spaced(ctx, -3); ctx.textAlign = 'left'; ctx.fillText(A.A.num, 54, 1290);
  ctx.font = `400 44px ${SERIF}`; spaced(ctx, 2); ctx.textAlign = 'right'; ctx.fillText(A.A.meaning.toUpperCase(), W - 54, 1290);
  ctx.font = `400 22px ${MONO}`; spaced(ctx, 1); ctx.fillStyle = '#4b544f'; const cap = [ctxState.name, ctxState.serial ? 'NO. ' + ctxState.serial : '', A.name].filter(Boolean).join('  ·  ').toUpperCase(); ctx.fillText(cap, W - 54, 1228); celestial(ctx, KIND[A.fk], W - 54 - ctx.measureText(cap).width - 34, 1221, 14, '#4b544f');
  spaced(ctx, 0);
}


function storyBase(A: Aura): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas'); c.width = SW_; c.height = SH_; const x = c.getContext('2d')!;
  if (ctxState.dark) {
    x.fillStyle = '#050505'; x.fillRect(0, 0, SW_, SH_);
    ([[0.85, 0.12, A.pal1[0], 1100], [0.1, 0.55, A.pal2[0], 1000], [0.7, 0.95, A.pal1[1], 1200], [0.3, 0.1, A.pal2[1], 800]] as [number, number, string, number][]).forEach(([px, py, col, r0]) => { const r = x.createRadialGradient(px * SW_, py * SH_, 0, px * SW_, py * SH_, r0); r.addColorStop(0, rgba(col, 0.75)); r.addColorStop(1, rgba(col, 0)); x.fillStyle = r; x.fillRect(0, 0, SW_, SH_); });
    grain(x, SW_, SH_, 0.18, 'overlay'); return [c, x];
  }
  const g = x.createLinearGradient(0, 0, SW_, SH_); g.addColorStop(0, tint(A.pal1[0], 0.6)); g.addColorStop(0.55, tint(A.pal2[0], 0.62)); g.addColorStop(1, tint(A.pal1[1], 0.55));
  x.fillStyle = g; x.fillRect(0, 0, SW_, SH_);
  ([[0.82, 0.16, tint(A.pal1[2], 0.35)], [0.12, 0.84, tint(A.pal2[2], 0.4)], [0.5, 0.5, tint(A.pal1[0], 0.7)]] as [number, number, string][]).forEach(([px, py, col]) => { const r = x.createRadialGradient(px * SW_, py * SH_, 0, px * SW_, py * SH_, 900); r.addColorStop(0, col); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, SW_, SH_); });
  grain(x, SW_, SH_, 0.2, 'overlay');
  return [c, x];
}
function placeCard(x: Ctx, A: Aura, width: number, cy: number) {
  const card = document.createElement('canvas'); renderCard(card, ctxState.photo, A);
  const w = width, h = width * 1.25, px = (SW_ - w) / 2, py = cy - h / 2;
  x.save(); x.shadowColor = 'rgba(30,20,50,0.35)'; x.shadowBlur = 60; x.shadowOffsetY = 24; x.drawImage(card, px, py, w, h); x.restore();
  return { px, py, w, h };
}
/* Story layout grid (1080 x 1920). Instagram and TikTok cover roughly the top 250 px and the bottom 340 px with their
   own interface, so everything important sits between SAFE_T and SAFE_B. One side margin, one spacing scale. */
const M = 96, TOP_Y = SAFE_T + 34, BAND_Y = 1440, TILE = 200

/* Top row: nickname and number on the left, date on the right. */
function topRow(x: Ctx) {
  x.fillStyle = INK(); x.textBaseline = 'alphabetic'; x.font = `500 24px ${SANS}`; spaced(x, 4)
  x.textAlign = 'left'; const t = [ctxState.name, ctxState.serial ? 'AURA NO. ' + ctxState.serial : ''].filter(Boolean).join(' · ').toUpperCase(); if (t) x.fillText(t, M, TOP_Y)
  x.textAlign = 'right'; x.fillText(dateStr(), SW_ - M, TOP_Y)
  spaced(x, 0)
}

/* QR code for the site, drawn straight on the story with no tile: dark on a light page, white on a dark page.
   The 4-module clear margin is kept free of other content so scanners can find the code. */
function qrTile(x: Ctx, left: number, top: number) {
  const q = qrcode(0, 'M'); q.addData(String((C as { siteUrl?: string }).siteUrl ?? '')); q.make()
  const n = q.getModuleCount(), cell = Math.floor(TILE / (n + 8)), size = cell * n, off = Math.round((TILE - size) / 2)
  /* no tile: the code sits straight on the story, dark on a light page and white on a dark page */
  x.fillStyle = ctxState.dark ? '#f6f4ec' : '#1b1f1d'
  for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) if (q.isDark(r, col)) x.fillRect(left + off + col * cell, top + off + r * cell, cell, cell)
}

/* Bottom band, centred on one line: brand mark on the left, the QR code in the middle, "Scan to find yours" and the
   site address on the right. */
function bottomBand(x: Ctx) {
  const ink = INK(), tileLeft = (SW_ - TILE) / 2, tileTop = BAND_Y - TILE / 2
  qrTile(x, tileLeft, tileTop)
  sparkle(x, M + 10, BAND_Y - 9, 12, ink)
  x.fillStyle = ink; x.textBaseline = 'alphabetic'; x.font = `500 24px ${SANS}`; spaced(x, 4); x.textAlign = 'left'
  x.fillText(ctxState.appName.toUpperCase(), M + 40, BAND_Y)
  x.font = `500 22px ${SANS}`; spaced(x, 3); x.textAlign = 'right'; x.fillText(C.copy.shareScan.toUpperCase(), SW_ - M, BAND_Y - 8)
  spaced(x, 0); x.font = `400 22px ${SANS}`; x.fillStyle = INK2()
  x.fillText(String((C as { siteUrl?: string }).siteUrl ?? '').replace(/^https?:\/\//, ''), SW_ - M, BAND_Y + 26)
}

/* Decorative frame: sideways meaning and tagline with short hairlines, on the outer edge. */
/* The frame follows the card: hairlines start and end at the card's top and bottom edges, and the sideways text is
   centred on the card. */
function frame(x: Ctx, A: Aura, top: number, bottom: number) {
  const ink = INK(), mid = (top + bottom) / 2
  x.save(); x.fillStyle = ink; x.font = `400 24px ${SANS}`; spaced(x, 5); x.textAlign = 'center'
  x.translate(54, mid); x.rotate(-Math.PI / 2); x.fillText(A.A.meaning.toUpperCase() + '  ·  ' + A.A.num, 0, 0); x.restore()
  x.save(); x.fillStyle = ink; x.font = `400 24px ${SANS}`; spaced(x, 5); x.textAlign = 'center'
  x.translate(SW_ - 54, mid); x.rotate(Math.PI / 2); x.fillText(A.Q.tagline.toUpperCase(), 0, 0); x.restore()
  x.strokeStyle = ink; x.lineWidth = 1.5;
  [[54, top, top + 100], [54, bottom - 100, bottom], [SW_ - 54, top, top + 100], [SW_ - 54, bottom - 100, bottom]].forEach(([lx, a, b]) => { x.beginPath(); x.moveTo(lx, a); x.lineTo(lx, b); x.stroke() })
}

/* Wrap into at most `max` lines, then narrow the width as far as it goes without adding a line, so the lines come out
   balanced and no single word is left alone on the last line. */
function balanced(x: Ctx, text: string, maxW: number) {
  const n = wrap(x, text, maxW).length
  let lo = maxW * 0.5, hi = maxW
  while (hi - lo > 4) { const mid = (lo + hi) / 2; if (wrap(x, text, mid).length > n) lo = mid; else hi = mid }
  return wrap(x, text, hi)
}

const sentence = (s: string) => (/[.!?]$/.test(s.trim()) ? s.trim() : s.trim() + '.')

export function pageImage(A: Aura): HTMLCanvasElement {
  const [c, x] = storyBase(A); placeCard(x, A, 720, 840); bottomBand(x); return c
}

export function pageDainty(A: Aura): HTMLCanvasElement {
  const [c, x] = storyBase(A); topRow(x)
  /* full name as the title, accent word in italics, centred as one line */
  const titleY = TOP_Y + 112; x.fillStyle = INK(); x.textAlign = 'left'
  x.font = `400 64px ${SERIF}`; const w1 = x.measureText(A.first + ' ').width
  x.font = `italic 400 64px ${SERIF}`; const w2 = x.measureText(A.accent).width
  const startX = (SW_ - w1 - w2) / 2
  x.font = `400 64px ${SERIF}`; x.fillText(A.first, startX, titleY); x.font = `italic 400 64px ${SERIF}`; x.fillText(A.accent, startX + w1, titleY)
  /* one 64 px rhythm: title, card, caption, band */
  const card = placeCard(x, A, 520, titleY + 64 + 325)   // 460 to 1110
  frame(x, A, card.py, card.py + card.h)
  x.font = `400 46px ${SERIF}`; x.textAlign = 'center'; let y = card.py + card.h + 64 + 36
  balanced(x, A.A.share, 800).slice(0, 2).forEach((l) => { x.fillText(l, SW_ / 2, y); y += 54 })
  bottomBand(x); return c
}

export function pageDesc(A: Aura): HTMLCanvasElement {
  const [c, x] = storyBase(A); const ink = INK()
  const left = 90, width = 900, pad = 72, top = 300, tx = left + pad, textW = width - pad * 2
  /* lay out first, so the panel can be exactly as tall as its content */
  x.font = `400 40px ${SANS}`; const body = wrap(x, `${sentence(A.Q.short)} ${sentence(A.F.short)}`, textW).slice(0, 6)
  const helps = [A.Q.helps[0], A.F.helps].map((t) => wrap(x, t, textW - 36))
  const labelY = top + 88, firstY = labelY + 128, accentY = firstY + 112, bodyY = accentY + 84
  const helpLabelY = bodyY + (body.length - 1) * 54 + 80
  let end = helpLabelY + 58; helps.forEach((ls) => { end += ls.length * 54 + 14 })
  const bottom = Math.min(end + pad - 40, BAND_Y - TILE / 2 - 40)
  x.save(); rr(x, left, top, width, bottom - top, 56); x.fillStyle = ctxState.dark ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.5)'; x.fill(); x.strokeStyle = ctxState.dark ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.85)'; x.lineWidth = 2; x.stroke(); x.restore()
  x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = ink
  x.font = `500 24px ${SANS}`; spaced(x, 5); x.fillText(ctxState.name ? ctxState.name.toUpperCase() + '’S AURA' : 'YOUR AURA', tx, labelY); spaced(x, 0)
  /* the star sits inside the panel, on the inner padding, level with the label */
  celestial(x, KIND[A.fk], left + width - pad - 24, labelY - 10, 30, ink)
  x.font = `400 112px ${SERIF}`; x.fillText(A.first, tx, firstY); x.font = `italic 400 112px ${SERIF}`; x.fillText(A.accent, tx, accentY)
  x.font = `400 40px ${SANS}`; x.fillStyle = INK2(); let y = bodyY; body.forEach((l) => { x.fillText(l, tx, y); y += 54 })
  x.font = `500 22px ${SANS}`; spaced(x, 5); x.fillStyle = ink; x.fillText('WHAT CAN HELP', tx, helpLabelY); spaced(x, 0)
  y = helpLabelY + 58; x.font = `400 40px ${SANS}`; x.fillStyle = INK2()
  helps.forEach((ls) => { ls.forEach((l, i) => { if (i === 0) sparkle(x, tx + 10, y - 14, 8, ink); x.fillText(l, tx + 36, y); y += 54 }); y += 14 })
  bottomBand(x); return c
}

export function pageAngel(A: Aura): HTMLCanvasElement {
  const [c, x] = storyBase(A); const ink = '#1c1f1d'
  const gx = 160, gy = 300, gw = 760, gh = 740
  x.save(); rr(x, gx, gy, gw, gh, 10); x.fillStyle = '#f6f4ec'; x.shadowColor = 'rgba(30,20,50,0.3)'; x.shadowBlur = 50; x.shadowOffsetY = 20; x.fill(); x.restore()
  x.save(); rr(x, gx + 30, gy + 30, gw - 60, gh - 230, 4); x.clip()
  const g = x.createRadialGradient(gx + gw / 2, gy + gh * 0.7, 0, gx + gw / 2, gy + gh * 0.7, gw * 0.95)
  g.addColorStop(0, A.pal1[2]); g.addColorStop(0.24, A.pal1[0]); g.addColorStop(0.46, A.pal1[1]); g.addColorStop(0.68, A.pal2[0]); g.addColorStop(1, tint(A.pal2[2], 0.5)); x.fillStyle = g; x.fillRect(gx, gy, gw, gh)
  grain(x, SW_, SH_, 0.2, 'overlay'); x.restore()
  x.fillStyle = ink; x.textAlign = 'left'; x.font = `400 140px ${SERIF}`; spaced(x, -3); x.fillText(A.A.num, gx + 30, gy + gh - 44); spaced(x, 0)
  x.textAlign = 'right'; x.font = `400 32px ${SERIF}`; spaced(x, 2); x.fillText(A.A.meaning.toUpperCase(), gx + gw - 30, gy + gh - 48); spaced(x, 0)
  /* the message fits above the bottom band: 3 lines at 46 px, or 4 at 40 px, with an ellipsis if it is longer */
  const msg = ctxState.name ? ctxState.name + ', ' + A.A.msg.charAt(0).toLowerCase() + A.A.msg.slice(1) : A.A.msg
  x.textAlign = 'center'; x.fillStyle = INK()
  let size = 46, step = 58, lines: string[]
  x.font = `400 ${size}px ${SERIF}`; lines = balanced(x, msg, 800)
  if (lines.length > 3) { size = 40; step = 50; x.font = `400 ${size}px ${SERIF}`; lines = balanced(x, msg, 820) }
  if (lines.length > 4) { lines = lines.slice(0, 4); lines[3] = lines[3].replace(/[\s,.;:]*\S*$/, '') + '…' }
  let y = gy + gh + 90; lines.forEach((l) => { x.fillText(l, SW_ / 2, y); y += step })
  bottomBand(x); return c
}
