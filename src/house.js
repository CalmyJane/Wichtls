// Prozeduraler Hausgenerator: Querschnitt eines Holzhauses mit Etagen, Zimmern, Treppe, Leiter und Moebeln.
import { RNG, uid, clamp } from './util.js';

export const W = 1920, H = 1080;
export const HX0 = 420, HX1 = 1800;            // Hausbreite
export const FLOOR_Y = [965, 672, 380];        // Lauflinie je Etage
export const CEIL_Y = [700, 407, 70];
export const ROOF = { apexX: 1110, apexY: 70, eaveY: 407, x0: 350, x1: 1870 };
export const ATTIC = { x0: 640, x1: 1580 };
export const WALK = [[50, 1770], [450, 1770], [705, 1515]];
export const roofYAt = (x) => ROOF.apexY + Math.abs(x - ROOF.apexX) * ((ROOF.eaveY - ROOF.apexY) / (ROOF.apexX - ROOF.x0));

// layer: back (hinter Wichtls), mid (vor sitzenden/liegenden Wichtls), wall, ceil, floor
export const FDEF = {
  bett: { w: 156, layer: 'mid', movable: true, spots: [{ dx: 0, pose: 'sleep', behind: true, dy: -54 }, { dx: 0, pose: 'sleep', behind: true, dy: -148 }] },
  tisch: { w: 300, layer: 'mid', movable: true, spots: [{ dx: -125, face: 1, pose: 'sit', dy: -30 }, { dx: 125, face: -1, pose: 'sit', dy: -30 }, { dx: -45, face: 1, pose: 'sit', behind: true, dy: -30 }, { dx: 50, face: -1, pose: 'sit', behind: true, dy: -30 }] },
  herd: { w: 170, layer: 'back', tall: true, light: true, spots: [{ dx: -20, face: 1, pose: 'work' }] },
  kamin: { w: 180, layer: 'back', tall: true, light: true, spots: [{ dx: -95, face: 1, pose: 'sit', dy: -4 }, { dx: 95, face: -1, pose: 'sit', dy: -4 }] },
  sessel: { w: 120, layer: 'back', movable: true, spots: [{ dx: 0, face: 1, pose: 'sit', dy: -26 }] },
  schaukelstuhl: { w: 110, layer: 'back', movable: true, spots: [{ dx: 0, face: 1, pose: 'sit', dy: -26 }] },
  werkbank: { w: 210, layer: 'back', movable: true, spots: [{ dx: -30, face: 1, pose: 'work' }] },
  buecherregal: { w: 150, layer: 'back', tall: true, movable: true, spots: [{ dx: 0, face: 1, pose: 'reach' }] },
  schrank: { w: 130, layer: 'back', tall: true, movable: true, spots: [{ dx: 0, face: 1, pose: 'reach' }] },
  wanne: { w: 200, layer: 'mid', spots: [{ dx: -10, face: 1, pose: 'bathe', behind: true, dy: -22 }] },
  fass: { w: 80, layer: 'back', movable: true, spots: [{ dx: 0, face: 1, pose: 'reach' }] },
  vorratsregal: { w: 140, layer: 'back', tall: true, movable: true, spots: [{ dx: 0, face: 1, pose: 'reach' }] },
  kiste: { w: 100, layer: 'back', movable: true, spots: [{ dx: 0, face: 1, pose: 'sit', dy: -44 }] },
  hocker: { w: 60, layer: 'back', movable: true, spots: [{ dx: 0, face: 1, pose: 'sit', dy: -32 }] },
  teleskop: { w: 110, layer: 'back', movable: true, spots: [{ dx: -42, face: 1, pose: 'look' }] },
  laute: { w: 70, layer: 'back', movable: true, spots: [{ dx: 0, face: 1, pose: 'play' }] },
  staffelei: { w: 100, layer: 'back', movable: true, spots: [{ dx: -52, face: 1, pose: 'paint' }] },
  beet: { w: 160, layer: 'back', spots: [{ dx: -30, face: 1, pose: 'work' }, { dx: 40, face: -1, pose: 'work' }] },
  bank: { w: 150, layer: 'back', movable: true, spots: [{ dx: -32, face: 1, pose: 'sit', dy: -30 }, { dx: 32, face: -1, pose: 'sit', dy: -30 }] },
  pflanze: { w: 56, layer: 'back', movable: true, spots: [{ dx: -36, face: 1, pose: 'work' }] },
  pilzlampe: { w: 60, layer: 'back', movable: true, light: true, spots: [] },
  fenster: { w: 170, layer: 'wall', spots: [{ dx: 0, face: 1, pose: 'look' }] },
  bild: { w: 70, layer: 'wall', spots: [] },
  laterne: { w: 50, layer: 'ceil', light: true, spots: [] },
  teppich: { w: 260, layer: 'floor', spots: [] },
};

export const floorY = (f) => FLOOR_Y[f];

export function genHouse(seed) {
  const r = new RNG(seed);
  const h = { seed, rooms: [], conns: [], furn: [], pal: null };
  h.pal = {
    wall: r.f(24, 40), wood: r.f(20, 30),
    roof: r.pick([[10, 42, 38], [150, 26, 34], [262, 24, 40], [205, 26, 40], [28, 50, 40]]),
    accent: r.pick([[350, 55, 55], [200, 45, 50], [42, 70, 55], [150, 40, 45], [280, 35, 55]]),
  };
  // --- Zimmer ---
  const MINW = { kueche: 430, stube: 640, flur: 270, schlaf: 600, werkstatt: 390, bibliothek: 390, bad: 390 };
  const layout = (f, types, x0, x1) => {
    const ws = types.map((t) => MINW[t]); const rest = x1 - x0 - ws.reduce((a, b) => a + b, 0);
    const idx = types.map((t, i) => i).filter((i) => types[i] !== 'flur'), cuts = idx.map(() => r.f(0.2, 1)), cs = cuts.reduce((a, b) => a + b, 0);
    idx.forEach((i, k) => (ws[i] += (rest * cuts[k]) / cs));
    let x = x0; ws.forEach((w, i) => { h.rooms.push({ id: 'r' + f + i, type: types[i], f, x0: x, x1: x + w, hue: h.pal.wall + r.f(-8, 8), tone: r.f(-3, 3), seed: r.i(1, 1e6) }); x += w; });
  };
  h.rooms.push({ id: 'g0', type: 'garten', f: 0, x0: 40, x1: HX0, hue: 110, tone: 0, seed: r.i(1, 1e6) });
  const t0 = r.shuffle(['kueche', 'stube']); t0.splice(r.i(0, 2), 0, 'flur');
  layout(0, t0, HX0, HX1);
  layout(1, r.shuffle(['schlaf', 'werkstatt', r.pick(['bibliothek', 'bad'])]), HX0, HX1);
  const t2 = r.shuffle(['dachkammer', 'sternwarte']);
  const mid = r.f(1060, 1200) - (t2[0] === 'dachkammer' ? 0 : 150);
  h.rooms.push({ id: 'r20', type: t2[0], f: 2, x0: ATTIC.x0, x1: mid, hue: h.pal.wall + r.f(-8, 8), tone: r.f(-3, 3), seed: r.i(1, 1e6) });
  h.rooms.push({ id: 'r21', type: t2[1], f: 2, x0: mid, x1: ATTIC.x1, hue: h.pal.wall + r.f(-8, 8), tone: r.f(-3, 3), seed: r.i(1, 1e6) });

  // --- Treppe im Flur (EG -> OG) und Leiter (OG -> Dach) ---
  const flur = h.rooms.find((x) => x.type === 'flur'), dir = r.pick([-1, 1]);
  const xb = dir > 0 ? flur.x0 + 48 : flur.x1 - 48, xt = xb + dir * 172;
  h.conns.push({ type: 'treppe', lo: { f: 0, x: xb }, hi: { f: 1, x: xt } });
  const noBed = h.rooms.filter((x) => x.f === 1 && x.type !== 'schlaf' && x.type !== 'werkstatt');
  let lx = 1000; for (let i = 0; i < 200; i++) { const ro = r.pick(noBed); lx = r.f(Math.max(ro.x0 + 75, 760), Math.min(ro.x1 - 75, 1460)); if (Math.abs(lx - xt) > 150 && lx > 750 && lx < 1470 && Math.abs(lx - mid) > 70) break; }
  h.conns.push({ type: 'leiter', lo: { f: 1, x: lx }, hi: { f: 2, x: lx } });

  // --- Moebel ---
  const reserved = [[], [], []];
  reserved[0].push([flur.x0, flur.x1]);
  reserved[1].push([xt - 42, xt + 42], [lx - 38, lx + 38]);
  reserved[2].push([lx - 38, lx + 38]);
  h.reserved = reserved;
  const add = (kind, room, o = {}) => placeFurn(h, kind, room, r, o);
  const BIG = ['bett', 'herd', 'kamin', 'buecherregal', 'vorratsregal', 'schrank', 'wanne', 'tisch', 'werkbank'];
  // 1) das Wichtigste jedes Zimmers
  const MAIN = { kueche: ['herd', 'vorratsregal'], stube: ['tisch', 'kamin'], werkstatt: ['werkbank'], bibliothek: ['buecherregal', 'sessel'], schlaf: ['bett', 'bett', 'bett'], bad: ['wanne'], dachkammer: ['bett', 'bett'], sternwarte: ['teleskop'], garten: ['beet', 'bank', 'beet'], flur: [] };
  const EXTRA = { kueche: ['fass', 'pflanze'], stube: ['sessel', 'teppich', 'bild', 'pflanze'], werkstatt: ['hocker', 'kiste', 'bild'], bibliothek: ['buecherregal', 'teppich', 'pilzlampe', 'pflanze'], schlaf: ['schrank', 'pflanze', 'bild'], bad: ['pflanze', 'hocker'], dachkammer: ['kiste', 'bild'], sternwarte: ['laute', 'staffelei', 'hocker'], garten: [], flur: [] };
  for (const ro of h.rooms) for (const k of MAIN[ro.type]) add(k, ro, { pack: BIG.includes(k) });
  // 2) was es im Haus auf jeden Fall geben soll
  const inner = h.rooms.filter((x) => x.type !== 'garten' && x.type !== 'flur');
  for (const k of ['tisch', 'herd', 'werkbank', 'buecherregal', 'sessel', 'laute', 'staffelei']) if (!h.furn.some((f) => f.kind === k)) { for (const ro of r.shuffle(inner)) if (add(k, ro, { pack: true })) break; }
  for (const ro of r.shuffle(h.rooms.filter((x) => x.f > 0))) { if (h.furn.filter((f) => f.kind === 'bett').length >= 5) break; add('bett', ro, { pack: true }); }
  { const beds = h.furn.filter((f) => f.kind === 'bett'); for (let i = 0; i < 5 - beds.length && i < beds.length; i++) beds[i].bunk = true; }
  // 3) Fenster und Laternen
  for (const ro of h.rooms) {
    if (ro.type === 'garten') continue;
    if (ro.type !== 'flur') {
      add('fenster', ro, { style: ro.f === 2 ? 'rund' : r.pick(['bogen', 'bogen', 'eckig', 'rund']), curtain: r.chance(0.6), hue: r.f(0, 360) });
      if (ro.x1 - ro.x0 > 560 && ro.f < 2 && r.chance(0.7)) add('fenster', ro, { style: r.pick(['bogen', 'eckig']), curtain: r.chance(0.5), hue: r.f(0, 360) });
    }
    add('laterne', ro, {});
  }
  // 4) Gemuetliches
  for (const ro of h.rooms) for (const k of EXTRA[ro.type]) if (r.chance(0.6)) add(k, ro, {});
  return h;
}

export function roomAt(h, f, x) {
  return h.rooms.find((r) => r.f === f && x >= r.x0 && x < r.x1) || h.rooms.find((r) => r.f === f) || h.rooms[0];
}
export function roomOf(h, fu) { return roomAt(h, fu.f, fu.x); }

function overlaps(h, f, x, w, self, tall) {
  for (const [a, b] of h.reserved[f]) if (x + w / 2 > a && x - w / 2 < b) return true;
  for (const o of h.furn) {
    if (o === self || o.f !== f) continue;
    const d = FDEF[o.kind];
    if (d.layer === 'wall') continue;
    if (d.layer === 'ceil' || d.layer === 'floor') continue;
    if (Math.abs(o.x - x) < (d.w + w) / 2 + 8) return true;
  }
  return false;
}

// Sucht einen freien Platz; gibt x oder null zurueck
export function findFree(h, kind, room, rnd, self = null, pack = false) {
  const d = FDEF[kind]; const pad = 22;
  let a = room.x0 + pad + d.w / 2, b = room.x1 - pad - d.w / 2;
  if (room.f === 2) { a = Math.max(a, WALK[2][0] - 10 + (d.tall ? 90 : 0)); b = Math.min(b, WALK[2][1] + 10 - (d.tall ? 90 : 0)); }
  if (room.type === 'garten') { a = 90; b = 360; }
  if (b < a) return null;
  for (let i = 0; i < 60; i++) {
    const x = a + rnd() * (b - a);
    if (d.layer === 'wall') {
      if (h.furn.some((o) => o !== self && o.f === room.f && (FDEF[o.kind].layer === 'wall' || FDEF[o.kind].tall) && Math.abs(o.x - x) < (FDEF[o.kind].w + d.w) / 2 + 14)) continue;
      const st = h.conns[0]; if (room.f === 0 && x > Math.min(st.lo.x, st.hi.x) - 80 && x < Math.max(st.lo.x, st.hi.x) + 80) continue;
      return x;
    }
    if (d.layer === 'ceil') {
      if (h.conns.some((c) => c.lo.f === room.f && Math.abs(c.hi.x - x) < 130)) continue;
      if (h.furn.some((o) => o !== self && o.f === room.f && FDEF[o.kind].tall && Math.abs(o.x - x) < 90)) continue;
      return x;
    }
    if (d.layer === 'floor') return x;
    if (!pack && !overlaps(h, room.f, x, d.w, self, false)) return x;
    if (pack) break;
  }
  if (d.layer === 'wall') { let best = null, bd = -1; for (let i = 0; i < 24; i++) { const x = a + rnd() * (b - a); const dist = Math.min(...h.furn.filter((o) => o !== self && o.f === room.f && (FDEF[o.kind].layer === 'wall' || FDEF[o.kind].tall)).map((o) => Math.abs(o.x - x)), 999); if (dist > bd) { bd = dist; best = x; } } return bd > 60 ? best : null; }
  if (d.layer !== 'back' && d.layer !== 'mid') return null;
  // systematisch absuchen (von einer zufaelligen Seite)
  const dir = rnd() < 0.5 ? 1 : -1;
  for (let x = dir > 0 ? a : b; x >= a && x <= b; x += dir * 8) if (!overlaps(h, room.f, x, d.w, self, false)) return x;
  return null;
}

export function placeFurn(h, kind, room, r, o = {}) {
  const rnd = r.r ? () => r.r() : Math.random;
  const x = findFree(h, kind, room, rnd, null, !!o.pack); delete o.pack;
  if (x == null) return null;
  const fu = { id: uid('f'), kind, f: room.f, x: Math.round(x), v: Math.floor(rnd() * 1000), hue: Math.floor(rnd() * 360), ...o };
  h.furn.push(fu);
  return fu;
}

export function spotOf(fu, i = 0) {
  const d = FDEF[fu.kind]; const s = d.spots[i] || d.spots[0] || { dx: 0, pose: 'stand' };
  return { x: fu.x + s.dx, f: fu.f, face: s.face || 1, pose: s.pose, behind: !!s.behind, dy: s.dy || 0 };
}

export function findPath(h, from, to) {
  const pts = []; let f = from.f;
  let guard = 0;
  while (f !== to.f && guard++ < 5) {
    const up = to.f > f; const c = h.conns[up ? f : f - 1];
    const a = up ? c.lo : c.hi, b = up ? c.hi : c.lo;
    pts.push({ x: a.x, f: a.f, mode: 'walk' }); pts.push({ x: b.x, f: b.f, mode: c.type }); f = b.f;
  }
  pts.push({ x: clamp(to.x, WALK[to.f][0], WALK[to.f][1]), f: to.f, mode: 'walk' });
  return pts;
}

export function pathLen(h, from, to) {
  let len = 0, x = from.x, f = from.f;
  for (const p of findPath(h, from, to)) { len += Math.abs(p.x - x) + Math.abs(FLOOR_Y[p.f] - FLOOR_Y[f]) * 1.5; x = p.x; f = p.f; }
  return len;
}
