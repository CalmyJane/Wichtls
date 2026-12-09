// Szene: Himmel, Landschaft, Haus-Querschnitt (vorgerendert), Moebel, Licht & Wetter.
import { W, H, HX0, HX1, FLOOR_Y, CEIL_Y, ROOF, ATTIC, roofYAt, FDEF, roomAt } from './house.js';
import { hsl, mulberry32, lerp, clamp } from './util.js';
import { drawFurn } from './furn.js';

const OUT = 'rgba(70,40,35,.7)';
const mk = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const SKY = [
  [0, [10, 14, 40], [30, 36, 76], 1], [4.5, [12, 16, 46], [36, 42, 86], 1], [6, [80, 90, 150], [246, 176, 136], 0.42],
  [7.5, [112, 182, 236], [218, 240, 248], 0], [17, [106, 176, 232], [222, 238, 244], 0], [19, [76, 74, 142], [255, 164, 104], 0.3],
  [20.5, [24, 28, 72], [92, 72, 112], 0.8], [21.5, [10, 14, 40], [30, 36, 76], 1], [24, [10, 14, 40], [30, 36, 76], 1],
];
export function skyAt(hour) {
  let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] <= hour) i++;
  const a = SKY[i], b = SKY[i + 1], k = clamp((hour - a[0]) / (b[0] - a[0]), 0, 1);
  const mix = (p, q) => p.map((v, j) => lerp(v, q[j], k));
  return { top: mix(a[1], b[1]), bot: mix(a[2], b[2]), night: lerp(a[3], b[3], k) };
}
const rgb = (a, al = 1) => `rgba(${a[0] | 0},${a[1] | 0},${a[2] | 0},${al})`;

function blob(c, x, y, r, f, rnd, n = 7) { c.fillStyle = f; for (let i = 0; i < n; i++) { const a = rnd() * 6.283, d = rnd() * r * 0.55; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, r * (0.5 + rnd() * 0.35), 0, 7); c.fill(); } }
function leafAt(c, x, y, a, len, f) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-len * 0.4, len * 0.5, 0, len); c.quadraticCurveTo(len * 0.4, len * 0.5, 0, 0); c.fillStyle = f; c.fill(); c.restore(); }
function vine(c, x, y, len, rnd) {
  let px = x, py = y; c.strokeStyle = 'hsl(110,35%,30%)'; c.lineWidth = 2;
  const sw = (rnd() - 0.5) * 30; c.beginPath(); c.moveTo(x, y);
  const pts = []; for (let i = 1; i <= 8; i++) { px = x + Math.sin(i * 0.8 + sw) * 7 + sw * (i / 8); py = y + (len * i) / 8; c.lineTo(px, py); pts.push([px, py]); }
  c.stroke();
  for (const [vx, vy] of pts) { leafAt(c, vx, vy, 0.9 + rnd() * 0.5, 15 + rnd() * 7, hsl(105 + rnd() * 30, 42, 36 + rnd() * 14)); leafAt(c, vx, vy, -0.9 - rnd() * 0.5, 15 + rnd() * 7, hsl(105 + rnd() * 30, 42, 36 + rnd() * 14)); }
}
function winPath(c, fu, y, grow = 0) {
  const w = (fu.style === 'rund' ? 104 : 140) + grow * 2;
  c.beginPath();
  if (fu.style === 'rund') c.arc(fu.x, y, w / 2, 0, 7);
  else if (fu.style === 'eckig') c.roundRect(fu.x - w / 2, y - 62 - grow, w, 124 + grow * 2, 8);
  else { c.moveTo(fu.x - w / 2, y + 62 + grow); c.lineTo(fu.x - w / 2, y - 10); c.arc(fu.x, y - 10, w / 2, Math.PI, 0); c.lineTo(fu.x + w / 2, y + 62 + grow); c.closePath(); }
}
export const winY = (f) => (f === 2 ? 262 : FLOOR_Y[f] - 152);

export class Scene {
  constructor() { this.far = mk(); this.house = mk(); this.fg = mk(); this.dark = mk(W / 2, H / 2); this.lvl = new Map(); }

  build(h) {
    this.h = h; const pal = h.pal, wd = pal.wood;
    // ---------- Landschaft ----------
    let c = this.far.getContext('2d'); c.clearRect(0, 0, W, H);
    let r = mulberry32(h.seed * 3 + 1);
    for (let L = 0; L < 2; L++) { c.fillStyle = hsl(170 - L * 30, 22, 66 - L * 10, 0.85); c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 40) c.lineTo(x, 560 + L * 90 + Math.sin(x * 0.004 + L * 2 + r() * 0.2) * 50 + Math.sin(x * 0.011) * 18); c.lineTo(W, H); c.fill(); }
    for (let L = 0; L < 3; L++) for (let i = 0; i < 26; i++) {
      const x = r() * (W + 200) - 100, top = 430 + L * 120 + r() * 170, rad = 70 + r() * 70 - L * 8;
      c.fillStyle = hsl(26, 25, 30 + L * 4); c.fillRect(x - 7, top, 14, 965 - top);
      blob(c, x, top, rad, hsl(125 + r() * 40 - L * 8, 28 + L * 6, 56 - L * 9 + r() * 6), r, 8);
      blob(c, x - rad * 0.2, top - rad * 0.25, rad * 0.5, hsl(110 + r() * 30, 34 + L * 5, 64 - L * 8), r, 4);
    }
    // Wiese
    let g = c.createLinearGradient(0, 930, 0, H); g.addColorStop(0, 'hsl(95,42%,56%)'); g.addColorStop(1, 'hsl(120,34%,30%)');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, H); c.lineTo(0, 950); for (let x = 0; x <= W; x += 30) c.lineTo(x, 955 + Math.sin(x * 0.02) * 6); c.lineTo(W, H); c.fill();
    for (let i = 0; i < 7; i++) { c.fillStyle = hsl(35, 22, 70 + r() * 8); c.beginPath(); c.ellipse(60 + i * 52 + r() * 10, 978 + (i % 2) * 14, 22 + r() * 8, 8, 0, 0, 7); c.fill(); }
    for (let i = 0; i < 70; i++) { const x = r() < 0.75 ? r() * 420 : 1800 + r() * 120, y = 962 + r() * 40; leafAt(c, x, y, Math.PI + (r() - 0.5) * 0.8, 12 + r() * 12, hsl(100 + r() * 30, 45, 40 + r() * 16)); if (r() < 0.3) { c.fillStyle = hsl(r() * 360, 75, 76); c.beginPath(); c.arc(x, y - 14, 4, 0, 7); c.fill(); } }
    // Grosser Baum links
    c.fillStyle = hsl(24, 30, 30); c.beginPath(); c.moveTo(-10, 990); c.quadraticCurveTo(30, 900, 28, 600); c.lineTo(20, 200); c.lineTo(110, 200); c.quadraticCurveTo(100, 700, 150, 985); c.closePath(); c.fill();
    c.strokeStyle = hsl(24, 30, 23); c.lineWidth = 3; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(34 + i * 13, 260 + r() * 100); c.quadraticCurveTo(40 + i * 14 + r() * 10, 600, 30 + i * 18, 940); c.stroke(); }
    for (let i = 0; i < 14; i++) blob(c, -40 + r() * 420, -30 + r() * 300, 80 + r() * 50, hsl(115 + r() * 30, 38, 34 + r() * 16), r, 6);
    for (let i = 0; i < 60; i++) leafAt(c, r() * 400, r() * 330, r() * 6, 20, hsl(100 + r() * 40, 45, 48 + r() * 14));
    // Zauberpilz
    c.fillStyle = 'hsl(40,40%,88%)'; c.beginPath(); c.roundRect(14, 880, 34, 90, 12); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2.2; c.stroke();
    c.beginPath(); c.moveTo(-34, 890); c.bezierCurveTo(-30, 800, 96, 800, 100, 890); c.quadraticCurveTo(32, 906, -34, 890); c.fillStyle = 'hsl(4,65%,56%)'; c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,250,235,.92)'; for (const [x, y, q] of [[0, 858, 10], [40, 838, 12], [72, 866, 8], [20, 876, 6]]) { c.beginPath(); c.ellipse(x, y, q, q * 0.75, 0, 0, 7); c.fill(); }
    // rechts
    for (let i = 0; i < 6; i++) blob(c, 1830 + r() * 100, 800 + r() * 150, 60 + r() * 30, hsl(120 + r() * 30, 36, 36 + r() * 14), r, 6);

    // ---------- Haus ----------
    c = this.house.getContext('2d'); c.clearRect(0, 0, W, H); r = mulberry32(h.seed * 7 + 5);
    const WD1 = hsl(wd, 40, 42), WD2 = hsl(wd, 40, 30), WD3 = hsl(wd, 42, 54);
    // Fundament
    c.fillStyle = 'hsl(28,24%,30%)'; c.fillRect(HX0 - 36, 962, HX1 - HX0 + 72, H - 962);
    for (let i = 0; i < 46; i++) { c.fillStyle = hsl(30, 12, 46 + r() * 16); c.beginPath(); c.roundRect(HX0 - 30 + (i % 23) * 64 + r() * 8, 992 + Math.floor(i / 23) * 30 + r() * 4, 50 + r() * 10, 24, 8); c.fill(); }
    // Dach
    const rc = pal.roof, ox = 46;
    c.beginPath(); c.moveTo(ROOF.x0 - ox - 26, ROOF.eaveY + 34); c.lineTo(ROOF.apexX, ROOF.apexY - 44); c.lineTo(ROOF.x1 + ox + 26, ROOF.eaveY + 34); c.lineTo(ROOF.x1 - 10, ROOF.eaveY); c.lineTo(ROOF.apexX, ROOF.apexY); c.lineTo(ROOF.x0 + 10, ROOF.eaveY); c.closePath();
    c.fillStyle = hsl(rc[0], rc[1], rc[2]); c.fill(); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke();
    c.save(); c.clip();
    for (const s of [-1, 1]) for (let row = 0; row < 2; row++) for (let i = 0; i < 34; i++) {
      const x = ROOF.apexX + s * (i * 25 + 6), y = roofYAt(x) - 12 - row * 15;
      c.fillStyle = hsl(rc[0] + r() * 14 - 7, rc[1], rc[2] + r() * 12 - 4 + row * 4); c.beginPath(); c.arc(x, y, 15, 0, 7); c.fill(); c.strokeStyle = 'rgba(50,25,25,.3)'; c.lineWidth = 1.5; c.stroke();
    }
    for (let i = 0; i < 12; i++) { const x = ROOF.x0 + r() * (ROOF.x1 - ROOF.x0); blob(c, x, roofYAt(x) - 20, 18 + r() * 14, hsl(100 + r() * 30, 40, 42, 0.9), r, 4); }
    c.restore();
    // Schornstein
    this.chimX = ROOF.apexX + (r() < 0.5 ? -1 : 1) * (240 + r() * 260);
    { const cx = this.chimX, cy = roofYAt(cx) - 30; c.fillStyle = 'hsl(22,18%,48%)'; c.beginPath(); c.roundRect(cx - 30, cy - 86, 60, 110, 4); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2.5; c.stroke(); c.fillStyle = 'hsl(22,18%,38%)'; c.beginPath(); c.roundRect(cx - 37, cy - 96, 74, 18, 5); c.fill(); c.stroke(); this.chimY = cy - 96; }
    // Dachboden-Innenraum
    c.save(); c.beginPath(); c.moveTo(ROOF.x0 + 14, ROOF.eaveY); c.lineTo(ROOF.apexX, ROOF.apexY + 4); c.lineTo(ROOF.x1 - 14, ROOF.eaveY); c.closePath(); c.clip();
    c.fillStyle = hsl(wd, 34, 26); c.fillRect(0, 0, W, FLOOR_Y[2]);
    for (const ro of h.rooms.filter((x) => x.f === 2)) this.wall(c, ro, r, wd);
    c.strokeStyle = hsl(wd, 40, 24); c.lineWidth = 9;
    for (const s of [-1, 1]) for (let i = 1; i < 7; i++) { const x = ROOF.apexX + s * i * 118; c.beginPath(); c.moveTo(x, roofYAt(x)); c.lineTo(x + s * 60, FLOOR_Y[2]); c.stroke(); }
    c.restore();
    c.strokeStyle = WD2; c.lineWidth = 16; c.lineJoin = 'round'; c.beginPath(); c.moveTo(ROOF.x0 + 10, ROOF.eaveY - 2); c.lineTo(ROOF.apexX, ROOF.apexY + 2); c.lineTo(ROOF.x1 - 10, ROOF.eaveY - 2); c.stroke();
    c.strokeStyle = WD1; c.lineWidth = 12; for (const x of [ATTIC.x0, ATTIC.x1]) { c.beginPath(); c.moveTo(x, roofYAt(x) + 4); c.lineTo(x, FLOOR_Y[2]); c.stroke(); }
    // Zimmer EG + OG
    for (const ro of h.rooms.filter((x) => x.f < 2 && x.type !== 'garten')) this.wall(c, ro, r, wd);
    // Decken / Boeden
    for (const f of [0, 1, 2]) {
      const y = FLOOR_Y[f], x0 = f === 2 ? ROOF.x0 + 6 : HX0 - 20, x1 = f === 2 ? ROOF.x1 - 6 : HX1 + 20;
      c.fillStyle = WD2; c.fillRect(x0, y, x1 - x0, 28 + (f === 0 ? 4 : 0));
      c.fillStyle = WD3; c.fillRect(x0, y - 3, x1 - x0, 11);
      c.strokeStyle = 'rgba(50,25,20,.35)'; c.lineWidth = 1.5; for (let x = x0 + 30 + r() * 30; x < x1; x += 60 + r() * 50) { c.beginPath(); c.moveTo(x, y - 3); c.lineTo(x, y + 8); c.stroke(); }
      c.strokeStyle = OUT; c.lineWidth = 2; c.strokeRect(x0, y - 3, x1 - x0, 31);
      if (f > 0) for (let x = x0 + 40; x < x1; x += 115) { c.fillStyle = WD2; c.beginPath(); c.roundRect(x - 9, y + 26, 18, 13, 3); c.fill(); }
    }
    // Aussenwaende + Tuer
    c.fillStyle = WD1; c.strokeStyle = OUT; c.lineWidth = 2.5;
    c.beginPath(); c.rect(HX1, CEIL_Y[1] - 2, 22, FLOOR_Y[0] - CEIL_Y[1] + 2); c.fill(); c.stroke();
    c.beginPath(); c.rect(HX0 - 22, CEIL_Y[1] - 2, 22, FLOOR_Y[0] - 200 - CEIL_Y[1]); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(HX0 - 26, FLOOR_Y[0]); c.lineTo(HX0 - 26, FLOOR_Y[0] - 170); c.quadraticCurveTo(HX0 - 24, FLOOR_Y[0] - 206, HX0 + 4, FLOOR_Y[0] - 206); c.lineTo(HX0 + 4, FLOOR_Y[0] - 190); c.quadraticCurveTo(HX0 - 10, FLOOR_Y[0] - 188, HX0 - 10, FLOOR_Y[0] - 168); c.lineTo(HX0 - 10, FLOOR_Y[0]); c.closePath(); c.fillStyle = WD2; c.fill(); c.stroke();
    // Zimmer-Pfosten
    for (const ro of h.rooms.filter((x) => x.type !== 'garten')) {
      if (ro.f < 2 && ro.x0 > HX0 + 5) {
        const y0 = CEIL_Y[ro.f], y1 = FLOOR_Y[ro.f];
        c.fillStyle = WD1; c.beginPath(); c.rect(ro.x0 - 8, y0, 16, y1 - y0); c.fill(); c.stroke();
        c.strokeStyle = WD2; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(ro.x0 - 56, y0 + 6); c.lineTo(ro.x0, y0 + 60); c.lineTo(ro.x0 + 56, y0 + 6); c.stroke(); c.strokeStyle = OUT; c.lineWidth = 2.5;
      } else if (ro.f === 2 && ro.x0 > ATTIC.x0 + 5) { c.fillStyle = WD1; c.beginPath(); c.rect(ro.x0 - 7, roofYAt(ro.x0), 14, FLOOR_Y[2] - roofYAt(ro.x0)); c.fill(); c.stroke(); }
    }
    // Treppe
    { const s = h.conns[0], n = 11, dx = (s.hi.x - s.lo.x) / n, dy = (FLOOR_Y[1] - FLOOR_Y[0]) / n, d = Math.sign(dx);
      c.fillStyle = 'rgba(30,15,10,.5)'; c.fillRect(Math.min(s.hi.x, s.hi.x - d * 120), FLOOR_Y[1] - 2, 120, 30);
      c.beginPath(); c.moveTo(s.lo.x - d * 14, FLOOR_Y[0]); c.lineTo(s.hi.x - d * 8, FLOOR_Y[1] + 2); c.lineTo(s.hi.x + d * 14, FLOOR_Y[1] + 2); c.lineTo(s.hi.x + d * 14, FLOOR_Y[1] + 32); c.lineTo(s.lo.x + d * 30, FLOOR_Y[0]); c.closePath(); c.fillStyle = WD2; c.fill(); c.strokeStyle = OUT; c.stroke();
      for (let i = 0; i < n; i++) { const x = s.lo.x + dx * i, y = FLOOR_Y[0] + dy * (i + 1); c.fillStyle = WD3; c.beginPath(); c.roundRect(Math.min(x, x + dx) - 3, y - 3, Math.abs(dx) + 6, 8, 2); c.fill(); c.stroke(); }
      c.strokeStyle = WD1; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(s.lo.x - d * 4, FLOOR_Y[0] - 62); c.lineTo(s.hi.x - d * 4, FLOOR_Y[1] - 62); c.stroke();
      c.lineWidth = 4; for (let i = 0; i <= n; i += 2) { const x = s.lo.x + dx * i - d * 4, y = FLOOR_Y[0] + dy * i; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 62); c.stroke(); }
    }
    // Leiter
    { const l = h.conns[1], x = l.lo.x; c.fillStyle = 'rgba(30,15,10,.55)'; c.fillRect(x - 34, FLOOR_Y[2] - 3, 68, 31);
      c.strokeStyle = WD2; c.lineWidth = 7; c.lineCap = 'round'; for (const s of [-18, 18]) { c.beginPath(); c.moveTo(x + s, FLOOR_Y[1]); c.lineTo(x + s, FLOOR_Y[2] - 48); c.stroke(); }
      c.strokeStyle = WD3; c.lineWidth = 5; for (let y = FLOOR_Y[1] - 22; y > FLOOR_Y[2] - 40; y -= 27) { c.beginPath(); c.moveTo(x - 18, y); c.lineTo(x + 18, y); c.stroke(); }
    }
    // Deko + Fenster
    for (const ro of h.rooms.filter((x) => x.type !== 'garten')) this.decor(c, ro, wd);
    for (const fu of h.furn.filter((f) => f.kind === 'fenster')) {
      const y = winY(fu.f);
      c.save(); c.globalCompositeOperation = 'destination-out'; winPath(c, fu, y); c.fill(); c.restore();
      c.save(); winPath(c, fu, y); c.clip();
      const rr2 = mulberry32(fu.v); for (let i = 0; i < 4; i++) blob(c, fu.x - 80 + rr2() * 160, y + 52 + rr2() * 30, 16 + rr2() * 10, hsl(110 + rr2() * 40, 36, 40 + rr2() * 12, 0.6), rr2, 4);
      c.fillStyle = 'rgba(255,255,255,.10)'; c.beginPath(); c.moveTo(fu.x - 70, y - 70); c.lineTo(fu.x - 20, y - 70); c.lineTo(fu.x - 70, y + 70); c.fill();
      c.restore();
      c.strokeStyle = hsl(wd, 42, 34); c.lineWidth = 12; winPath(c, fu, y); c.stroke();
      c.lineWidth = 5; c.beginPath(); c.moveTo(fu.x, y - 78); c.lineTo(fu.x, y + 66); c.moveTo(fu.x - 70, y + 4); c.lineTo(fu.x + 70, y + 4);
      c.save(); winPath(c, fu, y); c.clip(); c.stroke(); c.restore();
      if (fu.style !== 'rund') {
        c.fillStyle = hsl(wd, 42, 44); c.beginPath(); c.roundRect(fu.x - 86, y + 60, 172, 12, 4); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
        if (fu.curtain) { c.fillStyle = hsl(fu.hue, 30, 88, 0.92); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(fu.x + s * 84, y - 86); c.quadraticCurveTo(fu.x + s * 40, y - 60, fu.x + s * 62, y + 10); c.quadraticCurveTo(fu.x + s * 70, y + 40, fu.x + s * 88, y + 56); c.closePath(); c.fill(); c.strokeStyle = 'rgba(70,40,35,.4)'; c.stroke(); } c.strokeStyle = hsl(wd, 40, 28); c.lineWidth = 5; c.beginPath(); c.moveTo(fu.x - 96, y - 88); c.lineTo(fu.x + 96, y - 88); c.stroke(); }
        for (let i = 0; i < 3; i++) { const px = fu.x - 46 + i * 46; c.fillStyle = hsl(18, 45, 52); c.beginPath(); c.roundRect(px - 9, y + 44, 18, 16, 3); c.fill(); leafAt(c, px, y + 46, Math.PI - 0.4, 18, 'hsl(115,45%,42%)'); leafAt(c, px, y + 46, Math.PI + 0.4, 18, 'hsl(125,45%,38%)'); }
      }
    }
    // ---------- Vordergrund ----------
    c = this.fg.getContext('2d'); c.clearRect(0, 0, W, H); r = mulberry32(h.seed + 99);
    try { c.filter = 'blur(5px)'; } catch (e) { /* egal */ }
    for (let i = 0; i < 22; i++) { const left = i % 2 === 0; const x = left ? r() * 230 - 60 : W - r() * 230 + 60, y = H + 30 + r() * 40; leafAt(c, x, y, Math.PI + (r() - 0.5) * 1.5, 70 + r() * 80, hsl(140 + r() * 60, 30, 14 + r() * 8, 0.9)); }
    for (let i = 0; i < 6; i++) leafAt(c, W - r() * 200, -30, (r() - 0.5) * 1.2, 110 + r() * 80, hsl(130 + r() * 40, 30, 16, 0.85));
    c.filter = 'none';
  }

  wall(c, ro, r, wd) {
    const y0 = ro.f === 2 ? ROOF.apexY : CEIL_Y[ro.f], y1 = FLOOR_Y[ro.f];
    const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, hsl(ro.hue, 40, 78 + ro.tone)); g.addColorStop(1, hsl(ro.hue - 6, 36, 68 + ro.tone));
    c.fillStyle = g; c.fillRect(ro.x0, y0, ro.x1 - ro.x0, y1 - y0);
    for (let i = 0; i < 16; i++) { c.fillStyle = hsl(ro.hue, 30, 60 + r() * 28, 0.13); c.beginPath(); c.ellipse(ro.x0 + r() * (ro.x1 - ro.x0), y0 + r() * (y1 - y0), 30 + r() * 60, 14 + r() * 26, r(), 0, 7); c.fill(); }
    // Holzvertaefelung
    const wh = 74; c.fillStyle = hsl(wd, 36, 50); c.fillRect(ro.x0, y1 - wh, ro.x1 - ro.x0, wh);
    c.strokeStyle = 'rgba(60,30,20,.28)'; c.lineWidth = 1.5; for (let x = ro.x0 + 10; x < ro.x1; x += 30 + r() * 8) { c.beginPath(); c.moveTo(x, y1 - wh); c.lineTo(x, y1); c.stroke(); }
    c.fillStyle = hsl(wd, 40, 38); c.fillRect(ro.x0, y1 - wh - 6, ro.x1 - ro.x0, 8);
    if (ro.f < 2) { c.fillStyle = hsl(wd, 40, 32); c.fillRect(ro.x0, y0, ro.x1 - ro.x0, 15); }
  }

  decor(c, ro, wd) {
    const r = mulberry32(ro.seed), y0 = CEIL_Y[ro.f] + 14;
    const n = 2 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) { const x = ro.x0 + 30 + r() * (ro.x1 - ro.x0 - 60); vine(c, x, ro.f === 2 ? roofYAt(x) + 8 : y0, 40 + r() * 80, r); }
    const shelf = (x, y, w) => { c.fillStyle = hsl(wd, 42, 40); c.beginPath(); c.roundRect(x, y, w, 8, 3); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke(); let px = x + 8; while (px < x + w - 22) { const k = r(); c.fillStyle = hsl(r() * 360, 42, 60); c.beginPath(); if (k < 0.6) c.roundRect(px, y - 24 - r() * 8, 16, 24 + r() * 8, 4); else c.ellipse(px + 9, y - 9, 10, 9, 0, 0, 7); c.fill(); c.stroke(); px += 24 + r() * 8; } };
    if (ro.f < 2 && ['kueche', 'vorrat', 'werkstatt', 'bad'].includes(ro.type)) {
      const fy = FLOOR_Y[ro.f] - 236; const wins = this.h.furn.filter((f) => f.kind === 'fenster' && f.f === ro.f);
      for (let i = 0; i < 3; i++) { const w = 90 + r() * 60, x = ro.x0 + 30 + r() * (ro.x1 - ro.x0 - 60 - w); if (wins.some((f) => x < f.x + 110 && x + w > f.x - 110)) continue; shelf(x, fy + r() * 20, w); break; }
    }
  }

  // Liefert Lichtstaerke 0..1 fuer ein Leuchtobjekt (weich ein-/ausblendend)
  lightOf(fu, world, night, active, dt) {
    const ro = roomAt(this.h, fu.f, fu.x);
    const awake = world.wichtls.some((w) => !w.asleep && w.pos.f === fu.f && w.pos.x >= ro.x0 - 20 && w.pos.x <= ro.x1 + 20);
    let target = 0;
    if (fu.kind === 'laterne' || fu.kind === 'pilzlampe') target = night > 0.12 && awake ? 1 : night > 0.12 ? 0.1 : 0;
    else if (fu.kind === 'herd') target = active ? 1 : 0;
    else if (fu.kind === 'kamin') target = active || (awake && (night > 0.2 || world.weather === 'schnee' || world.weather === 'regen' || world.weather === 'gewitter')) ? 1 : 0;
    const cur = this.lvl.get(fu.id) ?? target; const nx = cur + clamp(target - cur, -dt * 1.5, dt * 1.5); this.lvl.set(fu.id, nx); return nx;
  }

  frame(c, world, t, dt, hour, cb) {
    const h = this.h, sky = skyAt(hour); let night = sky.night;
    const wx = world.weather, cloudy = wx === 'regen' || wx === 'gewitter' ? 0.65 : wx === 'wolken' || wx === 'schnee' || wx === 'nebel' ? 0.4 : 0;
    const grey = [125, 132, 150].map((v) => v * (1 - night * 0.75));
    const top = sky.top.map((v, i) => lerp(v, grey[i], cloudy)), bot = sky.bot.map((v, i) => lerp(v, grey[i] + 30, cloudy));
    // Himmel
    const g = c.createLinearGradient(0, 0, 0, 900); g.addColorStop(0, rgb(top)); g.addColorStop(1, rgb(bot)); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (night > 0.3) { const sr = mulberry32(77); c.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { const x = sr() * W, y = sr() * 620, tw = 0.5 + 0.5 * Math.sin(t * (0.5 + sr() * 2) + i); c.globalAlpha = (night - 0.3) * 1.4 * (0.35 + tw * 0.65) * (1 - cloudy); c.beginPath(); c.arc(x, y, 0.8 + sr() * 1.6, 0, 7); c.fill(); } c.globalAlpha = 1; }
    // Sonne / Mond
    { const k = (hour - 6) / 14; if (k > 0 && k < 1) { const x = 200 + k * 1500, y = 520 - Math.sin(k * Math.PI) * 420; const sg = c.createRadialGradient(x, y, 10, x, y, 130); sg.addColorStop(0, 'rgba(255,245,200,.95)'); sg.addColorStop(0.25, 'rgba(255,230,160,.5)'); sg.addColorStop(1, 'rgba(255,230,160,0)'); c.fillStyle = sg; c.globalAlpha = 1 - cloudy * 0.8; c.fillRect(x - 130, y - 130, 260, 260); c.globalAlpha = 1; }
      const m = ((hour + 5) % 24) / 12; if (m > 0 && m < 1 && night > 0.2) { const x = 250 + m * 1400, y = 480 - Math.sin(m * Math.PI) * 380; c.globalAlpha = night * (1 - cloudy * 0.7); c.fillStyle = 'rgba(230,235,255,.16)'; c.beginPath(); c.arc(x, y, 62, 0, 7); c.fill(); c.fillStyle = '#f1f0e2'; c.beginPath(); c.arc(x, y, 30, 0, 7); c.fill(); c.fillStyle = 'rgba(190,195,215,.6)'; c.beginPath(); c.arc(x - 8, y - 6, 6, 0, 7); c.arc(x + 9, y + 8, 4, 0, 7); c.fill(); c.globalAlpha = 1; this.moon = [x, y]; } else this.moon = null; }
    // Wolken
    { const n = wx === 'sonne' ? 3 : 8; const cr = mulberry32(5); for (let i = 0; i < n; i++) { const sp = 6 + cr() * 10, x = ((cr() * 2400 + t * sp) % 2400) - 240, y = 60 + cr() * 300, s = 0.7 + cr() * 0.9; c.fillStyle = `rgba(${255 - night * 150 - cloudy * 40 | 0},${255 - night * 150 - cloudy * 40 | 0},${255 - night * 110 - cloudy * 30 | 0},${0.55 + cloudy * 0.3})`; for (const [dx, dy, rad] of [[0, 0, 44], [46, 8, 36], [-44, 10, 32], [16, -22, 34], [80, 16, 24]]) { c.beginPath(); c.arc(x + dx * s, y + dy * s, rad * s, 0, 7); c.fill(); } } }
    c.drawImage(this.far, 0, 0);
    if (wx === 'nebel') { c.fillStyle = `rgba(225,230,235,${0.42 * (1 - night * 0.5)})`; c.fillRect(0, 0, W, H); }
    // Regen / Schnee
    if (wx === 'regen' || wx === 'gewitter') { c.strokeStyle = 'rgba(210,225,245,.5)'; c.lineWidth = 2; c.beginPath(); const pr = mulberry32(9); for (let i = 0; i < 170; i++) { const x = (pr() * W + t * 160) % W, y = (pr() * H + t * (900 + pr() * 300)) % H; c.moveTo(x, y); c.lineTo(x + 5, y + 24); } c.stroke(); }
    if (wx === 'schnee') { c.fillStyle = 'rgba(255,255,255,.85)'; const pr = mulberry32(11); for (let i = 0; i < 140; i++) { const sp = 40 + pr() * 50, x = (pr() * W + Math.sin(t * 0.7 + i) * 26 + W) % W, y = (pr() * H + t * sp) % H; c.beginPath(); c.arc(x, y, 2 + pr() * 2.5, 0, 7); c.fill(); } }
    // Rauch
    const lights = []; const active = cb.activeIds;
    const fires = h.furn.filter((f) => f.kind === 'kamin' || f.kind === 'herd');
    const smoke = Math.max(0, ...fires.map((f) => this.lvl.get(f.id) || 0));
    if (smoke > 0.2) for (let i = 0; i < 6; i++) { const p = (t * 0.1 + i / 6) % 1; c.fillStyle = `rgba(235,232,228,${0.5 * smoke * (1 - p)})`; c.beginPath(); c.arc(this.chimX + Math.sin(p * 5 + i) * 16 + p * 50, this.chimY - p * 190, 13 + p * 30, 0, 7); c.fill(); }
    c.drawImage(this.house, 0, 0);
    // Moebel
    const env = (fu) => ({ wood: h.pal.wood, t, y: FLOOR_Y[fu.f], ceil: fu.f === 2 ? roofYAt(fu.x) + 6 : CEIL_Y[fu.f] + 12, night, lit: this.lvl.get(fu.id) || 0, active: active.has(fu.id), meals: world.meals, growth: fu.growth, ownerName: cb.ownerName(fu), memLook: fu.memorial ? cb.memLook(fu) : null, drawFace: cb.drawFace });
    const by = (layer) => h.furn.filter((f) => FDEF[f.kind].layer === layer && f.kind !== 'fenster' && !f.carriedBy);
    for (const fu of h.furn) if (FDEF[fu.kind].light) { const lv = this.lightOf(fu, world, night, active.has(fu.id), dt); if (lv > 0.02) { const fl = fu.kind === 'kamin' || fu.kind === 'herd' ? 0.88 + Math.sin(t * 11 + fu.v) * 0.07 + Math.sin(t * 23) * 0.05 : 1; const ly = fu.kind === 'laterne' ? (fu.f === 2 ? roofYAt(fu.x) : CEIL_Y[fu.f]) + 90 : FLOOR_Y[fu.f] - 50; lights.push({ x: fu.x, y: ly, r: fu.kind === 'pilzlampe' ? 170 : fu.kind === 'laterne' ? 330 : 300, a: lv * fl, hue: fu.kind === 'pilzlampe' ? fu.hue : 34 }); } }
    for (const fu of by('floor')) drawFurn(c, fu, 'back', env(fu));
    for (const fu of by('wall')) drawFurn(c, fu, 'back', env(fu));
    for (const fu of by('back')) drawFurn(c, fu, 'back', env(fu));
    for (const fu of by('mid')) drawFurn(c, fu, 'back', env(fu));
    cb.wichtls(c, true);
    for (const fu of by('mid')) drawFurn(c, fu, 'front', env(fu));
    for (const fu of by('ceil')) drawFurn(c, fu, 'back', env(fu));
    cb.wichtls(c, false);
    // Gluehwuermchen
    if (night > 0.6 && world.fireflies) { const pr = mulberry32(21); for (let i = 0; i < 22; i++) { const x = 30 + pr() * 370 + Math.sin(t * 0.6 + i * 2) * 30, y = 620 + pr() * 320 + Math.cos(t * 0.5 + i) * 24, a = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7); lights.push({ x, y, r: 26, a: a * 0.9, hue: 70, tiny: true }); } }
    c.drawImage(this.fg, 0, 0);
    // Dunkelheit mit Lichtloechern
    const flash = wx === 'gewitter' && (t % 9) < 0.12;
    if (night > 0.02) {
      const d = this.dark.getContext('2d'); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W / 2, H / 2);
      d.fillStyle = `rgba(14,14,46,${night * 0.66})`; d.fillRect(0, 0, W / 2, H / 2);
      d.globalCompositeOperation = 'destination-out';
      for (const l of lights) { const gg = d.createRadialGradient(l.x / 2, l.y / 2, 0, l.x / 2, l.y / 2, l.r / 2); gg.addColorStop(0, `rgba(0,0,0,${0.95 * l.a})`); gg.addColorStop(0.5, `rgba(0,0,0,${0.5 * l.a})`); gg.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gg; d.fillRect((l.x - l.r) / 2, (l.y - l.r) / 2, l.r, l.r); }
      if (this.moon) { const [mx, my] = this.moon; const gg = d.createRadialGradient(mx / 2, my / 2, 0, mx / 2, my / 2, 60); gg.addColorStop(0, 'rgba(0,0,0,.9)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = gg; d.fillRect(mx / 2 - 60, my / 2 - 60, 120, 120); }
      c.drawImage(this.dark, 0, 0, W, H);
    }
    c.globalCompositeOperation = 'lighter';
    for (const l of lights) { const k = l.tiny ? 0.8 : 0.1 + night * 0.16; const gg = c.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r * (l.tiny ? 0.5 : 0.8)); gg.addColorStop(0, hsl(l.hue, 95, 62, k * l.a)); gg.addColorStop(1, hsl(l.hue, 95, 50, 0)); c.fillStyle = gg; c.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2); }
    c.globalCompositeOperation = 'source-over';
    if (flash) { c.fillStyle = 'rgba(240,240,255,.35)'; c.fillRect(0, 0, W, H); }
    // Abendstimmung
    const dusk = Math.max(0, 1 - Math.abs(hour - 19) / 1.6, 1 - Math.abs(hour - 6) / 1.2);
    if (dusk > 0) { c.fillStyle = `rgba(255,140,70,${dusk * 0.09})`; c.fillRect(0, 0, W, H); }
    // Vignette
    const vg = c.createRadialGradient(W / 2, H / 2, H * 0.55, W / 2, H / 2, H * 1.05); vg.addColorStop(0, 'rgba(30,15,30,0)'); vg.addColorStop(1, 'rgba(30,15,30,.38)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
    cb.overlay(c);
  }
}
