// Hauptschleife, Eingabe, Oberflaeche.
import { W, H, FLOOR_Y, FDEF } from './house.js';
import { Scene } from './scene.js';
import { drawWichtl, drawPortrait } from './wdraw.js';
import { drawFurn } from './furn.js';
import { clamp, fmtTime, fmtDate, hourOf, store } from './util.js';
import { TRAITS, SKILLS, WEATHER_NAMES, FURN_NAMES } from './data.js';
import * as S from './sim.js';
import { AI, saveCfg, aiReady, think, tick as aiTick } from './ai.js';

const $ = (q) => document.querySelector(q);
const cv = $('#cv'), ctx = cv.getContext('2d');
const SAVE = 'wichtls.world';
const scene = new Scene();
let world, speed = 1, selId = null, realT = 0, last = performance.now(), hiddenAt = 0;
const params = new URLSearchParams(location.search);

// ---------- Start ----------
function hook() {
  world.onLog = (text, kind) => { if (!['info', 'wetter'].includes(kind)) toast(text); if ($('#chron').classList.contains('open')) renderChron(); };
  world.onHouse = () => scene.build(world.house);
  world.onPop = () => buildPortraits();
  scene.build(world.house); buildPortraits();
  window.wichtls = { world, S, AI, scene, setSpeed };
}
function boot() {
  let away = null;
  const saved = params.has('fresh') ? null : store.get(SAVE);
  if (saved) { try { world = S.deserialize(saved); const el = (Date.now() - (world.savedReal || Date.now())) / 1000; if (el > 90) away = { el, items: S.catchUp(world, el) }; } catch (e) { console.warn('Spielstand unlesbar, neue Welt', e); world = null; } }
  if (!world) world = S.newWorld(params.has('seed') ? +params.get('seed') : undefined);
  hook();
  if (away) showAway(away); else if (!saved) showWelcome();
  requestAnimationFrame(frame);
  setInterval(save, 20000); setInterval(slowUI, 700);
}
function save() { if (!world) return; world.savedReal = Date.now(); try { store.set(SAVE, S.serialize(world)); } catch (e) { console.warn(e); } }
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); save(); }
  else if (hiddenAt) { const el = (Date.now() - hiddenAt) / 1000; hiddenAt = 0; last = performance.now(); if (el > 20) { const items = S.catchUp(world, el * 1); scene.build(world.house); buildPortraits(); if (el > 600) showAway({ el, items }); } }
});
function setSpeed(s) { speed = s; document.querySelectorAll('.spd').forEach((b) => b.classList.toggle('on', +b.dataset.s === s)); }

// ---------- Schleife ----------
function frame(now) {
  const dtR = Math.min(0.1, (now - last) / 1000); last = now; realT += dtR;
  const simDt = dtR * speed, n = Math.max(1, Math.ceil(simDt / 5));
  for (let i = 0; i < n; i++) S.step(world, simDt / n);
  render(dtR);
  requestAnimationFrame(frame);
}

const wy = (w) => w.pos.y + (w.dy || 0);
function drawW(c, w) {
  const sc = S.scaleOf(world, w); let pose = w.pose, sit = false;
  if (w.sitRead) { pose = 'read'; sit = true; }
  if (w.carry && !w.moving) pose = 'carry';
  drawWichtl(c, { x: w.pos.x, y: wy(w), face: w.face, pose, sitWalk: sit, t: realT, moving: w.moving, climb: w.climb, talking: w.talking && w.bubble, look: w.look, scale: sc, seed: w.seedN, mood: w.mood, old: w.stage === 'alt', asleep: w.asleep, held: w.held, prop: w.carry ? null : w.prop });
  if (w.carry) { const fu = world.house.furn.find((f) => f.id === w.carry); if (fu) { const env = { wood: world.house.pal.wood, t: realT, y: w.pos.y - 118 * sc, ceil: 0, night: 0, lit: 0, active: false, meals: 0, growth: fu.growth }; const g = { ...fu, x: w.pos.x }; c.save(); c.translate(w.pos.x, env.y); c.scale(0.72, 0.72); c.translate(-w.pos.x, -env.y); drawFurn(c, g, 'back', env); if (FDEF[fu.kind].layer === 'mid') drawFurn(c, g, 'front', env); c.restore(); } }
}
function wrap(c, text, maxW) { const words = text.split(' '), lines = []; let cur = ''; for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = wd; } else cur = t; } if (cur) lines.push(cur); return lines; }
function overlay(c) {
  const now = performance.now();
  for (const w of world.wichtls) {
    const sc = S.scaleOf(world, w), x = w.pos.x, top = wy(w) - (w.pose === 'sleep' ? 70 : 158 * sc);
    if (w.id === selId) { c.fillStyle = '#e8c15a'; c.strokeStyle = 'rgba(70,40,35,.8)'; c.lineWidth = 2; const b = Math.sin(realT * 4) * 3; c.beginPath(); c.moveTo(x - 11, top - 20 + b); c.lineTo(x + 11, top - 20 + b); c.lineTo(x, top - 6 + b); c.closePath(); c.fill(); c.stroke(); }
    if (w.asleep) { c.font = '700 26px Nunito, sans-serif'; c.textAlign = 'center'; for (let i = 0; i < 3; i++) { const p = (realT * 0.35 + i / 3) % 1; c.fillStyle = `rgba(255,255,255,${0.85 * (1 - p)})`; c.fillText(i === 2 ? 'Z' : 'z', x + (w.pose === 'sleep' ? -40 : 18) + p * 26, top - p * 50 + 12); } }
    if (w.emo) { const age = now - w.emo.at; if (age > 2200) w.emo = null; else { c.globalAlpha = clamp(1 - (age - 1500) / 700, 0, 1); c.font = '34px sans-serif'; c.textAlign = 'center'; c.fillText(w.emo.icon, x + 34, top + 14 - age * 0.02); c.globalAlpha = 1; } }
  }
  const placed = [];
  for (const w of world.wichtls) {
    const b = w.bubble; if (!b) continue; const age = now - b.at; if (age > b.dur) { w.bubble = null; continue; }
    const sc = S.scaleOf(world, w), think = b.kind === 'think', top = wy(w) - (w.pose === 'sleep' ? 80 : 165 * sc);
    c.globalAlpha = clamp(Math.min(age / 180, (b.dur - age) / 300), 0, 1);
    c.font = `${think ? 'italic ' : ''}600 25px Nunito, "Trebuchet MS", sans-serif`; c.textAlign = 'left';
    const lines = wrap(c, b.text, 340), tw = Math.max(...lines.map((l) => c.measureText(l).width)), bw = tw + 46, bh = lines.length * 32 + 26;
    const bx = clamp(w.pos.x - bw / 2 + 30 * w.face, 14, W - bw - 14); let by = Math.max(34, top - bh - 30);
    for (let k = 0; k < 4; k++) { const o = placed.find((r) => bx < r[0] + r[2] + 8 && bx + bw + 8 > r[0] && by < r[1] + r[3] + 26 && by + bh + 26 > r[1]); if (!o) break; by = Math.max(34, o[1] - bh - 34); }
    placed.push([bx, by, bw, bh]);
    c.fillStyle = think ? 'rgba(255,250,240,.9)' : '#fff8ea'; c.strokeStyle = 'rgba(90,55,45,.85)'; c.lineWidth = 2.5;
    c.beginPath(); c.roundRect(bx, by, bw, bh, 22); c.fill(); c.stroke();
    const tx = clamp(w.pos.x, bx + 30, bx + bw - 30);
    if (think) { for (const [dx, dy, r] of [[0, 12, 8], [4, 27, 5]]) { c.beginPath(); c.arc(tx + dx * w.face, by + bh + dy, r, 0, 7); c.fill(); c.stroke(); } }
    else { c.beginPath(); c.moveTo(tx - 13, by + bh - 2); c.lineTo(tx + 2, by + bh + 22); c.lineTo(tx + 15, by + bh - 2); c.fillStyle = '#fff8ea'; c.fill(); c.beginPath(); c.moveTo(tx - 13, by + bh - 1); c.lineTo(tx + 2, by + bh + 22); c.lineTo(tx + 15, by + bh - 1); c.stroke();
      c.font = '700 19px Nunito, "Trebuchet MS", sans-serif'; const nw = c.measureText(w.name).width + 26; c.fillStyle = '#c9963a'; c.beginPath(); c.roundRect(bx + 16, by - 17, nw, 28, 14); c.fill(); c.strokeStyle = 'rgba(90,55,45,.85)'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#fff'; c.fillText(w.name, bx + 29, by + 3.5); c.font = '600 25px Nunito, "Trebuchet MS", sans-serif'; }
    c.fillStyle = think ? '#7a5a52' : '#4a2f2a'; lines.forEach((l, i) => c.fillText(l, bx + 23, by + 38 + i * 32));
    c.globalAlpha = 1;
  }
}
function render(dt) {
  const active = new Set(world.wichtls.filter((w) => w.act?.phase === 'do' && w.act.furn).map((w) => w.act.furn));
  const front = (w) => !w.behind || !!w.held;
  scene.frame(ctx, world, realT, dt, hourOf(world.t), {
    activeIds: active,
    ownerName: (fu) => (fu.owner ? S.byId(world, fu.owner)?.name : ''),
    memLook: (fu) => world.departed.find((d) => d.id === fu.memorial)?.look,
    drawFace: (c, look, x, y, s) => drawWichtl(c, { x, y, face: 1, pose: 'look', t: 0, look, scale: s, noShadow: true, mood: 60, old: true }),
    wichtls: (c, behind) => { const list = world.wichtls.filter((w) => front(w) !== behind); list.sort((a, b) => (a.held ? 1 : 0) - (b.held ? 1 : 0)); for (const w of list) drawW(c, w); },
    overlay,
  });
}

// ---------- Eingabe ----------
const toWorld = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
function hit(x, y) { let best = null, bd = 1e9; for (const w of world.wichtls) { const sc = S.scaleOf(world, w), cy = wy(w) - (w.pose === 'sleep' ? 20 : 62 * sc); const dx = Math.abs(x - w.pos.x) / (48 * sc + 12), dy = Math.abs(y - cy) / (78 * sc + 12); if (dx < 1 && dy < 1 && dx + dy < bd) { bd = dx + dy; best = w; } } return best; }
let ptr = null;
cv.addEventListener('pointerdown', (e) => { const [x, y] = toWorld(e); const w = hit(x, y); ptr = { x, y, w, drag: false }; cv.setPointerCapture(e.pointerId); wake(); });
cv.addEventListener('pointermove', (e) => {
  const [x, y] = toWorld(e);
  if (!ptr) { cv.style.cursor = hit(x, y) ? 'pointer' : 'default'; return; }
  if (ptr.w && !ptr.drag && Math.hypot(x - ptr.x, y - ptr.y) > 16) { ptr.drag = true; S.pickUp(world, ptr.w); cv.style.cursor = 'grabbing'; }
  if (ptr.drag) { ptr.w.pos.x = clamp(x, 30, W - 30); ptr.w.pos.y = clamp(y + 60, 120, H - 20); ptr.w.dy = 0; }
});
const up = (e) => {
  if (!ptr) return; const [x, y] = toWorld(e); const p = ptr; ptr = null; cv.style.cursor = 'default';
  if (p.drag) { S.drop(world, p.w, x, y); return; }
  if (p.w) { if (selId === p.w.id) S.pet(world, p.w); select(p.w.id); } else select(null);
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
let wl = null; async function wake() { try { if (!wl && navigator.wakeLock) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => (wl = null)); } } catch (e) { /* nicht schlimm */ } }

// ---------- HUD ----------
let ptCanv = new Map();
function buildPortraits() {
  const el = $('#portraits'); el.innerHTML = ''; ptCanv = new Map();
  for (const w of world.wichtls) { const d = document.createElement('div'); d.className = 'pt' + (w.id === selId ? ' sel' : ''); d.title = w.name; d.dataset.id = w.id; const c = document.createElement('canvas'); c.width = c.height = 144; const bar = document.createElement('div'); bar.className = 'bar'; bar.innerHTML = '<i></i>'; d.append(c, bar); d.onclick = () => select(selId === w.id ? null : w.id); el.append(d); ptCanv.set(w.id, [c, bar.firstChild]); }
  slowUI();
}
const WX = { sonne: '☀️', wolken: '⛅', regen: '🌧️', gewitter: '⛈️', schnee: '❄️', nebel: '🌫️' };
function slowUI() {
  if (!world) return;
  for (const w of world.wichtls) { const p = ptCanv.get(w.id); if (!p) continue; drawPortrait(p[0], w, realT); p[1].style.width = Math.round(w.mood) + '%'; p[1].style.background = w.mood < 30 ? '#d9694f' : w.mood < 55 ? '#e8c15a' : '#8fc46a'; }
  const hr = hourOf(world.t), nightIcon = hr > 21 || hr < 5.5;
  $('#wx').textContent = world.weather === 'sonne' && nightIcon ? '🌙' : WX[world.weather]; $('#wx').title = WEATHER_NAMES[world.weather];
  $('#time').textContent = fmtTime(world.t); $('#stock').textContent = `🧺 ${world.vorrat} · 🍲 ${world.meals}`;
  if (selId && $('#panel').classList.contains('open')) renderPanel();
  aiTick(world);
}
let toastT = 0; function toast(text) { const t = $('#toast'); t.textContent = text; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 5200); }
function select(id) {
  selId = id; document.querySelectorAll('.pt').forEach((p) => p.classList.toggle('sel', p.dataset.id === id));
  $('#panel').classList.toggle('open', !!id); if (id) { $('#chron').classList.remove('open'); renderPanel(true); }
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const bar = (v, colr) => `<div class="b"><i style="width:${Math.round(v)}%;background:${colr}"></i></div>`;
const needCol = (v) => (v < 25 ? '#d9694f' : v < 50 ? '#e8c15a' : '#8fc46a');
function renderPanel(reset) {
  const w = S.byId(world, selId), el = $('#panel'); if (!w) { select(null); return; }
  const st = { kind: 'Kind', erwachsen: 'erwachsen', alt: 'im Alter' }[S.stageOf(world, w)], age = Math.floor(S.ageOf(world, w));
  const rels = world.wichtls.filter((o) => o !== w).map((o) => { const v = S.rel(w, o).v; const pos = v >= 0; return `<div class="relrow"><span style="width:5.5em;font-weight:700">${esc(o.name)}</span><div class="b"><i style="${pos ? 'left:50%' : 'right:50%'};width:${Math.abs(v) / 2}%;background:${pos ? '#8fc46a' : '#d9694f'}"></i></div><span class="muted" style="width:7.5em;text-align:right">${S.relLabel(w, o)}</span></div>`; }).join('');
  const sk = Object.entries(w.skills).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<span class="tag">${SKILLS[k]} ${Math.floor(v)}</span>`).join('') || '<span class="muted">noch keine</span>';
  const sc = el.scrollTop;
  el.innerHTML = `<header><canvas id="pp" width="144" height="144" style="width:4.2em;height:4.2em;border-radius:50%"></canvas><div style="flex:1"><h2>${esc(w.name)}</h2><div class="muted">${age} Jahre · ${st}${w.sick > world.t ? ' · 🤧 krank' : ''}</div></div><button class="x" data-act="close">✕</button></header>
  <div><b>${esc(w.name)} ${esc(S.actText(world, w))}.</b></div>
  ${w.thought ? `<div class="quote">„${esc(w.thought)}“</div>` : ''}
  <div><button class="btn" data-act="pet">Streicheln 💗</button><span class="muted small">Tipp: Zieh den Wichtl mit Maus oder Finger durchs Haus.</span></div>
  <h3>Stimmung</h3><div class="need"><span>${w.mood > 75 ? 'glücklich' : w.mood > 50 ? 'zufrieden' : w.mood > 30 ? 'missmutig' : 'unglücklich'}</span>${bar(w.mood, needCol(w.mood))}</div>
  <div>${w.moodlets.map((m) => `<span class="tag ${m.v >= 0 ? 'g' : 'r'}">${esc(m.text)} ${m.v > 0 ? '+' : ''}${m.v}</span>`).join('')}</div>
  <h3>Bedürfnisse</h3>${[['hunger', 'Sättigung'], ['energy', 'Ausgeruht'], ['fun', 'Spaß'], ['social', 'Gesellschaft']].map(([k, n]) => `<div class="need"><span>${n}</span>${bar(w.needs[k], needCol(w.needs[k]))}</div>`).join('')}
  <h3>Eigenschaften</h3><div>${w.traits.map((t) => `<span class="tag" title="${esc(TRAITS[t]?.desc || '')}">${TRAITS[t]?.name || t}</span>`).join('')}</div>
  <h3>Fähigkeiten</h3><div>${sk}</div>
  <h3>Lebenstraum</h3><div>… ${esc(w.wish)}.</div>${w.plan ? `<div class="muted small">Plant gerade: ${esc(w.plan.name || FURN_NAMES[w.plan.build] || w.plan.build)} bauen</div>` : ''}
  <h3>Geschichte</h3><div>${esc(w.summary || w.backstory)}</div>${w.summary ? `<div class="muted small" style="margin-top:.4em">Herkunft: ${esc(w.backstory)}</div>` : ''}
  <h3>Beziehungen</h3>${rels || '<span class="muted">niemand da</span>'}
  <h3>Erinnerungen (${w.memories.length})</h3>${w.memories.slice(-40).reverse().map((m) => `<div class="mem"><b>${fmtDate(m.t)}</b>${esc(m.text)}</div>`).join('') || '<span class="muted">Noch ganz frisch im Haus.</span>'}`;
  el.scrollTop = reset ? 0 : sc; drawPortrait($('#pp'), w, realT);
}
$('#panel').addEventListener('click', (e) => { const a = e.target.closest('[data-act]')?.dataset.act; if (a === 'close') select(null); if (a === 'pet') { const w = S.byId(world, selId); if (w) S.pet(world, w); } });
function renderChron() {
  $('#chronList').innerHTML = world.chron.slice(-160).reverse().map((c) => `<div class="ce ${c.kind}"><time>${fmtDate(c.t)}</time>${esc(c.text)}</div>`).join('') + (world.departed.length ? `<h3>In liebevoller Erinnerung</h3>${world.departed.map((d) => `<div class="ce">🕯️ <b>${esc(d.name)}</b> (${d.age} Jahre) – ${d.memories.length} Erinnerungen</div>`).join('')}` : '');
}
$('#bChron').onclick = () => { const c = $('#chron'); c.classList.toggle('open'); if (c.classList.contains('open')) { select(null); renderChron(); } };
document.addEventListener('click', (e) => { const c = e.target.closest('[data-close]'); if (c) $('#' + c.dataset.close).classList.remove('open'); });
$('#bFull').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); wake(); };
document.querySelectorAll('.spd').forEach((b) => (b.onclick = () => setSpeed(+b.dataset.s)));

async function sendCmd() {
  const inp = $('#cmd'), text = inp.value.trim(); if (!text) return; inp.value = '';
  if (aiReady()) { toast('Die Wichtls lauschen …'); const r = await think(world, { command: text }); if (r && !r.error) { toast(r.answer || 'Die Wichtls haben dich gehört.'); return; } }
  const res = S.command(world, text); toast(res || 'Das haben die Wichtls nicht verstanden. Versuch z. B. „alle tanzen“ oder „' + (world.wichtls[0]?.name || 'Fynn') + ', geh schlafen“.');
}
$('#send').onclick = sendCmd; $('#cmd').addEventListener('keydown', (e) => { if (e.key === 'Enter') sendCmd(); e.stopPropagation(); });

// ---------- Dialoge ----------
const modal = $('#modal');
function openModal(html) { modal.innerHTML = `<div class="card">${html}</div>`; modal.classList.add('open'); }
modal.addEventListener('click', (e) => { if (e.target === modal || e.target.closest('[data-ok]')) modal.classList.remove('open'); });
function dur(s) { const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60); return d ? `${d} Tag${d > 1 ? 'e' : ''} ${h} Std` : h ? `${h} Std ${m} Min` : `${m} Min`; }
function showAway({ el, items }) {
  const imp = items.filter((c) => !['info', 'wetter'].includes(c.kind)); const list = (imp.length >= 3 ? imp : items).slice(-14);
  openModal(`<h2>Während du weg warst …</h2><div class="muted">${dur(el)} sind vergangen.</div><ul style="margin:.8em 0">${list.map((c) => `<li>${esc(c.text)}</li>`).join('') || '<li>Alles ruhig. Die Wichtls haben ihren Alltag gelebt.</li>'}</ul><button class="btn" data-ok>Weiter zuschauen</button>`);
}
function showWelcome() {
  openModal(`<h2>Willkommen bei den Wichtls 🍄</h2><p>In diesem Haus leben kleine Wichtls ihr eigenes Leben: Sie kochen, streiten, verlieben sich, werden alt – ganz von allein. Ein Tag bei dir ist ein Jahr bei ihnen.</p>
  <ul style="margin:.7em 0"><li><b>Antippen:</b> Wichtl kennenlernen · nochmal antippen: streicheln</li><li><b>Ziehen:</b> Wichtl hochheben und woanders absetzen</li><li><b>Unten:</b> Sag ihnen etwas („alle tanzen“, „Mira, koch was“)</li><li><b>🍃</b> Chronik · <b>⚙</b> KI mit eigenem API-Key einschalten</li></ul>
  <p class="muted small">Lass den Tab einfach offen. Wenn du weg warst, wird die verpasste Zeit nachgeholt.</p><button class="btn" data-ok style="margin-top:.8em">Los geht's</button>`);
}
$('#bSet').onclick = () => {
  const c = AI.cfg;
  openModal(`<h2>Einstellungen</h2>
  <h3 style="margin-top:.6em">KI-Seele (optional)</h3><p class="small muted">Ohne KI läuft alles lokal und kostenlos. Mit KI bekommen die Wichtls eigene Gedanken, Gespräche, Lebensentscheidungen, Outfits und Baupläne. Dein Schlüssel bleibt in diesem Browser und geht nur direkt an den Anbieter.</p>
  <label class="row"><input type="checkbox" id="aiOn" ${c.on ? 'checked' : ''}> KI einschalten</label>
  <label>Anbieter</label><select id="aiProv"><option value="anthropic" ${c.provider === 'anthropic' ? 'selected' : ''}>Anthropic (Claude)</option><option value="openai" ${c.provider === 'openai' ? 'selected' : ''}>OpenAI-kompatibel (OpenAI, lokale Modelle …)</option></select>
  <label>API-Key</label><input type="password" id="aiKey" value="${esc(c.key)}" placeholder="sk-…" autocomplete="off">
  <label>Modell</label><input type="text" id="aiModel" value="${esc(c.model)}" list="models"><datalist id="models"><option value="claude-opus-5-5"><option value="claude-sonnet-5-5"><option value="claude-haiku-5-5"></datalist>
  <div id="baseRow"><label>Basis-URL (nur OpenAI-kompatibel)</label><input type="text" id="aiBase" value="${esc(c.base)}"></div>
  <label>Wie oft denken die Wichtls nach?</label><select id="aiEvery">${[[0, 'nur auf Zuruf'], [3, 'alle 3 Minuten'], [10, 'alle 10 Minuten'], [30, 'alle 30 Minuten'], [60, 'einmal pro Stunde']].map(([v, n]) => `<option value="${v}" ${c.every == v ? 'selected' : ''}>${n}</option>`).join('')}</select>
  <div class="row" style="margin-top:.8em"><button class="btn" id="aiSave">Speichern</button><button class="btn alt" id="aiNow">Jetzt nachdenken lassen</button></div><div class="small muted" id="aiStat" style="margin-top:.4em">Status: ${esc(AI.status)}</div>
  <h3 style="margin-top:1.2em">Welt</h3><p class="small muted">Haus-Nummer (Seed): ${world.seed} · ${world.stats.born} geboren/zugezogen · ${world.stats.died} verstorben</p>
  <div class="row"><button class="btn alt" id="newWorld">Neue Welt würfeln</button><button class="btn" data-ok>Schließen</button></div>`);
  const read = () => { c.on = $('#aiOn').checked; c.provider = $('#aiProv').value; c.key = $('#aiKey').value.trim(); c.model = $('#aiModel').value.trim(); c.base = $('#aiBase').value.trim(); c.every = +$('#aiEvery').value; saveCfg(); AI.status = c.on ? (c.key ? 'bereit' : 'kein Schlüssel') : 'aus'; };
  const stat = () => { const s = $('#aiStat'); if (s) s.textContent = 'Status: ' + AI.status; }; AI.onStatus = stat;
  const prov = () => { $('#baseRow').style.display = $('#aiProv').value === 'openai' ? '' : 'none'; if ($('#aiProv').value === 'openai' && $('#aiModel').value.startsWith('claude')) $('#aiModel').value = ''; if ($('#aiProv').value === 'anthropic' && !$('#aiModel').value) $('#aiModel').value = 'claude-opus-5-5'; }; $('#aiProv').onchange = prov; prov();
  $('#aiSave').onclick = () => { read(); stat(); toast(aiReady() ? 'KI ist eingeschaltet.' : 'Gespeichert.'); };
  $('#aiNow').onclick = async () => { read(); if (!aiReady()) { AI.status = 'Bitte einschalten und Schlüssel eintragen'; stat(); return; } const r = await think(world, world.aiAwake ? {} : { awaken: true }); world.aiAwake = true; if (r?.error) toast('KI-Fehler: ' + r.error); };
  $('#newWorld').onclick = (e) => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = '1'; b.dataset.label = b.textContent; b.textContent = 'Wirklich? Alle Wichtls gehen verloren – nochmal tippen'; setTimeout(() => { delete b.dataset.sure; b.textContent = b.dataset.label; }, 4000); return; } world = S.newWorld(); selId = null; hook(); save(); modal.classList.remove('open'); showWelcome(); };
};
addEventListener('keydown', (e) => { if (e.key === 'Escape') { modal.classList.remove('open'); select(null); $('#chron').classList.remove('open'); } });

boot();
