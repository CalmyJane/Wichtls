// Prozedurale Wichtl-Zeichnung (Chibi-Stil) – komplett aus Formen, keine Bilddateien.
import { col } from './util.js';

const OUT = 'rgba(70,40,35,.75)';
function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); }
function fs(c, fillc, stroke = true) { c.fillStyle = fillc; c.fill(); if (stroke) { c.strokeStyle = OUT; c.lineWidth = 2.2; c.stroke(); } }

export const HATS = ['spitz', 'blatt', 'brille', 'kapuze', 'pilz', 'blume', 'geweih', 'muetze', 'krone', 'none'];
export const HAIRSTYLES = 5;

export function randomLook(r) {
  const skinL = r.pick([[24, 60, 84], [22, 55, 78], [28, 50, 72], [20, 45, 62], [18, 40, 50], [30, 65, 88]]);
  const hair = r.pick([[40, 30, 90], [350, 55, 58], [30, 60, 40], [45, 75, 68], [265, 25, 70], [95, 35, 45], [15, 70, 50], [200, 30, 60], [20, 30, 25], [330, 45, 75]]);
  return {
    skin: skinL, hair, hairStyle: r.i(0, HAIRSTYLES - 1),
    hat: r.pick(HATS), hatCol: [r.f(0, 360), r.f(30, 55), r.f(35, 55)],
    outfit: [r.f(0, 360), r.f(25, 50), r.f(38, 58)], accent: [r.f(0, 360), r.f(55, 80), r.f(52, 65)],
    beard: r.chance(0.3), cheek: r.f(0.3, 0.55),
  };
}

function arm(c, sx, sy, ang, len, L, bend = 0) {
  const ex = sx + Math.sin(ang) * len, ey = sy + Math.cos(ang) * len;
  c.lineCap = 'round';
  c.strokeStyle = OUT; c.lineWidth = 11.5; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + Math.sin(ang + bend) * len * 0.5, sy + Math.cos(ang + bend) * len * 0.5, ex, ey); c.stroke();
  c.strokeStyle = col(L.outfit, -6); c.lineWidth = 8; c.stroke();
  ell(c, ex, ey, 5, 5); fs(c, col(L.skin));
  return [ex, ey];
}
function leg(c, x, ang, L, len = 17) {
  c.save(); c.translate(x, -18); c.rotate(ang);
  c.lineCap = 'round'; c.strokeStyle = OUT; c.lineWidth = 12; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, len - 4); c.stroke();
  c.strokeStyle = col(L.outfit, -22, 1, -10); c.lineWidth = 8.5; c.stroke();
  ell(c, 3, len, 9.5, 6.5); fs(c, 'hsl(24,35%,30%)');
  c.restore();
}

function hat(c, L, t) {
  const hc = L.hatCol;
  switch (L.hat) {
    case 'spitz': {
      c.beginPath(); c.moveTo(-33, -99); c.quadraticCurveTo(-14, -140, 2, -166); c.quadraticCurveTo(24, -176, 40 + Math.sin(t * 1.5) * 2, -150); c.quadraticCurveTo(22, -160, 16, -150); c.quadraticCurveTo(28, -120, 34, -99); c.closePath(); fs(c, col(hc));
      ell(c, 0, -99, 43, 10); fs(c, col(hc, -8));
      c.fillStyle = col(L.accent, 15); star(c, 4, -122, 6); break;
    }
    case 'pilz': {
      c.beginPath(); c.moveTo(-46, -96); c.bezierCurveTo(-44, -150, 44, -150, 46, -96); c.quadraticCurveTo(0, -86, -46, -96); c.closePath(); fs(c, col(hc, 0, 1, 20));
      c.fillStyle = 'rgba(255,250,235,.9)'; for (const [x, y, r] of [[-22, -118, 6], [6, -128, 7.5], [26, -110, 5], [-6, -106, 4]]) { ell(c, x, y, r, r * 0.8); c.fill(); } break;
    }
    case 'muetze': {
      c.beginPath(); c.moveTo(-31, -93); c.bezierCurveTo(-34, -132, 34, -132, 31, -93); c.closePath(); fs(c, col(hc));
      c.beginPath(); c.roundRect(-33, -99, 66, 11, 5); fs(c, col(hc, 14));
      ell(c, 0, -126, 8, 8); fs(c, col(L.accent, 10)); break;
    }
    case 'blatt': {
      for (const [x, y, a] of [[-20, -100, -0.9], [-4, -108, -0.2], [14, -105, 0.5], [26, -96, 1.1]]) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 4); c.quadraticCurveTo(-11, -10, 0, -24); c.quadraticCurveTo(11, -10, 0, 4); fs(c, col([110 + a * 15, 45, 42])); c.restore(); }
      flower(c, -14, -100, 7, col(L.accent)); break;
    }
    case 'blume': flower(c, 22, -100, 10, col(L.accent)); break;
    case 'brille': {
      c.strokeStyle = 'hsl(25,30%,28%)'; c.lineWidth = 6; c.beginPath(); c.arc(0, -80, 30, Math.PI * 1.13, Math.PI * 1.87); c.stroke();
      for (const x of [-4, 18]) { ell(c, x, -101, 10, 9); fs(c, 'hsl(35,40%,45%)'); ell(c, x, -101, 6.5, 5.5); c.fillStyle = 'hsl(195,50%,78%)'; c.fill(); c.fillStyle = 'rgba(255,255,255,.7)'; ell(c, x - 2, -103, 2, 1.5); c.fill(); } break;
    }
    case 'geweih': {
      c.strokeStyle = 'hsl(28,35%,35%)'; c.lineWidth = 4; c.lineCap = 'round';
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 14, -103); c.quadraticCurveTo(s * 22, -120, s * 20, -134); c.moveTo(s * 19, -118); c.lineTo(s * 31, -126); c.moveTo(s * 20, -126); c.lineTo(s * 12, -136); c.stroke(); }
      c.save(); c.translate(22, -134); c.rotate(0.6); c.beginPath(); c.moveTo(0, 3); c.quadraticCurveTo(-7, -6, 0, -14); c.quadraticCurveTo(7, -6, 0, 3); fs(c, 'hsl(100,45%,45%)'); c.restore(); break;
    }
    case 'krone': {
      c.beginPath(); c.moveTo(-22, -100); c.lineTo(-24, -120); c.lineTo(-12, -110); c.lineTo(0, -124); c.lineTo(12, -110); c.lineTo(24, -120); c.lineTo(22, -100); c.closePath(); fs(c, 'hsl(45,80%,60%)'); break;
    }
  }
}
function star(c, x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); }
function flower(c, x, y, r, colr) { for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; ell(c, x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, r * 0.55, r * 0.55); fs(c, colr); } ell(c, x, y, r * 0.42, r * 0.42); fs(c, 'hsl(45,90%,62%)', false); }

function hairBack(c, L, hairC) {
  const st = L.hat === 'kapuze' ? -1 : L.hairStyle;
  if (st === -1) { // Kapuze
    c.beginPath(); c.moveTo(-36, -62); c.bezierCurveTo(-48, -112, -18, -122, 0, -118); c.bezierCurveTo(26, -122, 46, -104, 37, -62); c.quadraticCurveTo(0, -50, -36, -62); c.closePath(); fs(c, col(L.hatCol));
    c.beginPath(); c.moveTo(-30, -108); c.quadraticCurveTo(-48, -128, -58, -112); c.quadraticCurveTo(-46, -112, -36, -96); fs(c, col(L.hatCol, -5)); return;
  }
  c.beginPath();
  if (st === 0) { ell(c, 0, -84, 35, 31); }
  else if (st === 1) { c.moveTo(-35, -86); c.bezierCurveTo(-38, -122, 38, -122, 35, -86); c.lineTo(33, -50); c.quadraticCurveTo(22, -44, 14, -52); c.lineTo(-14, -52); c.quadraticCurveTo(-24, -44, -34, -50); c.closePath(); }
  else if (st === 2) { for (const [x, y, r] of [[-26, -92, 14], [-12, -106, 15], [8, -108, 15], [26, -94, 14], [-32, -76, 11], [32, -76, 11]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); } }
  else if (st === 3) { c.moveTo(-34, -76); for (const [x, y] of [[-46, -96], [-30, -100], [-36, -120], [-16, -110], [-8, -128], [4, -112], [22, -124], [24, -104], [42, -106], [34, -76]]) c.lineTo(x, y); c.closePath(); }
  else { c.moveTo(-36, -62); c.bezierCurveTo(-42, -124, 42, -124, 36, -62); c.quadraticCurveTo(26, -56, 22, -66); c.lineTo(-22, -66); c.quadraticCurveTo(-28, -56, -36, -62); c.closePath(); }
  fs(c, col(hairC, -6));
}
function hairFront(c, L, hairC) {
  if (L.hat === 'kapuze') { c.beginPath(); c.moveTo(-24, -98); c.quadraticCurveTo(-6, -90, 2, -100); c.quadraticCurveTo(14, -90, 26, -97); c.quadraticCurveTo(0, -112, -24, -98); fs(c, col(hairC)); return; }
  c.beginPath(); c.moveTo(-30, -86);
  c.bezierCurveTo(-32, -116, 32, -116, 30, -86);
  if (L.hairStyle === 3) { c.lineTo(22, -96); c.lineTo(14, -86); c.lineTo(6, -98); c.lineTo(-4, -87); c.lineTo(-12, -98); c.lineTo(-22, -88); }
  else if (L.hairStyle === 2) { c.quadraticCurveTo(20, -98, 10, -92); c.quadraticCurveTo(0, -100, -10, -92); c.quadraticCurveTo(-20, -98, -30, -86); }
  else { c.quadraticCurveTo(22, -100, 8, -96); c.quadraticCurveTo(-6, -90, -18, -96); c.quadraticCurveTo(-26, -96, -30, -86); }
  c.closePath(); fs(c, col(hairC));
}

/**
 * o: {x,y,face,pose,t,moving,talking,look,scale,seed,mood,old,asleep,climb,held,prop}
 */
export function drawWichtl(c, o) {
  const L = o.look, s = o.scale || 1, t = o.t + (o.seed || 0);
  const hairC = o.old ? [L.hair[0], 8, 86] : L.hair;
  c.save(); c.translate(o.x, o.y);
  const pose = o.held ? 'held' : o.moving ? (o.climb ? 'climb' : 'walk') : o.pose || 'stand';
  if (pose !== 'sleep' && pose !== 'bathe' && !o.held && !o.noShadow) { c.fillStyle = 'rgba(50,25,35,.2)'; ell(c, 0, pose === 'sit' ? 30 * s : 3, 30 * s, 7 * s); c.fill(); }
  c.scale(s * (o.face || 1), s);
  let bob = Math.sin(t * 2.2) * 1.1, lA = 0, lB = 0, aF = 0.25, aB = -0.25, lean = 0, bendF = 0, bendB = 0, armLen = 26;
  const ph = t * 9;
  if (pose === 'walk') { bob = -Math.abs(Math.sin(ph)) * 3.5; lA = Math.sin(ph) * 0.65; lB = -lA; aF = -Math.sin(ph) * 0.7; aB = -aF; lean = 0.04; }
  else if (pose === 'climb') { bob = Math.sin(ph) * 2; lA = Math.sin(ph) * 0.4; lB = -lA; aF = 2.6 + Math.sin(ph) * 0.3; aB = -2.6 + Math.sin(ph) * 0.3; }
  else if (pose === 'held') { lA = Math.sin(t * 14) * 0.6; lB = -lA; aF = 2.4 + Math.sin(t * 12) * 0.5; aB = -2.4 - Math.sin(t * 12) * 0.5; c.rotate(Math.sin(t * 6) * 0.12); }
  else if (pose === 'sit') { lA = -1.35; lB = -1.2; aF = -0.5; aB = -0.3; }
  else if (pose === 'work') { aF = -1.5 + Math.sin(t * 7) * 0.5; aB = -1.1 + Math.cos(t * 7) * 0.3; lean = 0.08; }
  else if (pose === 'reach') { aF = -2.5 + Math.sin(t * 2) * 0.15; aB = -0.3; }
  else if (pose === 'read') { aF = -1.25; aB = -1.2; }
  else if (pose === 'play') { aF = -1.0 + Math.sin(t * 9) * 0.25; aB = -1.5; lean = Math.sin(t * 2) * 0.05; }
  else if (pose === 'paint') { aF = -1.7 + Math.sin(t * 3) * 0.35; aB = 0.1; }
  else if (pose === 'look') { aF = 0.5; aB = 0.6; }
  else if (pose === 'dance') { bob = -Math.abs(Math.sin(t * 6)) * 8; lA = Math.sin(t * 6) * 0.5; lB = -lA; aF = -2.3 + Math.sin(t * 6) * 0.5; aB = 2.3 + Math.sin(t * 6) * 0.5; lean = Math.sin(t * 3) * 0.12; }
  else if (pose === 'cheer') { aF = -2.7; aB = 2.7; bob = -Math.abs(Math.sin(t * 8)) * 5; }
  else if (pose === 'sulk') { aF = 0.1; aB = -0.1; lean = 0.12; bob = 0; }
  else if (pose === 'carry') { aF = -2.9; aB = 2.9; }
  if (o.sitWalk) { lA = -1.35; lB = -1.2; }
  if (pose === 'sleep') { c.rotate(-Math.PI / 2); c.translate(-6, 30); bob = Math.sin(t * 1.2) * 1.2; }
  c.translate(0, bob); c.rotate(lean);

  const hide = pose === 'bathe';
  if (!hide) {
    arm(c, -13, -52, aB, armLen, L, bendB);
    leg(c, -8, lB, L); leg(c, 8, lA, L);
    // Koerper
    c.beginPath(); c.moveTo(-15, -58); c.lineTo(15, -58); c.quadraticCurveTo(24, -34, 22, -17); c.quadraticCurveTo(0, -9, -22, -17); c.quadraticCurveTo(-24, -34, -15, -58); c.closePath(); fs(c, col(L.outfit));
    c.strokeStyle = col(L.outfit, -18); c.lineWidth = 3.5; c.beginPath(); c.moveTo(-21, -30); c.quadraticCurveTo(0, -25, 21, -30); c.stroke();
    c.fillStyle = col(L.accent, 12); ell(c, 4, -28, 3.2, 3.2); c.fill();
    // Schal
    c.beginPath(); c.roundRect(6, -56, 9, 22, 4); fs(c, col(L.accent, -6));
    ell(c, 0, -56, 18, 8); fs(c, col(L.accent));
  } else {
    c.beginPath(); c.moveTo(-17, -58); c.lineTo(17, -58); c.lineTo(20, -40); c.lineTo(-20, -40); c.closePath(); fs(c, col(L.skin, -3));
  }
  // Kopf
  hairBack(c, L, hairC);
  for (const sgn of [-1, 1]) { c.beginPath(); c.moveTo(sgn * 26, -88); c.quadraticCurveTo(sgn * 44, -94, sgn * 54, -90 + Math.sin(t * 1.3 + sgn) * 1.5); c.quadraticCurveTo(sgn * 42, -76, sgn * 27, -72); c.closePath(); fs(c, col(L.skin, -2)); c.fillStyle = col(L.skin, -12, 0.6); c.beginPath(); c.moveTo(sgn * 30, -84); c.quadraticCurveTo(sgn * 40, -88, sgn * 46, -87); c.quadraticCurveTo(sgn * 39, -80, sgn * 30, -78); c.fill(); }
  ell(c, 0, -80, 30.5, 27.5); fs(c, col(L.skin));
  const fx = 4, closed = o.asleep || pose === 'sleep', blink = (t % 4.3) < 0.13;
  // Wangen
  c.fillStyle = `rgba(240,120,120,${L.cheek || 0.4})`; ell(c, fx - 18, -69, 6.5, 4.5); c.fill(); ell(c, fx + 19, -69, 6.5, 4.5); c.fill();
  // Augen
  const happy = o.mood > 78 && !o.talking;
  c.strokeStyle = '#3a2420'; c.fillStyle = '#3a2420'; c.lineWidth = 2.4; c.lineCap = 'round';
  for (const ex of [fx - 11, fx + 12]) {
    if (closed) { c.beginPath(); c.arc(ex, -79, 4.2, 0.15, Math.PI - 0.15); c.stroke(); }
    else if (happy) { c.beginPath(); c.arc(ex, -76, 4.2, Math.PI + 0.2, -0.2); c.stroke(); }
    else { ell(c, ex, -78, 3.8, blink ? 0.7 : 5.6); c.fill(); if (!blink) { c.fillStyle = 'rgba(255,255,255,.9)'; ell(c, ex + 1.2, -80.2, 1.4, 1.6); c.fill(); c.fillStyle = '#3a2420'; } }
  }
  if (o.mood < 28 && !closed) { c.beginPath(); c.moveTo(fx - 16, -88); c.lineTo(fx - 7, -86); c.moveTo(fx + 17, -88); c.lineTo(fx + 8, -86); c.stroke(); }
  // Mund
  c.lineWidth = 2;
  if (o.talking) { const op = 2 + Math.abs(Math.sin(t * 11)) * 3.5; ell(c, fx + 1, -66, 3.6, op); c.fillStyle = '#7a3030'; c.fill(); }
  else if (closed) { ell(c, fx + 1, -66, 2, 2.4); c.fillStyle = '#7a3030'; c.fill(); }
  else if (o.mood < 28) { c.beginPath(); c.arc(fx + 1, -62, 4, Math.PI + 0.4, -0.4); c.stroke(); }
  else { c.beginPath(); c.arc(fx + 1, -69, 4.5, 0.35, Math.PI - 0.35); c.stroke(); }
  if (o.old && L.beard) { c.beginPath(); c.moveTo(-22, -68); c.quadraticCurveTo(-20, -44, 2, -34); c.quadraticCurveTo(24, -44, 26, -68); c.quadraticCurveTo(14, -58, 2, -60); c.quadraticCurveTo(-10, -58, -22, -68); fs(c, 'hsl(40,15%,92%)'); }
  hairFront(c, L, hairC);
  hat(c, L, t);
  if (!hide) {
    const [hx, hy] = arm(c, 13, -52, aF, armLen, L, bendF);
    // Requisiten
    if (pose === 'read') { c.save(); c.translate(26, -40); c.rotate(-0.2); c.beginPath(); c.roundRect(-10, -8, 22, 16, 2); fs(c, col(L.accent, -15)); c.fillStyle = '#f6ecd6'; c.fillRect(-8, -6, 18, 12); c.restore(); }
    if (pose === 'play') { c.save(); c.translate(14, -36); c.rotate(-0.5); ell(c, 0, 0, 13, 10); fs(c, 'hsl(30,55%,50%)'); c.fillStyle = '#3a2420'; ell(c, 0, 0, 4, 4); c.fill(); c.beginPath(); c.roundRect(10, -2.5, 28, 5, 2); fs(c, 'hsl(28,45%,35%)'); c.restore(); }
    if (pose === 'paint') { c.strokeStyle = 'hsl(28,45%,35%)'; c.lineWidth = 3; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + 12, hy - 8); c.stroke(); c.fillStyle = col(L.accent); ell(c, hx + 13, hy - 9, 3, 3); c.fill(); }
    if (pose === 'work' && o.prop === 'hammer') { c.strokeStyle = 'hsl(28,45%,35%)'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + 6, hy - 16); c.stroke(); c.beginPath(); c.roundRect(hx - 2, hy - 23, 16, 9, 2); fs(c, 'hsl(220,8%,55%)'); }
    if (o.prop === 'cup') { c.beginPath(); c.roundRect(hx - 5, hy - 9, 11, 10, 2); fs(c, 'hsl(25,45%,55%)'); }
    if (o.prop === 'kanne') { c.beginPath(); c.roundRect(hx - 6, hy - 6, 14, 12, 3); fs(c, 'hsl(200,35%,60%)'); c.strokeStyle = 'hsl(200,35%,45%)'; c.lineWidth = 3; c.beginPath(); c.moveTo(hx + 8, hy - 2); c.lineTo(hx + 17, hy - 8); c.stroke(); }
  }
  c.restore();
}

// Portraet fuer die HUD-Leiste
export function drawPortrait(canvas, w, t) {
  const c = canvas.getContext('2d'); const S = canvas.width;
  c.clearRect(0, 0, S, S);
  c.save(); c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 3, 0, 7); c.clip();
  const g = c.createLinearGradient(0, 0, 0, S); g.addColorStop(0, col(w.look.outfit, 28, 1, -10)); g.addColorStop(1, col(w.look.outfit, 8, 1, -10)); c.fillStyle = g; c.fillRect(0, 0, S, S);
  const k = S / 96;
  drawWichtl(c, { x: S / 2 - 3 * k, y: S / 2 + 108 * k, face: 1, pose: 'look', t, look: w.look, scale: 1.02 * k, seed: w.seedN, mood: w.mood, old: w.old, asleep: w.asleep, noShadow: true, talking: false });
  c.restore();
  c.strokeStyle = '#fff6e4'; c.lineWidth = 3 * k; c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 2.5 * k, 0, 7); c.stroke();
}
