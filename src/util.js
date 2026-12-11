// Kleine Helfer: Zufall mit Seed, Mathe, Farben
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export class RNG {
  constructor(seed) { this.seed = seed >>> 0; this.r = mulberry32(this.seed); }
  f(a = 0, b = 1) { return a + this.r() * (b - a); }
  i(a, b) { return Math.floor(this.f(a, b + 1)); }
  pick(arr) { return arr[Math.floor(this.r() * arr.length)]; }
  chance(p) { return this.r() < p; }
  shuffle(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  weighted(items) { // [[item, weight], ...]
    let sum = 0; for (const [, w] of items) sum += Math.max(0, w);
    if (sum <= 0) return null;
    let x = this.r() * sum;
    for (const [it, w] of items) { x -= Math.max(0, w); if (x <= 0) return it; }
    return items[items.length - 1][0];
  }
}
// Unseeded Zufall fuer die laufende Simulation
export const R = {
  f: (a = 0, b = 1) => a + Math.random() * (b - a),
  i: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
  pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
  chance: (p) => Math.random() < p,
  weighted(items) {
    let sum = 0; for (const [, w] of items) sum += Math.max(0, w);
    if (sum <= 0) return null;
    let x = Math.random() * sum;
    for (const [it, w] of items) { x -= Math.max(0, w); if (x <= 0) return it; }
    return items[items.length - 1][0];
  },
};
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);
let _uid = 0;
export const uid = (p = 'x') => p + Date.now().toString(36).slice(-4) + (_uid++).toString(36) + Math.floor(Math.random() * 1296).toString(36);

export function hsl(h, s, l, a = 1) { return `hsla(${((h % 360) + 360) % 360},${s}%,${l}%,${a})`; }
// Farbe als [h,s,l] speichern -> leicht abdunkeln/aufhellen
export const col = (c, dl = 0, a = 1, ds = 0) => hsl(c[0], clamp(c[1] + ds, 0, 100), clamp(c[2] + dl, 0, 100), a);
export function fill(tpl, vars) { return tpl.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? '…')); }
export function fmtTime(t) { const d = new Date(t * 1000); return d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0'); }
export function fmtDate(t) { const d = new Date(t * 1000); return d.getDate() + '.' + (d.getMonth() + 1) + '. ' + fmtTime(t); }
export function hourOf(t) { const d = new Date(t * 1000); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; }

// localStorage kann in eingebetteten oder privaten Ansichten fehlen oder werfen.
const memStore = {};
export const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return k in memStore ? memStore[k] : null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { memStore[k] = v; } },
};
