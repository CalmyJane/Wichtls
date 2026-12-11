// Moebel-Zeichnungen. Ursprung (0,0) = Mitte unten auf dem Fussboden.
// part: 'back' (hinter Wichtls) oder 'front' (vor sitzenden/liegenden Wichtls)
import { hsl, mulberry32 } from './util.js';

const OUT = 'rgba(70,40,35,.7)';
function rr(c, x, y, w, h, r, f, s = true) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = f; c.fill(); if (s) { c.strokeStyle = OUT; c.lineWidth = 2.2; c.stroke(); } }
function ell(c, x, y, rx, ry, f, s = true) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fillStyle = f; c.fill(); if (s) { c.strokeStyle = OUT; c.lineWidth = 2.2; c.stroke(); } }
function poly(c, pts, f, s = true) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = f; c.fill(); if (s) { c.strokeStyle = OUT; c.lineWidth = 2.2; c.stroke(); } }
function leaf(c, x, y, a, len, f) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-len * 0.38, -len * 0.5, 0, -len); c.quadraticCurveTo(len * 0.38, -len * 0.5, 0, 0); c.fillStyle = f; c.fill(); c.strokeStyle = 'rgba(40,60,35,.5)'; c.lineWidth = 1.5; c.stroke(); c.restore(); }
function flame(c, x, y, s, t) { for (const [k, colr] of [[1, 'hsl(18,95%,55%)'], [0.68, 'hsl(38,100%,60%)'], [0.38, 'hsl(52,100%,78%)']]) { const w = 13 * s * k, h = (30 + Math.sin(t * 9 + k * 5) * 5) * s * k; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * 1.1, y - h * 0.5, x + Math.sin(t * 7 + k) * 3 * s, y - h); c.quadraticCurveTo(x + w * 1.1, y - h * 0.5, x + w, y); c.closePath(); c.fillStyle = colr; c.fill(); } }

export function drawFurn(c, fu, part, env) {
  const wd = env.wood, t = env.t, r = mulberry32(fu.v * 7919 + 13);
  const W1 = hsl(wd, 42, 46), W2 = hsl(wd, 40, 36), W3 = hsl(wd, 45, 58);
  const hue = fu.hue || 0;
  c.save(); c.translate(fu.x, env.y);
  switch (fu.kind) {
    case 'bett': {
      c.scale(0.9, 0.9);
      const levels = fu.bunk ? [0, -104] : [0];
      if (part === 'back') {
        if (fu.bunk) { rr(c, -86, -190, 14, 190, 5, W2); rr(c, 72, -160, 13, 160, 5, W2); c.strokeStyle = W2; c.lineWidth = 5; c.lineCap = 'round'; for (const x of [96, 116]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x - 8, -140); c.stroke(); } c.strokeStyle = W3; c.lineWidth = 4; for (let y = -22; y > -130; y -= 26) { c.beginPath(); c.moveTo(95 + y * 0.057, y); c.lineTo(115 + y * 0.057, y); c.stroke(); } }
        for (const o of levels) {
          if (!o) { rr(c, -86, -78, 14, 78, 5, W2); rr(c, 72, -50, 13, 50, 5, W2); }
          rr(c, -78, o - 30, 156, 16, 5, W1); rr(c, -74, o - 40, 148, 16, 7, 'hsl(40,40%,90%)');
          rr(c, -70, o - 54, 50, 20, 9, 'hsl(40,50%,96%)');
        }
      } else {
        levels.forEach((o, li) => {
          const hu = hue + li * 70;
          c.beginPath(); c.moveTo(-34, o - 40); c.quadraticCurveTo(-30, o - 66, 0, o - 62); c.quadraticCurveTo(50, o - 70, 74, o - 46); c.lineTo(74, o - 22); c.lineTo(-34, o - 22); c.closePath(); c.fillStyle = hsl(hu, 42, 62); c.fill(); c.strokeStyle = OUT; c.lineWidth = 2.2; c.stroke();
          c.save(); c.clip(); for (let i = 0; i < 6; i++) rr(c, -30 + i * 22, o - 60 + (i % 2) * 18, 12, 12, 3, hsl(hu + 30, 45, 72), false); c.restore();
          rr(c, -34, o - 48, 108, 9, 4, hsl(hu, 30, 86));
        });
      }
      break;
    }
    case 'tisch': {
      if (part === 'back') {
        for (const sx of [-125, 125]) { rr(c, sx - 22, -32, 44, 9, 4, W3); rr(c, sx - 17, -24, 6, 24, 2, W2); rr(c, sx + 11, -24, 6, 24, 2, W2); }
      } else {
        rr(c, -92, -54, 11, 54, 3, W2); rr(c, 81, -54, 11, 54, 3, W2);
        rr(c, -108, -66, 216, 14, 5, W3);
        c.strokeStyle = 'rgba(90,50,30,.25)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-90, -59); c.lineTo(-20, -59); c.moveTo(10, -60); c.lineTo(80, -60); c.stroke();
        // Laterne, Tassen, Vase
        rr(c, -9, -92, 18, 26, 4, 'hsl(40,55%,45%)'); rr(c, -6, -88, 12, 18, 2, env.night > 0.1 ? 'hsl(45,100%,75%)' : 'hsl(45,70%,82%)', false);
        rr(c, -62, -78, 13, 12, 3, 'hsl(22,45%,55%)'); rr(c, 52, -78, 13, 12, 3, 'hsl(22,45%,55%)');
        rr(c, 24, -82, 12, 16, 5, 'hsl(140,30%,55%)');
        for (let i = 0; i < 3; i++) { c.strokeStyle = 'hsl(120,35%,40%)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(30, -82); c.lineTo(24 + i * 6, -98); c.stroke(); ell(c, 24 + i * 6, -99, 3.5, 3.5, 'hsl(' + (40 + i * 140) + ',80%,82%)', false); }
        if (env.meals > 0) { ell(c, -30, -70, 14, 5, 'hsl(35,40%,88%)'); ell(c, -30, -73, 9, 4, 'hsl(28,60%,50%)', false); }
      }
      break;
    }
    case 'herd': {
      rr(c, -8, -268, 20, 190, 2, 'hsl(240,6%,28%)');
      rr(c, -70, -92, 140, 92, 8, 'hsl(240,8%,34%)');
      rr(c, -76, -100, 152, 12, 4, 'hsl(240,8%,26%)');
      rr(c, -40, -66, 80, 48, 10, 'hsl(240,10%,18%)');
      if (env.lit > 0.3) { c.save(); c.beginPath(); c.roundRect(-40, -66, 80, 48, 10); c.clip(); c.fillStyle = 'hsl(25,90%,35%)'; c.fillRect(-40, -40, 80, 30); flame(c, -12, -18, 0.9, t); flame(c, 12, -18, 0.75, t + 2); c.restore(); }
      for (const x of [-48, -24, 24, 48]) ell(c, x, -80, 4, 4, 'hsl(35,50%,60%)', false);
      rr(c, -52, -128, 46, 28, 6, 'hsl(240,8%,22%)'); rr(c, -58, -132, 58, 7, 3, 'hsl(240,8%,30%)');
      if (env.active) { c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 3; i++) { const p = (t * 0.5 + i / 3) % 1; ell(c, -30 + Math.sin(p * 7 + i) * 8, -138 - p * 50, 7 + p * 8, 6 + p * 6, `rgba(255,255,255,${0.3 * (1 - p)})`, false); } }
      break;
    }
    case 'kamin': {
      rr(c, -40, -270, 80, 180, 4, 'hsl(25,14%,52%)');
      rr(c, -80, -120, 160, 120, 8, 'hsl(25,14%,58%)');
      for (let i = 0; i < 9; i++) rr(c, -74 + r() * 130, -112 + r() * 100, 18 + r() * 14, 12, 4, `hsla(25,12%,${46 + r() * 16}%,.7)`, false);
      rr(c, -88, -130, 176, 14, 4, W2);
      c.beginPath(); c.moveTo(-48, 0); c.lineTo(-48, -52); c.quadraticCurveTo(0, -96, 48, -52); c.lineTo(48, 0); c.closePath(); c.fillStyle = 'hsl(20,20%,14%)'; c.fill(); c.strokeStyle = OUT; c.stroke();
      rr(c, -30, -12, 60, 9, 4, 'hsl(22,40%,25%)');
      if (env.lit > 0.3) { flame(c, -14, -10, 1.15, t); flame(c, 12, -10, 1.0, t + 1.3); flame(c, 0, -10, 1.3, t + 3); }
      rr(c, -66, -148, 14, 18, 3, 'hsl(200,35%,60%)'); rr(c, 40, -152, 22, 22, 3, 'hsl(35,50%,60%)');
      break;
    }
    case 'sessel': case 'schaukelstuhl': {
      if (fu.kind === 'schaukelstuhl') { c.strokeStyle = W2; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-48, -6); c.quadraticCurveTo(0, 8, 48, -6); c.stroke(); }
      else { rr(c, -42, -10, 10, 10, 2, W2); rr(c, 32, -10, 10, 10, 2, W2); }
      rr(c, -46, -92, 62, 84, 16, hsl(hue, 35, 52));
      rr(c, -50, -40, 100, 32, 12, hsl(hue, 35, 58));
      rr(c, -56, -58, 22, 46, 10, hsl(hue, 35, 48)); rr(c, 34, -58, 22, 46, 10, hsl(hue, 35, 48));
      break;
    }
    case 'werkbank': {
      rr(c, -92, -60, 12, 60, 3, W2); rr(c, 80, -60, 12, 60, 3, W2); rr(c, -84, -26, 168, 8, 3, W2);
      rr(c, -104, -72, 208, 14, 4, W3);
      rr(c, 40, -92, 34, 20, 3, 'hsl(220,8%,50%)'); rr(c, 52, -100, 10, 10, 2, 'hsl(220,8%,40%)');
      rr(c, -80, -84, 30, 12, 2, 'hsl(35,50%,60%)'); ell(c, -30, -78, 8, 6, 'hsl(200,30%,55%)');
      c.strokeStyle = 'hsl(220,8%,45%)'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -74); c.lineTo(22, -88); c.stroke();
      rr(c, -70, -22, 40, 22, 4, W1); rr(c, 10, -20, 50, 20, 4, hsl(hue, 30, 50));
      break;
    }
    case 'buecherregal': case 'vorratsregal': {
      const hgt = 210; rr(c, -70, -hgt, 140, hgt, 6, W2); rr(c, -62, -hgt + 8, 124, hgt - 16, 3, hsl(wd, 35, 24), false);
      for (let row = 0; row < 4; row++) {
        const y = -hgt + 54 + row * 49; rr(c, -64, y, 128, 6, 2, W1, false);
        let x = -60;
        if (fu.kind === 'buecherregal') { while (x < 52) { const bw = 7 + r() * 8, bh = 26 + r() * 14; rr(c, x, y - bh, bw, bh, 1.5, hsl(r() * 360, 35 + r() * 25, 42 + r() * 22), false); x += bw + 1 + (r() < 0.15 ? 9 : 0); } }
        else { while (x < 44) { const k = r(); if (k < 0.5) { rr(c, x, y - 28, 20, 28, 5, hsl(r() * 360, 45, 62)); rr(c, x + 2, y - 33, 16, 7, 2, 'hsl(30,35%,45%)', false); x += 26; } else if (k < 0.8) { ell(c, x + 12, y - 10, 12, 10, hsl(20 + r() * 30, 65, 55)); x += 28; } else { rr(c, x, y - 18, 30, 18, 3, 'hsl(35,45%,60%)'); x += 34; } } }
      }
      break;
    }
    case 'schrank': {
      rr(c, -60, -200, 120, 200, 8, W1); rr(c, -66, -208, 132, 14, 5, W2);
      rr(c, -52, -186, 48, 150, 5, W3); rr(c, 4, -186, 48, 150, 5, W3);
      ell(c, -8, -110, 3.5, 3.5, 'hsl(45,70%,60%)'); ell(c, 8, -110, 3.5, 3.5, 'hsl(45,70%,60%)');
      rr(c, -52, -30, 104, 22, 4, W3);
      break;
    }
    case 'wanne': {
      if (part === 'back') { rr(c, -90, -70, 180, 60, 22, 'hsl(30,25%,82%)'); ell(c, 0, -62, 80, 10, 'hsl(195,55%,78%)', false); c.strokeStyle = 'hsl(220,10%,55%)'; c.lineWidth = 5; c.beginPath(); c.moveTo(78, -66); c.lineTo(78, -104); c.quadraticCurveTo(78, -116, 62, -112); c.stroke(); }
      else {
        rr(c, -94, -62, 188, 54, 24, 'hsl(30,30%,90%)'); rr(c, -100, -68, 200, 13, 6, 'hsl(30,30%,95%)');
        rr(c, -74, -12, 14, 12, 4, 'hsl(45,50%,55%)'); rr(c, 60, -12, 14, 12, 4, 'hsl(45,50%,55%)');
        if (env.active) for (let i = 0; i < 6; i++) { const p = (t * 0.25 + i / 6) % 1; ell(c, -60 + i * 22 + Math.sin(t + i) * 4, -72 - p * 40, 5 + (i % 3) * 2, 5 + (i % 3) * 2, `rgba(255,255,255,${0.55 * (1 - p)})`, false); }
      }
      break;
    }
    case 'fass': { rr(c, -34, -80, 68, 80, 14, W1); for (const y of [-64, -22]) rr(c, -36, y, 72, 7, 3, 'hsl(220,8%,42%)', false); c.strokeStyle = 'rgba(60,30,20,.3)'; c.lineWidth = 1.5; for (const x of [-16, 0, 16]) { c.beginPath(); c.moveTo(x, -78); c.lineTo(x, -2); c.stroke(); } break; }
    case 'kiste': { rr(c, -46, -40, 92, 40, 5, W1); c.beginPath(); c.moveTo(-48, -40); c.quadraticCurveTo(0, -66, 48, -40); c.closePath(); c.fillStyle = W3; c.fill(); c.strokeStyle = OUT; c.stroke(); rr(c, -8, -44, 16, 14, 3, 'hsl(45,65%,58%)'); break; }
    case 'hocker': { rr(c, -20, -24, 6, 24, 2, W2); rr(c, 14, -24, 6, 24, 2, W2); rr(c, -26, -34, 52, 11, 5, W3); break; }
    case 'teleskop': {
      c.strokeStyle = W2; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(8, -74); c.lineTo(-16, 0); c.moveTo(8, -74); c.lineTo(34, 0); c.moveTo(8, -74); c.lineTo(10, 0); c.stroke();
      c.save(); c.translate(8, -78); c.rotate(-0.62); rr(c, -42, -10, 84, 20, 6, 'hsl(42,55%,55%)'); rr(c, 34, -13, 16, 26, 4, 'hsl(42,55%,45%)'); rr(c, -54, -6, 14, 12, 3, 'hsl(42,40%,35%)'); c.restore();
      break;
    }
    case 'laute': { rr(c, -4, -88, 8, 60, 3, W2); c.save(); c.translate(0, -28); ell(c, 0, 0, 22, 27, 'hsl(30,58%,52%)'); ell(c, 0, -4, 7, 7, 'hsl(20,30%,20%)', false); c.restore(); rr(c, -9, -98, 18, 12, 3, W2); c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1; for (const x of [-2, 0, 2]) { c.beginPath(); c.moveTo(x, -88); c.lineTo(x, -12); c.stroke(); } rr(c, -26, -4, 52, 5, 2, W2); break; }
    case 'staffelei': {
      c.strokeStyle = W2; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -132); c.lineTo(-34, 0); c.moveTo(0, -132); c.lineTo(34, 0); c.moveTo(0, -120); c.lineTo(16, -4); c.stroke();
      rr(c, -36, -122, 72, 78, 3, 'hsl(40,40%,93%)');
      const pr = mulberry32((fu.art || 1) * 31); for (let i = 0; i < (fu.art ? 7 : 2); i++) ell(c, -22 + pr() * 44, -110 + pr() * 54, 5 + pr() * 12, 4 + pr() * 9, hsl(pr() * 360, 55, 62, 0.7), false);
      rr(c, -40, -44, 80, 6, 2, W1);
      break;
    }
    case 'beet': {
      rr(c, -78, -18, 156, 20, 6, 'hsl(25,35%,28%)');
      const g = env.growth ?? 0.6;
      for (let i = 0; i < 6; i++) { const x = -62 + i * 25, hgt = 10 + g * (22 + r() * 14); leaf(c, x - 3, -14, -0.45, hgt, 'hsl(115,45%,42%)'); leaf(c, x + 3, -14, 0.45, hgt, 'hsl(105,48%,46%)'); leaf(c, x, -14, 0, hgt * 1.15, 'hsl(120,45%,38%)'); if (g > 0.75) ell(c, x, -15, 6.5, 5.5, hsl(i % 2 ? 25 : 350, 70, 55)); }
      break;
    }
    case 'bank': { rr(c, -62, -30, 8, 30, 2, W2); rr(c, 54, -30, 8, 30, 2, W2); rr(c, -70, -36, 140, 10, 4, W3); rr(c, -66, -78, 8, 44, 3, W2); rr(c, 58, -78, 8, 44, 3, W2); rr(c, -70, -76, 140, 9, 4, W3); rr(c, -70, -60, 140, 9, 4, W3); break; }
    case 'pflanze': {
      const type = fu.v % 4, sway = Math.sin(t * 0.9 + fu.v) * 0.05;
      c.save(); c.rotate(sway * 0.3);
      if (type === 0) for (let i = 0; i < 7; i++) leaf(c, 0, -24, -1.1 + i * 0.37 + sway, 44 + r() * 26, hsl(110 + r() * 30, 42, 38 + r() * 12));
      else if (type === 1) { c.strokeStyle = 'hsl(110,35%,35%)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -24); c.quadraticCurveTo(6, -60, -2, -92); c.stroke(); for (let i = 0; i < 6; i++) leaf(c, (i % 2 ? 3 : -1), -36 - i * 10, (i % 2 ? 1.2 : -1.2) + sway, 26, hsl(125, 40, 42)); ell(c, -2, -96, 8, 8, hsl(hue, 70, 68)); }
      else if (type === 2) { for (let i = 0; i < 5; i++) { const a = -0.8 + i * 0.4; c.strokeStyle = 'hsl(110,35%,38%)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, -24); c.lineTo(Math.sin(a) * 40, -24 - Math.cos(a) * 44); c.stroke(); ell(c, Math.sin(a) * 42, -24 - Math.cos(a) * 46, 6, 6, hsl(hue + i * 20, 75, 72), false); } }
      else { ell(c, 0, -46, 20, 26, 'hsl(130,40%,40%)'); ell(c, -16, -40, 10, 14, 'hsl(130,40%,44%)'); ell(c, 16, -44, 10, 16, 'hsl(125,40%,36%)'); ell(c, 2, -74, 5, 5, hsl(hue, 80, 70), false); }
      c.restore();
      poly(c, [[-20, -28], [20, -28], [15, 0], [-15, 0]], hsl(18 + (fu.v % 3) * 8, 48, 52)); rr(c, -23, -33, 46, 9, 3, hsl(18 + (fu.v % 3) * 8, 48, 58));
      break;
    }
    case 'pilzlampe': {
      rr(c, -8, -50, 16, 50, 6, 'hsl(40,40%,88%)');
      c.beginPath(); c.moveTo(-30, -44); c.bezierCurveTo(-28, -86, 28, -86, 30, -44); c.quadraticCurveTo(0, -36, -30, -44); c.closePath(); c.fillStyle = hsl(hue, 60, env.lit > 0.3 ? 70 : 55); c.fill(); c.strokeStyle = OUT; c.stroke();
      for (const [x, y] of [[-12, -60], [8, -68], [16, -52]]) ell(c, x, y, 4, 3.4, 'rgba(255,255,240,.85)', false);
      break;
    }
    case 'bild': {
      const y = -168 - (fu.v % 3) * 12;
      rr(c, -30, y - 36, 60, 72, 3, hsl(wd, 40, 38));
      rr(c, -24, y - 30, 48, 60, 2, fu.memorial ? 'hsl(40,30%,85%)' : hsl(hue, 35, 78), false);
      if (fu.memorial && env.memLook) { c.save(); c.beginPath(); c.rect(-24, y - 30, 48, 60); c.clip(); env.drawFace(c, env.memLook, -2, y + 52, 0.5); c.restore(); }
      else { const pr = mulberry32(fu.v + 5); for (let i = 0; i < 5; i++) ell(c, -14 + pr() * 28, y - 18 + pr() * 40, 4 + pr() * 10, 4 + pr() * 8, hsl(hue + pr() * 120, 50, 55, 0.8), false); }
      break;
    }
    case 'laterne': {
      const top = env.ceil, len = 54 + (fu.v % 3) * 14;
      c.strokeStyle = 'hsl(30,20%,25%)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, top - env.y); c.lineTo(0, top - env.y + len); c.stroke();
      c.save(); c.translate(0, top - env.y + len); c.rotate(Math.sin(t * 0.8 + fu.v) * 0.035);
      poly(c, [[-14, 0], [14, 0], [9, -9], [-9, -9]], 'hsl(35,35%,30%)');
      rr(c, -15, 0, 30, 38, 5, env.lit > 0.3 ? 'hsl(45,100%,74%)' : 'hsl(45,45%,62%)');
      c.strokeStyle = 'hsl(35,35%,30%)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-15, 2); c.lineTo(-15, 36); c.moveTo(15, 2); c.lineTo(15, 36); c.moveTo(0, 0); c.lineTo(0, 38); c.stroke();
      rr(c, -17, 36, 34, 6, 2, 'hsl(35,35%,30%)', false);
      c.restore();
      break;
    }
    case 'teppich': {
      c.save(); c.transform(1, 0, -0.25, 0.22, 0, 6);
      rr(c, -130, -34, 260, 68, 8, hsl(hue, 40, 55)); rr(c, -116, -24, 232, 48, 5, hsl(hue + 25, 45, 68), false);
      for (let i = 0; i < 5; i++) ell(c, -88 + i * 44, 0, 12, 12, hsl(hue - 20, 45, 50), false);
      c.restore();
      break;
    }
  }
  c.restore();
}
