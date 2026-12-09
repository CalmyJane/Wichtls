// Simulation: laeuft komplett ohne KI. Beduerfnisse, Aktivitaeten, Gespraeche, Beziehungen, Ereignisse, Lebenslauf.
import { RNG, R, clamp, uid, fill, hourOf } from './util.js';
import { genHouse, FDEF, FLOOR_Y, WALK, findPath, pathLen, spotOf, roomAt, findFree, placeFurn } from './house.js';
import { randomLook, HATS } from './wdraw.js';
import { NAMES, TRAITS, TRAIT_IDS, TRAIT_CONFLICTS, BACK, TOPICS, TALK, THOUGHTS, COMPLAINTS, ACT_LABEL, FURN_NAMES, INVENTIONS, PAINTINGS, BOOKS, MEALS, SKILLS, ROOM_NAMES, WEATHER_NAMES } from './data.js';

export const YEAR = 86400;           // 1 echter Tag = 1 Wichtl-Jahr
export const MAX_POP = 8;
const HOUR = 3600;

// ---------- Welt ----------
export function newWorld(seed = Math.floor(Math.random() * 1e9)) {
  const r = new RNG(seed);
  const world = { v: 2, seed, t: Date.now() / 1000, house: genHouse(seed), wichtls: [], departed: [], vorrat: 12, meals: 4, mealQ: 1, weather: 'sonne', weatherUntil: 0, nextEvent: 0, chron: [], fireflies: false, party: null, lastBirth: 0, stats: { born: 0, died: 0 } };
  world.nextEvent = world.t + R.f(900, 2400);
  const ages = [r.f(22, 34), r.f(26, 44), r.f(8, 12), r.f(63, 72), r.f(18, 30)];
  for (const age of ages) addWichtl(world, makeWichtl(world, r, { age }), true);
  // ein paar Startbeziehungen
  const ws = world.wichtls;
  for (const a of ws) for (const b of ws) if (a.id < b.id) { const v = r.f(-10, 45); rel(a, b).v = v; rel(b, a).v = v + r.f(-8, 8); }
  log(world, `Fünf Wichtls beziehen das Haus: ${ws.map((w) => w.name).join(', ')}.`, 'welt');
  return world;
}

export function makeWichtl(world, r, o = {}) {
  const used = new Set([...world.wichtls, ...world.departed].map((w) => w.name));
  const name = o.name || r.pick(NAMES.filter((n) => !used.has(n))) || 'Wichtl' + r.i(1, 99);
  const age = o.age ?? 0;
  const traits = [];
  while (traits.length < (age < 14 ? 2 : 3)) { const t = r.pick(TRAIT_IDS); if (!traits.includes(t) && !TRAIT_CONFLICTS.some(([a, b]) => (a === t && traits.includes(b)) || (b === t && traits.includes(a)))) traits.push(t); }
  const skills = {}; for (const k of Object.keys(SKILLS)) skills[k] = age < 14 ? 0 : Math.floor(r.f(0, 3.5));
  for (const t of traits) if (TRAITS[t].skill) skills[TRAITS[t].skill] += 3;
  const w = {
    id: uid('w'), name, born: world.t - age * YEAR, lifespan: r.f(72, 96), seedN: r.f(0, 100),
    look: o.look || randomLook(r), traits, skills,
    needs: { hunger: r.f(55, 95), energy: r.f(60, 95), fun: r.f(45, 90), social: r.f(45, 90) },
    moodlets: [], mood: 60, rel: {}, partner: null, parents: o.parents || [],
    backstory: '', summary: '', memories: [], thought: '', wish: r.pick(BACK.dream),
    pos: { f: 0, x: r.f(500, 1700), y: FLOOR_Y[0] }, face: 1, path: [], act: null, pose: 'stand', dy: 0, behind: false,
    bedId: null, asleep: false, sick: 0, forced: null, plan: null, cd: { think: world.t + r.f(40, 1200) }, lowSince: 0,
  };
  if (o.parents?.length) w.backstory = `${name} spross in einer warmen Nacht aus dem Zauberpilz im Garten – das Kind von ${o.parentNames.join(' und ')}.`;
  else w.backstory = `${name} ${r.pick(BACK.origin)}, ${r.pick(BACK.past)} und ${r.pick(BACK.quirk)}. ${name} träumt davon, ${w.wish}.`;
  return w;
}

export function addWichtl(world, w, silent) {
  world.wichtls.push(w);
  for (const o of world.wichtls) if (o !== w) { rel(o, w); rel(w, o); }
  if (!silent) world.stats.born++;
  return w;
}

export const ageOf = (world, w) => (world.t - w.born) / YEAR;
export const stageOf = (world, w) => { const a = ageOf(world, w); return a < 14 ? 'kind' : a < 62 ? 'erwachsen' : 'alt'; };
export const scaleOf = (world, w) => { const a = ageOf(world, w); return a < 14 ? 0.58 + (a / 14) * 0.34 : a > 62 ? 0.95 : 1; };
export const bedCap = (world) => world.house.furn.reduce((n, f) => n + (f.kind === 'bett' ? (f.bunk ? 2 : 1) : 0), 0);
export const byId = (world, id) => world.wichtls.find((w) => w.id === id);
export function rel(a, b) { return (a.rel[b.id] ||= { v: 0, love: 0 }); }
export function relLabel(a, b) {
  if (a.partner === b.id) return 'Paar ♥'; if (a.parents.includes(b.id)) return 'Elternteil'; if (b.parents.includes(a.id)) return 'Kind';
  const v = rel(a, b).v; return v > 75 ? 'beste Freunde' : v > 40 ? 'Freunde' : v > 12 ? 'Bekannte' : v > -15 ? 'neutral' : v > -45 ? 'angespannt' : 'Rivalen';
}
const has = (w, t) => w.traits.includes(t);
const tw = (w, a) => w.traits.reduce((s, t) => s + (TRAITS[t]?.w?.[a] || 0), 0);
const tdecay = (w, n) => w.traits.reduce((s, t) => s * (TRAITS[t]?.decay?.[n] || 1), 1);

export function log(world, text, kind = 'info') { world.chron.push({ t: world.t, text, kind }); if (world.chron.length > 600) world.chron.splice(0, 100); world.onLog?.(text, kind); }
export function remember(world, w, text, imp = 1) {
  w.memories.push({ t: world.t, text, imp });
  if (w.memories.length > 500) { let n = 0; w.memories = w.memories.filter((m, i) => m.imp > 1 || i > w.memories.length - 150 || n++ % 3 === 0); }
}
export function moodlet(world, w, k, text, v, hours) { w.moodlets = w.moodlets.filter((m) => m.k !== k); w.moodlets.push({ k, text, v, until: world.t + hours * HOUR }); }
export function say(world, w, text, kind = 'say') { if (world.quiet) return; w.bubble = { text, kind, at: performance.now(), dur: 2600 + text.length * 55 }; }
export function emote(world, w, icon) { if (world.quiet) return; w.emo = { icon, at: performance.now() }; }

// ---------- Schritt ----------
export function step(world, dt) {
  world.t += dt;
  const hr = hourOf(world.t);
  if (world.t > world.weatherUntil) changeWeather(world);
  if (world.t > world.nextEvent) { randomEvent(world, hr); world.nextEvent = world.t + R.f(5400, 14400); }
  if (world.party && world.t > world.party.until) { world.party = null; }
  for (const fu of world.house.furn) if (fu.kind === 'beet') fu.growth = Math.min(1, (fu.growth ?? 0.5) + (dt / (5 * HOUR)) * (world.weather === 'regen' ? 1.5 : 1));
  for (const w of world.wichtls.slice()) {
    updateNeeds(world, w, dt, hr);
    if (!w.act) decide(world, w, hr);
    runAct(world, w, dt, hr);
    life(world, w);
  }
  if (world.wichtls.length === 0 && !world.cd0) { world.cd0 = 1; arrive(world); world.cd0 = 0; }
}

function updateNeeds(world, w, dt, hr) {
  const n = w.needs, sl = w.asleep;
  n.hunger -= (dt / (7.5 * HOUR)) * 100 * (sl ? 0.45 : 1) * tdecay(w, 'hunger');
  if (!sl) n.energy -= (dt / (16 * HOUR)) * 100 * tdecay(w, 'energy') * (w.sick > world.t ? 1.6 : 1);
  n.fun -= (dt / (7 * HOUR)) * 100 * (sl ? 0.1 : 1);
  n.social -= (dt / (9 * HOUR)) * 100 * (sl ? 0.1 : 1) * tdecay(w, 'social');
  for (const k in n) n[k] = clamp(n[k], 0, 100);
  // Stimmung
  w.moodlets = w.moodlets.filter((m) => m.until > world.t);
  let target = 55 + w.traits.reduce((s, t) => s + (TRAITS[t]?.mood || 0), 0);
  for (const k in n) target += n[k] < 15 ? -11 : n[k] < 35 ? -5 : n[k] > 80 ? 2.5 : 0;
  for (const m of w.moodlets) target += m.v;
  if (w.sick > world.t) target -= 8;
  w.mood += clamp(clamp(target, 0, 100) - w.mood, -dt * 0.02, dt * 0.02);
  // Beschwerden
  if (!sl && !world.quiet || (!sl && world.quiet)) for (const k in n) if (n[k] < 12 && (w.cd['c' + k] || 0) < world.t) {
    w.cd['c' + k] = world.t + 3 * HOUR; const txt = R.pick(COMPLAINTS[k]); say(world, w, txt); emote(world, w, '💢');
    moodlet(world, w, 'c' + k, { hunger: 'Hungert', energy: 'Übermüdet', fun: 'Zu Tode gelangweilt', social: 'Einsam' }[k], -6, 3);
    if ((w.cd.clog || 0) < world.t) { w.cd.clog = world.t + 6 * HOUR; log(world, `${w.name} beschwert sich: „${txt}“`, 'beschwerde'); }
  }
  // Tiefpunkt
  if (w.mood < 20) { if (!w.lowSince) w.lowSince = world.t; else if (world.t - w.lowSince > 1.5 * HOUR && (w.cd.brk || 0) < world.t && !sl) breakdown(world, w); } else w.lowSince = 0;
  // Gedanken
  if (!sl && (w.cd.think || 0) < world.t) { w.cd.think = world.t + R.f(500, 1500); think(world, w, hr); }
}

function think(world, w, hr) {
  if (w.aiThought && w.aiThoughtUntil > world.t) { w.thought = w.aiThought; if (R.chance(0.35)) say(world, w, w.thought, 'think'); return; }
  const n = w.needs, st = stageOf(world, w); let pool;
  const grief = w.moodlets.find((m) => m.k.startsWith('trauer'));
  if (grief && R.chance(0.5)) pool = THOUGHTS.grief.map((s) => fill(s, { x: grief.who || 'jemand' }));
  else if (n.hunger < 30) pool = THOUGHTS.hungry; else if (n.energy < 25) pool = THOUGHTS.tired; else if (n.social < 25) pool = THOUGHTS.lonely; else if (n.fun < 25) pool = THOUGHTS.bored;
  else if (w.partner && R.chance(0.25)) pool = THOUGHTS.love.map((s) => fill(s, { x: byId(world, w.partner)?.name || '…' }));
  else if (w.mood > 72) pool = THOUGHTS.happy; else if (w.mood < 32) pool = THOUGHTS.sad;
  else if (R.chance(0.2) && (world.weather === 'regen' || world.weather === 'gewitter')) pool = THOUGHTS.rain;
  else if (R.chance(0.2) && (hr > 21 || hr < 5)) pool = THOUGHTS.night;
  else if (st === 'alt' && R.chance(0.3)) pool = THOUGHTS.old; else if (st === 'kind' && R.chance(0.4)) pool = THOUGHTS.child;
  else if (R.chance(0.15)) pool = [`Ich träume davon, ${w.wish}.`];
  else pool = THOUGHTS.neutral;
  w.thought = R.pick(pool);
  if (R.chance(0.3)) say(world, w, w.thought, 'think');
}

function breakdown(world, w) {
  w.cd.brk = world.t + 14 * HOUR; w.lowSince = 0;
  const kind = R.weighted([['schmollen', 5], ['wut', has(w, 'grantler') || has(w, 'dickkopf') ? 5 : 2], ['fress', world.meals > 1 ? 3 : 0]]);
  if (kind === 'schmollen') { start(world, w, 'schmollen'); log(world, `${w.name} hat genug von allem und zieht sich schmollend zurück.`, 'krise'); remember(world, w, 'Mir wurde alles zu viel und ich habe mich zurückgezogen.', 3); }
  else if (kind === 'wut') { start(world, w, 'umraeumen', { angry: true }); say(world, w, 'ARRGH!'); emote(world, w, '💢'); log(world, `${w.name} bekommt einen Wutanfall und schleppt wütend Möbel durchs Haus.`, 'krise'); remember(world, w, 'Ich hatte einen Wutanfall.', 3); }
  else { world.meals = Math.max(0, world.meals - 2); w.needs.hunger = 100; moodlet(world, w, 'fress', 'Frustessen', 8, 5); log(world, `${w.name} futtert aus Frust heimlich zwei Portionen weg.`, 'krise'); remember(world, w, 'Ich habe aus Frust die Vorräte geplündert.', 2); }
}

// ---------- Entscheiden ----------
const nightFor = (w, hr) => (has(w, 'nachteule') ? hr >= 23.7 || hr < 8.5 : has(w, 'fruehaufsteher') ? hr >= 20.6 || hr < 4.8 : hr >= 21.8 || hr < 6.3);
const usable = (world, kinds, w) => world.house.furn.some((f) => kinds.includes(f.kind) && freeSpot(world, f, w) >= 0);
function freeSpot(world, fu, w) {
  if (fu.carriedBy) return -1; const n = fu.kind === 'bett' ? (fu.bunk ? 2 : 1) : FDEF[fu.kind].spots.length;
  for (let i = 0; i < n; i++) if (!world.wichtls.some((o) => o !== w && o.act && o.act.furn === fu.id && o.act.spotI === i)) return i;
  return -1;
}
function pickFurn(world, w, kinds) {
  let best = null, bd = 1e9;
  for (const fu of world.house.furn) { if (!kinds.includes(fu.kind)) continue; const i = freeSpot(world, fu, w); if (i < 0) continue; const d = pathLen(world.house, w.pos, spotOf(fu, i)) * R.f(0.6, 1.4); if (d < bd) { bd = d; best = { fu, i }; } }
  return best;
}
const SEATS = ['sessel', 'schaukelstuhl', 'bank', 'kiste', 'hocker'];
const A = {
  nickerchen: { furn: ['sessel', 'schaukelstuhl', 'bank'], dur: [900, 2400], sleep: true },
  essen: { furn: ['tisch'], dur: [240, 420] },
  kochen: { furn: ['herd'], dur: [420, 720] },
  gaertnern: { furn: ['beet'], dur: [420, 840], prop: 'kanne', fun: 10, skill: 'gaertnern' },
  giessen: { furn: ['pflanze'], dur: [50, 110], prop: 'kanne', fun: 5 },
  lesen: { furn: SEATS, dur: [600, 1200], pose: 'read', sit: true, fun: 34, skill: 'wissen', need: 'buecherregal' },
  basteln: { furn: ['werkbank'], dur: [600, 1300], prop: 'hammer', fun: 30, skill: 'basteln' },
  bauen: { furn: ['werkbank'], dur: [900, 1500], prop: 'hammer', fun: 20, skill: 'basteln' },
  musizieren: { furn: ['laute'], dur: [300, 600], fun: 34, skill: 'musik' },
  fenster: { furn: ['fenster'], dur: [120, 360], fun: 10 },
  kamin: { furn: ['kamin'], dur: [300, 700], prop: 'cup', fun: 16 },
  baden: { furn: ['wanne'], dur: [480, 840], fun: 30 },
  sterne: { furn: ['teleskop'], dur: [400, 900], fun: 32, skill: 'wissen' },
  malen: { furn: ['staffelei'], dur: [600, 1200], fun: 34, skill: 'kunst' },
};

function decide(world, w, hr) {
  const n = w.needs, st = stageOf(world, w), S = [];
  if (world.party && !w.asleep) return start(world, w, 'feiern');
  if (w.forced) { const f = w.forced; w.forced = null; if (start(world, w, f.type, f.opts || {})) return; }
  const add = (a, s) => { if (s > 0) S.push([a, Math.max(0.5, s + tw(w, a)) * R.f(0.75, 1.25)]); };
  const night = nightFor(w, hr), rain = world.weather === 'regen' || world.weather === 'gewitter' || world.weather === 'schnee', day = hr > 6.5 && hr < 20.5;
  add('schlafen', night ? 60 + (100 - n.energy) * 0.9 : n.energy < 16 ? 95 : w.sick > world.t ? 40 : 0);
  if (n.hunger < 72 && (world.meals > 0 || world.vorrat > 0)) add('essen', (100 - n.hunger) * (n.hunger < 25 ? 1.9 : 1.2));
  if (st !== 'kind') {
    if (world.vorrat >= 2 && world.meals < world.wichtls.length * 1.3 && usable(world, ['herd'], w)) add('kochen', 26 + (world.meals === 0 ? 50 : 0) + w.skills.kochen * 2.5);
    if (day && !rain && world.vorrat < 28 && usable(world, ['beet'], w)) add('gaertnern', 6 + (world.vorrat < 5 ? 55 : world.vorrat < 12 ? 20 : 0));
    if (usable(world, ['werkbank'], w)) { add('basteln', 10 + (100 - n.fun) * 0.2); const beds = bedCap(world); if (w.plan) add('bauen', 70); else if ((beds < world.wichtls.length || (w.partner && beds === world.wichtls.length && beds < MAX_POP)) && (world.noSpace || 0) < world.t && !world.wichtls.some((o) => o.plan?.build === 'bett')) { w.plan = { build: 'bett' }; add('bauen', 55); } }
    if ((w.cd.move || 0) < world.t) add('umraeumen', 1);
  }
  if (!night) {
    if (n.energy < 45 && usable(world, A.nickerchen.furn, w)) add('nickerchen', 8 + (45 - n.energy));
    if (world.house.furn.some((f) => f.kind === 'buecherregal') && usable(world, SEATS, w)) add('lesen', 14 + (100 - n.fun) * 0.25);
    if (usable(world, ['laute'], w)) add('musizieren', 9 + (100 - n.fun) * 0.2);
    if (usable(world, ['staffelei'], w)) add('malen', 8 + (100 - n.fun) * 0.2);
    if (usable(world, ['wanne'], w)) add('baden', 7 + (100 - n.fun) * 0.12);
    if (usable(world, ['kamin'], w)) add('kamin', 6 + (rain ? 16 : 0) + (hr > 18 ? 10 : 0));
    add('fenster', 7 + (rain ? 6 : 0));
    add('giessen', 5);
    if (day && !rain) add('spazieren', 9 + (100 - n.fun) * 0.1);
    if (st === 'kind') add('spielen', 30 + (100 - n.fun) * 0.4);
    if (world.wichtls.some((o) => o.act?.type === 'musizieren' && o.act.phase === 'do')) add('tanzen', 26 + (100 - n.fun) * 0.2);
    add('putzen', 3);
  }
  if ((hr > 20.5 || hr < 4.5) && !rain && usable(world, ['teleskop'], w)) add('sterne', 16 + (100 - n.fun) * 0.2);
  if (talkPartner(world, w)) add('plaudern', n.social < 72 ? (100 - n.social) * 0.75 : 2.5);
  add('idle', 6);
  add('wandern', 6);
  let tries = 0;
  while (S.length && tries++ < 6) { const a = R.weighted(S.map(([k, s]) => [k, s * s])); if (start(world, w, a)) return; S.splice(S.findIndex(([k]) => k === a), 1); }
  start(world, w, 'idle');
}

function talkPartner(world, w, pref) {
  const c = world.wichtls.filter((o) => o !== w && !o.asleep && !o.held && !['plaudern', 'baden', 'schmollen', 'umraeumen', 'schlafen', 'feiern'].includes(o.act?.type));
  if (!c.length) return null; if (pref && c.includes(pref)) return pref;
  return R.weighted(c.map((o) => [o, 20 + Math.abs(rel(w, o).v) * 0.5 + (w.partner === o.id ? 30 : 0) + (o.mood < 35 && has(w, 'kuemmerer') ? 40 : 0)]));
}

function go(world, w, to) { w.path = findPath(world.house, w.pos, to); w.pose = 'stand'; w.dy = 0; w.behind = false; w.asleep = false; }
const randX = (f) => R.f(WALK[f][0] + 30, WALK[f][1] - 30);

export function start(world, w, type, o = {}) {
  const def = A[type]; w.prop = null;
  const act = { type, phase: 'go', furn: null, spotI: 0, end: 0, data: o };
  if (type === 'essen' && !pickFurn(world, w, ['tisch'])) { go(world, w, { f: w.pos.f, x: w.pos.x }); act.data.standing = true; }
  else if (def) {
    const p = pickFurn(world, w, def.furn); if (!p) return false;
    if (def.need && !world.house.furn.some((f) => f.kind === def.need)) return false;
    act.furn = p.fu.id; act.spotI = p.i; go(world, w, spotOf(p.fu, p.i));
  } else if (type === 'schlafen') {
    let bed = world.house.furn.find((f) => f.id === w.bedId && f.kind === 'bett');
    if (bed && bed.owner !== w.id && !(bed.bunk && bed.owner2 === w.id)) bed = null;
    if (!bed) { bed = world.house.furn.find((f) => f.kind === 'bett' && !f.owner); if (bed) bed.owner = w.id; else { bed = world.house.furn.find((f) => f.kind === 'bett' && f.bunk && !f.owner2); if (bed) bed.owner2 = w.id; } if (bed) w.bedId = bed.id; }
    if (bed && !bed.carriedBy) { act.furn = bed.id; act.spotI = bed.owner === w.id ? 0 : 1; go(world, w, spotOf(bed, act.spotI)); }
    else { const p = pickFurn(world, w, ['sessel', 'schaukelstuhl']); if (p) { act.furn = p.fu.id; act.spotI = p.i; go(world, w, spotOf(p.fu, p.i)); } else go(world, w, { f: w.pos.f, x: clamp(w.pos.x + R.f(-80, 80), WALK[w.pos.f][0], WALK[w.pos.f][1]) }); act.data.nobed = true; }
  } else if (type === 'plaudern') {
    const b = talkPartner(world, w, o.with); if (!b) return false; act.partner = b.id; act.tries = 0;
    go(world, w, { f: b.pos.f, x: b.pos.x + (w.pos.x < b.pos.x || w.pos.f !== b.pos.f ? -72 : 72) });
  } else if (type === 'spazieren') { go(world, w, { f: 0, x: R.f(70, 390) }); act.data.stops = R.i(2, 4); }
  else if (type === 'spielen') { go(world, w, { f: R.chance(0.6) ? w.pos.f : R.i(0, 2), x: 0 }); w.path[w.path.length - 1].x = randX(w.path[w.path.length - 1].f); act.data.stops = R.i(3, 6); }
  else if (type === 'wandern') { const f = R.chance(0.6) ? w.pos.f : R.i(0, 2); go(world, w, { f, x: randX(f) }); }
  else if (type === 'tanzen') { const m = world.wichtls.find((x) => x.act?.type === 'musizieren'); const f = m ? m.pos.f : w.pos.f; go(world, w, { f, x: clamp((m ? m.pos.x : w.pos.x) + R.f(-220, 220), WALK[f][0], WALK[f][1]) }); }
  else if (type === 'feiern') { const p = world.party || { f: 0, x: 1000 }; go(world, w, { f: p.f, x: clamp(p.x + R.f(-240, 240), WALK[p.f][0], WALK[p.f][1]) }); }
  else if (type === 'putzen') { go(world, w, { f: w.pos.f, x: randX(w.pos.f) }); }
  else if (type === 'schmollen') { const f = R.i(1, 2); go(world, w, { f, x: R.chance(0.5) ? WALK[f][0] + 10 : WALK[f][1] - 10 }); }
  else if (type === 'umraeumen') {
    const c = world.house.furn.filter((f) => FDEF[f.kind].movable && !f.carriedBy && freeSpot(world, f, null) === 0 && !world.wichtls.some((x) => x.act?.furn === f.id) && (!o.furnId || f.id === o.furnId));
    if (!c.length) return false; const fu = R.pick(c); act.furn = fu.id; act.spotI = 99; act.stage = 0; go(world, w, { f: fu.f, x: fu.x }); w.cd.move = world.t + 40 * HOUR;
  } else if (type === 'gehen') { go(world, w, { f: o.f, x: o.x }); }
  else if (type === 'idle') { w.path = []; }
  else return false;
  w.act = act; return true;
}

function finishMove(world, w) { // angekommen -> Aktion beginnt
  const act = w.act, def = A[act.type], fu = act.furn && world.house.furn.find((f) => f.id === act.furn);
  act.phase = 'do';
  if (fu && act.spotI !== 99) { const s = spotOf(fu, act.spotI); w.pose = s.pose; w.dy = s.dy; w.behind = s.behind; w.face = s.face; }
  const dur = (d) => R.f(d[0], d[1]);
  switch (act.type) {
    case 'schlafen': w.asleep = true; act.end = world.t + 12 * HOUR; if (!fu) { w.pose = 'sleep'; w.dy = -4; } else if (fu.kind !== 'bett') { w.pose = 'sit'; } if (act.data.nobed) { moodlet(world, w, 'nobed', 'Kein eigenes Bett', -7, 20); if ((w.cd.cbed || 0) < world.t) { w.cd.cbed = world.t + 20 * HOUR; say(world, w, R.pick(COMPLAINTS.bed)); log(world, `${w.name} hat kein eigenes Bett und ist darüber gar nicht glücklich.`, 'beschwerde'); } } break;
    case 'nickerchen': w.asleep = true; act.end = world.t + dur(def.dur); break;
    case 'essen': act.end = world.t + dur(def.dur); w.pose = act.data.standing ? 'stand' : 'sit'; w.prop = 'cup'; break;
    case 'lesen': act.end = world.t + dur(def.dur); w.pose = 'read'; w.sitRead = true; act.data.book = R.pick(BOOKS); break;
    case 'plaudern': return beginTalk(world, w);
    case 'spazieren': case 'spielen': act.end = world.t + R.f(15, 50); w.pose = act.type === 'spielen' && R.chance(0.5) ? 'cheer' : 'look'; break;
    case 'wandern': case 'gehen': act.end = world.t + R.f(5, 20); break;
    case 'idle': act.end = world.t + R.f(20, 70); w.pose = 'stand'; break;
    case 'tanzen': act.end = world.t + R.f(120, 300); w.pose = 'dance'; break;
    case 'feiern': act.end = world.party ? world.party.until : world.t + 60; w.pose = R.pick(['dance', 'cheer', 'dance']); break;
    case 'putzen': act.end = world.t + R.f(100, 220); w.pose = 'work'; break;
    case 'schmollen': act.end = world.t + R.f(1200, 2400); w.pose = 'sulk'; w.face = w.pos.x < 1000 ? -1 : 1; break;
    case 'umraeumen': {
      if (!fu || fu.carriedBy) { w.act = null; return; }
      const rooms = world.house.rooms.filter((r) => r.type !== 'garten' || fu.kind === 'bank' || fu.kind === 'pflanze');
      let dest = null; fu.carriedBy = w.id;
      const wantRoom = act.data.roomId && rooms.find((r) => r.id === act.data.roomId);
      for (let i = 0; i < 8 && !dest; i++) { const ro = wantRoom && i < 4 ? wantRoom : R.pick(rooms); const x = findFree(world.house, fu.kind, ro, Math.random, fu); if (x != null) dest = { f: ro.f, x, ro }; }
      if (!dest) { fu.carriedBy = null; w.act = null; return; }
      act.stage = 1; act.phase = 'go'; act.dest = dest; act.from = roomAt(world.house, fu.f, fu.x).type; go(world, w, dest); w.pose = 'carry'; w.carry = fu.id; return;
    }
    default: act.end = world.t + (def ? dur(def.dur) : 30); if (def?.prop) w.prop = def.prop;
  }
}

function runAct(world, w, dt, hr) {
  const act = w.act; if (!act || w.held) return;
  if (act.phase === 'go') {
    move(world, w, dt);
    if (act.type === 'plaudern') { const b = byId(world, act.partner); if (!b || b.asleep || b.act?.type === 'plaudern') { if (!(b && b.act?.partner === w.id)) { w.act = null; w.path = []; return; } } }
    if (!w.path.length) {
      if (act.type === 'umraeumen' && act.stage === 1) return dropFurn(world, w);
      finishMove(world, w);
    }
    return;
  }
  const def = A[act.type];
  // waehrend der Aktion
  if (act.type === 'schlafen' || act.type === 'nickerchen') {
    w.needs.energy = Math.min(100, w.needs.energy + (dt / (7.5 * HOUR)) * 100 * (act.type === 'nickerchen' ? 0.8 : act.data.nobed ? 0.8 : 1));
    if (act.type === 'schlafen' && ((w.needs.energy > 97 && !nightFor(w, hr)) || (w.needs.energy > 70 && !nightFor(w, hr) && has(w, 'fruehaufsteher')) || w.needs.hunger < 6)) act.end = 0;
  }
  if (act.type === 'plaudern') return runTalk(world, w, dt);
  if (act.type === 'tanzen' || act.type === 'feiern' || act.type === 'spielen') { w.needs.fun = Math.min(100, w.needs.fun + dt * 0.06); if (act.type === 'feiern') w.needs.social = Math.min(100, w.needs.social + dt * 0.05); }
  if (def?.fun) w.needs.fun = Math.min(100, w.needs.fun + (def.fun / ((def.dur[0] + def.dur[1]) / 2)) * dt);
  if (world.t < act.end) return;
  complete(world, w, act, def);
}

function move(world, w, dt) {
  const st = stageOf(world, w); let dist = (st === 'alt' ? 52 : st === 'kind' ? 82 : 72) * (w.pose === 'carry' ? 0.6 : 1) * dt;
  while (dist > 0 && w.path.length) {
    const p = w.path[0], ty = FLOOR_Y[p.f], dx = p.x - w.pos.x, dy = ty - w.pos.y, d = Math.hypot(dx, dy);
    w.climb = p.mode === 'leiter'; const k = p.mode === 'walk' ? 1 : 0.6;
    if (Math.abs(dx) > 1) w.face = dx > 0 ? 1 : -1;
    if (d <= dist * k) { w.pos.x = p.x; w.pos.y = ty; w.pos.f = p.f; w.path.shift(); dist -= d / k; } else { w.pos.x += (dx / d) * dist * k; w.pos.y += (dy / d) * dist * k; dist = 0; }
  }
  w.moving = w.path.length > 0; if (!w.moving) w.climb = false;
}

function dropFurn(world, w) {
  const act = w.act, fu = world.house.furn.find((f) => f.id === act.furn);
  if (fu) { fu.f = act.dest.f; fu.x = Math.round(act.dest.x); fu.carriedBy = null; const to = ROOM_NAMES[act.dest.ro.type];
    if (act.data.angry) log(world, `${w.name} hat vor Wut ${art(fu)} in ${to === 'Garten' ? 'den Garten' : 'die ' + to} geschleppt.`, 'haus');
    else if (act.from !== act.dest.ro.type) { log(world, `${w.name} hat ${art(fu)} in ${to === 'Garten' ? 'den Garten' : 'die ' + to} gestellt.`, 'haus'); }
    world.onHouse?.(); }
  w.carry = null; w.pose = 'stand'; w.act = null; w.needs.fun = Math.min(100, w.needs.fun + 8);
}
const ART = { bett: 'ein Bett', tisch: 'den Esstisch', sessel: 'einen Sessel', schaukelstuhl: 'einen Schaukelstuhl', werkbank: 'die Werkbank', buecherregal: 'ein Bücherregal', schrank: 'den Kleiderschrank', fass: 'ein Fass', vorratsregal: 'das Vorratsregal', kiste: 'eine Truhe', hocker: 'einen Hocker', teleskop: 'das Teleskop', laute: 'die Laute', staffelei: 'die Staffelei', bank: 'die Gartenbank', pflanze: 'eine Topfpflanze', pilzlampe: 'eine Pilzlampe', bild: 'ein Bild' };
export const art = (fu) => (fu.name ? `„${fu.name}“` : ART[fu.kind] || FURN_NAMES[fu.kind]);

function skillUp(world, w, k, amt) {
  const before = Math.floor(w.skills[k]); w.skills[k] = Math.min(20, w.skills[k] + amt * (stageOf(world, w) === 'kind' ? 1.5 : 1));
  if (Math.floor(w.skills[k]) > before && Math.floor(w.skills[k]) % 2 === 0) { remember(world, w, `Ich bin besser geworden: ${SKILLS[k]} Stufe ${Math.floor(w.skills[k])}.`, 2); if (Math.floor(w.skills[k]) % 4 === 0) log(world, `${w.name} hat ${SKILLS[k]} auf Stufe ${Math.floor(w.skills[k])} gebracht.`, 'info'); emote(world, w, '✨'); }
}

function complete(world, w, act, def) {
  const fu = act.furn && world.house.furn.find((f) => f.id === act.furn);
  if (def?.skill) skillUp(world, w, def.skill, R.f(0.2, 0.5));
  switch (act.type) {
    case 'schlafen': w.asleep = false; if (!act.data.nobed) moodlet(world, w, 'rest', 'Gut geschlafen', 4, 5); if (R.chance(0.08)) { moodlet(world, w, 'traum', 'Schöner Traum', 5, 6); remember(world, w, 'Ich hatte einen wunderschönen Traum.', 1); } break;
    case 'nickerchen': w.asleep = false; break;
    case 'essen': {
      if (world.meals > 0) { world.meals--; w.needs.hunger = Math.min(100, w.needs.hunger + 68); if (world.mealQ > 1.4) moodlet(world, w, 'food', 'Köstliches Essen', 7, 5); else if (world.mealQ < 0.6) moodlet(world, w, 'food', 'Angebranntes Essen', -4, 4); }
      else if (world.vorrat > 0) { world.vorrat--; w.needs.hunger = Math.min(100, w.needs.hunger + 40); moodlet(world, w, 'food', 'Nur rohe Rüben', -3, 4); }
      const mates = world.wichtls.filter((o) => o !== w && o.act?.type === 'essen' && o.act.phase === 'do'); for (const o of mates) { rel(w, o).v = clamp(rel(w, o).v + 1.5, -100, 100); w.needs.social = Math.min(100, w.needs.social + 10); }
      break;
    }
    case 'kochen': {
      const sk = w.skills.kochen, burnt = R.chance(Math.max(0.03, 0.22 - sk * 0.03)); world.vorrat -= 2; const n = 3 + Math.floor(sk / 3); world.meals += n; skillUp(world, w, 'kochen', R.f(0.3, 0.6));
      world.mealQ = burnt ? 0.4 : 0.8 + sk * 0.12 + R.f(0, 0.4); const dish = R.pick(MEALS);
      if (burnt) { log(world, `${w.name} hat ${dish} gekocht – leider angebrannt.`, 'info'); say(world, w, 'Oh nein, angebrannt!'); }
      else if (world.mealQ > 1.6 && R.chance(0.25)) { log(world, `${w.name} hat ${dish} gekocht. Es duftet im ganzen Haus!`, 'info'); remember(world, w, `${dish} ist mir fantastisch gelungen. Alle haben geschwärmt.`, 1); }
      break;
    }
    case 'gaertnern': { const g = fu?.growth ?? 0.5; const got = Math.round((1 + w.skills.gaertnern * 0.2) * (0.6 + g * 1.6)); world.vorrat += got; if (fu) fu.growth = 0.1; if (got >= 6) log(world, `${w.name} bringt eine reiche Ernte ins Haus (+${got} Vorräte).`, 'info'); break; }
    case 'giessen': if (R.chance(0.1)) say(world, w, 'Wachs schön!'); break;
    case 'basteln': if (R.chance(0.05 + w.skills.basteln * 0.004)) { const inv = R.pick(INVENTIONS); log(world, `${w.name} hat ${inv} erfunden.`, 'info'); remember(world, w, `Ich habe ${inv} erfunden.`, 2); moodlet(world, w, 'stolz', 'Stolz auf die Erfindung', 6, 8); if (!w.plan && (world.noSpace || 0) < world.t && R.chance(0.4)) w.plan = { build: R.pick(['hocker', 'pilzlampe', 'pflanze', 'schaukelstuhl', 'kiste']) }; } break;
    case 'bauen': buildDone(world, w); break;
    case 'malen': if (fu) fu.art = (fu.art || 0) + 1; if (R.chance(0.07 + w.skills.kunst * 0.006)) { const p = R.pick(PAINTINGS); const ro = roomAt(world.house, w.pos.f, w.pos.x); const olds = world.house.furn.filter((f) => f.kind === 'bild' && !f.memorial); if (olds.length >= 9) world.house.furn.splice(world.house.furn.indexOf(olds[0]), 1); const b = placeFurn(world.house, 'bild', R.pick(world.house.rooms.filter((r) => r.type !== 'garten')) || ro, { r: null }, { name: p, by: w.name }); if (b) { log(world, `${w.name} hat ein Bild gemalt: ${p}. Es hängt jetzt an der Wand.`, 'haus'); remember(world, w, `Ich habe ${p} gemalt.`, 2); world.onHouse?.(); if (fu) fu.art = 0; } } break;
    case 'lesen': if (R.chance(0.1)) remember(world, w, `Ich habe ${act.data.book} gelesen. Es hat mich nachdenklich gemacht.`, 1); break;
    case 'sterne': if (R.chance(0.12)) { remember(world, w, 'Ich habe eine Sternschnuppe gesehen und mir etwas gewünscht.', 2); moodlet(world, w, 'wunsch', 'Sternschnuppe gesehen', 6, 8); emote(world, w, '🌠'); } break;
    case 'baden': moodlet(world, w, 'bad', 'Frisch gebadet', 4, 5); break;
    case 'musizieren': for (const o of world.wichtls) if (o !== w && o.pos.f === w.pos.f && !o.asleep) { o.needs.fun = Math.min(100, o.needs.fun + 6); rel(o, w).v = clamp(rel(o, w).v + (w.skills.musik > 3 ? 1.5 : -0.5), -100, 100); } break;
    case 'spazieren': case 'spielen': if (--act.data.stops > 0) { act.phase = 'go'; const f = act.type === 'spazieren' ? 0 : w.pos.f; go(world, w, { f, x: act.type === 'spazieren' ? R.f(70, 390) : randX(f) }); if (act.type === 'spazieren' && world.vorrat < 30 && R.chance(0.1)) { world.vorrat += 1; say(world, w, 'Oh, ein Pilz!'); } return; } break;
    case 'schmollen': moodlet(world, w, 'schmoll', 'Hat sich ausgeschmollt', 12, 8); break;
    case 'feiern': moodlet(world, w, 'fest', 'Tolles Fest', 10, 10); break;
  }
  w.act = null; w.pose = 'stand'; w.dy = 0; w.behind = false; w.prop = null; w.sitRead = false;
}

function buildDone(world, w) {
  const plan = w.plan || { build: 'hocker' }; w.plan = null; const kind = FDEF[plan.build] ? plan.build : 'hocker';
  const rooms = world.house.rooms.filter((r) => (kind === 'bett' ? ['schlaf', 'dachkammer'].includes(r.type) : r.type !== 'garten'));
  let fu = null; const order = [...R.i(0, 1) ? rooms : rooms.slice().reverse(), ...world.house.rooms.filter((r) => r.type !== 'garten')];
  if (plan.roomId) order.unshift(...world.house.rooms.filter((r) => r.id === plan.roomId));
  for (const ro of order) { fu = placeFurn(world.house, kind, ro, { r: null }, { pack: true }); if (fu) break; }
  if (!fu && kind === 'bett') { // Platz schaffen: Kleinkram wegraeumen
    for (let i = 0; i < 4 && !fu; i++) { const junk = world.house.furn.find((f) => f.f > 0 && ['pflanze', 'hocker', 'kiste', 'fass', 'pilzlampe', 'schaukelstuhl'].includes(f.kind) && !f.carriedBy && !world.wichtls.some((o) => o.act?.furn === f.id)); if (!junk) break; world.house.furn.splice(world.house.furn.indexOf(junk), 1); log(world, `${w.name} räumt ${art(junk)} weg, um Platz für ein Bett zu schaffen.`, 'haus'); for (const ro of order) { fu = placeFurn(world.house, kind, ro, { r: null }, { pack: true }); if (fu) break; } }
  }
  if (!fu && kind === 'bett') { const b = R.pick(world.house.furn.filter((f) => f.kind === 'bett' && !f.bunk && !f.carriedBy)); if (b) { b.bunk = true; skillUp(world, w, 'basteln', 0.8); moodlet(world, w, 'stolz', 'Etwas gebaut', 7, 10); log(world, `🔨 ${w.name} hat aus einem Bett ein Stockbett gezimmert – Platz für einen mehr!`, 'haus'); remember(world, w, 'Ich habe ein Stockbett gezimmert.', 2); world.onHouse?.(); return; } }
  if (!fu) { world.noSpace = world.t + 6 * 86400; moodlet(world, w, 'eng', 'Das Haus ist zu eng', -5, 12); if ((world.cdNoSpace || 0) > world.t) return; world.cdNoSpace = world.t + 12 * 86400; log(world, `${w.name} wollte ${ART[kind] || FURN_NAMES[kind]} bauen, aber im ganzen Haus ist kein Platz mehr! Die Wichtls brauchen mehr Raum.`, 'haus'); moodlet(world, w, 'eng', 'Das Haus ist zu eng', -5, 12); return; }
  if (plan.hue != null) fu.hue = plan.hue; if (plan.name) fu.name = plan.name; fu.by = w.name;
  skillUp(world, w, 'basteln', 0.8); moodlet(world, w, 'stolz', 'Etwas gebaut', 7, 10);
  log(world, `🔨 ${w.name} hat ${art(fu)} gebaut (${ROOM_NAMES[roomAt(world.house, fu.f, fu.x).type]}).`, 'haus');
  remember(world, w, `Ich habe ${plan.name || FURN_NAMES[kind]} gebaut.`, 2); world.onHouse?.();
}

// ---------- Gespraeche ----------
function beginTalk(world, a) {
  const act = a.act, b = byId(world, act.partner);
  if (!b || b.asleep || b.held || (b.act?.type === 'plaudern')) { a.act = null; return; }
  if (b.pos.f !== a.pos.f || Math.abs(b.pos.x - a.pos.x) > 110) { if (++act.tries > 3) { a.act = null; return; } act.phase = 'go'; go(world, a, { f: b.pos.f, x: b.pos.x + (a.pos.x < b.pos.x ? -72 : 72) }); return; }
  // b unterbricht, was es gerade tut
  if (b.carry) { const fu = world.house.furn.find((f) => f.id === b.carry); if (fu) fu.carriedBy = null; b.carry = null; }
  b.path = []; b.moving = false; b.pose = 'stand'; b.dy = 0; b.behind = false; b.prop = null; b.asleep = false; b.sitRead = false;
  a.face = b.pos.x > a.pos.x ? 1 : -1; b.face = -a.face; a.pose = 'stand';
  const conv = act.data.script ? { kind: 'ki', ok: true, lines: act.data.script, delta: act.data.delta || 3, gist: act.data.gist } : makeConv(world, a, b);
  act.conv = conv; act.end = world.t + conv.lines.length * 4.6 + R.f(8, 40); act.next = world.t + 0.5; act.li = 0;
  b.act = { type: 'plaudern', phase: 'do', partner: a.id, passive: true, end: act.end, data: {} };
}

export function makeConv(world, a, b, forced) {
  const r = rel(a, b), sa = stageOf(world, a), sb = stageOf(world, b);
  const others = world.wichtls.filter((o) => o !== a && o !== b);
  const family = a.parents.includes(b.id) || b.parents.includes(a.id) || (a.parents.length && a.parents.some((p) => b.parents.includes(p)));
  const canFlirt = sa !== 'kind' && sb !== 'kind' && !family && (!a.partner || a.partner === b.id) && (!b.partner || b.partner === a.id) && r.v > 22;
  const soc = [a, b].reduce((s, w) => s + w.traits.reduce((q, t) => q + (TRAITS[t]?.social || 0), 0), 0);
  const kind = forced || R.weighted([
    ['plausch', 40], ['witz', 14 + (has(a, 'frohnatur') ? 12 : 0)], ['tratsch', others.length ? 9 + (has(a, 'plaudertasche') ? 8 : 0) : 0],
    ['tief', r.v > 30 && (r.cdDeep || 0) < world.t ? 13 : 0], ['streit', (r.cdFight || 0) > world.t ? 0 : Math.max(0, (r.v > 40 ? 1.2 : 3.5) - soc * 0.3 + (r.v < -10 ? 9 : 0) + (a.mood < 35 ? 12 : 0) + (b.mood < 30 ? 5 : 0))],
    ['flirt', canFlirt ? 12 + (a.partner === b.id ? 8 : 0) + (has(a, 'romantiker') ? 12 : 0) : 0], ['troesten', b.mood < 36 ? 30 + (has(a, 'kuemmerer') ? 25 : 0) : 0],
    ['lehren', sa !== 'kind' && sb === 'kind' ? 30 : 0], ['versoehnen', r.v < -15 ? 24 : 0],
  ]);
  let k = kind, ok = true;
  if (kind === 'flirt') { ok = a.partner === b.id || R.chance(0.4 + r.v / 180 + (has(a, 'romantiker') ? 0.1 : 0) - (has(b, 'schuechtern') ? 0.1 : 0)); if (!ok) k = 'korb'; }
  const c = others.length ? R.pick(others).name : 'der Dachs';
  const tpl = R.pick(TALK[k]); const vars = { a: a.name, b: b.name, c, topic: R.pick(TOPICS) };
  return { kind, ok, c, lines: tpl.map((t, i) => ({ who: i % 2 ? 'b' : 'a', text: fill(t, vars) })) };
}

function runTalk(world, w) {
  const act = w.act; if (act.passive) { const a = byId(world, act.partner); if (!a || a.act?.partner !== w.id) { w.act = null; } return; }
  const b = byId(world, act.partner); if (!b || b.act?.partner !== w.id) { w.act = null; w.talking = false; return; }
  const conv = act.conv;
  if (act.li < conv.lines.length && world.t >= act.next) { const l = conv.lines[act.li++]; const sp = l.who === 'a' ? w : b; say(world, sp, l.text); w.talking = sp === w; b.talking = sp === b; act.next = world.t + 4.6; }
  if (world.t >= act.end) { w.talking = b.talking = false; endTalk(world, w, b, conv); w.act = null; b.act = null; }
}

export function endTalk(world, a, b, conv) {
  const ra = rel(a, b), rb = rel(b, a); const both = (d) => { ra.v = clamp(ra.v + d, -100, 100); rb.v = clamp(rb.v + d * R.f(0.7, 1.1), -100, 100); };
  a.needs.social = Math.min(100, a.needs.social + 32); b.needs.social = Math.min(100, b.needs.social + 28);
  switch (conv.kind) {
    case 'plausch': both(R.f(2, 5)); moodlet(world, a, 'plausch', 'Netter Plausch', 3, 3); moodlet(world, b, 'plausch', 'Netter Plausch', 3, 3); break;
    case 'witz': both(R.f(3, 7)); a.needs.fun += 12; b.needs.fun += 16; emote(world, b, '😄'); break;
    case 'tratsch': { both(R.f(2, 5)); const c = world.wichtls.find((o) => o.name === conv.c); if (c) { rel(a, c).v -= 1.5; rel(b, c).v -= 2; } break; }
    case 'tief': both(R.f(7, 12)); ra.cdDeep = rb.cdDeep = world.t + 2 * 86400; moodlet(world, a, 'tief', `Tiefes Gespräch mit ${b.name}`, 6, 8); moodlet(world, b, 'tief', `Tiefes Gespräch mit ${a.name}`, 6, 8); remember(world, a, `${b.name} und ich hatten ein langes, ehrliches Gespräch.`, 2); remember(world, b, `${a.name} hat mir das Herz ausgeschüttet.`, 2); break;
    case 'streit': both(-R.f(8, 16)); ra.cdFight = rb.cdFight = world.t + 10 * HOUR; moodlet(world, a, 'streit', `Streit mit ${b.name}`, -8, 6); moodlet(world, b, 'streit', `Streit mit ${a.name}`, -8, 6); emote(world, a, '💢'); emote(world, b, '💢'); remember(world, a, `Ich habe mich mit ${b.name} gestritten.`, 2); remember(world, b, `${a.name} hat einen Streit mit mir angefangen.`, 2); log(world, `${a.name} und ${b.name} haben sich gestritten.`, 'sozial'); if (ra.v < -45 && rb.v < -45 && !ra.rival) { ra.rival = rb.rival = true; log(world, `${a.name} und ${b.name} können sich nicht mehr ausstehen – sie sind jetzt Rivalen.`, 'sozial'); } break;
    case 'flirt':
      if (conv.ok) { both(R.f(6, 11)); ra.love++; rb.love++; emote(world, a, '💕'); emote(world, b, '💕'); moodlet(world, a, 'flirt', 'Schmetterlinge im Bauch', 7, 8); moodlet(world, b, 'flirt', 'Schmetterlinge im Bauch', 7, 8);
        if (!a.partner && !b.partner && ra.love >= 3 && ra.v > 55 && rb.v > 45) couple(world, a, b); }
      else { both(-3); moodlet(world, a, 'korb', `Korb von ${b.name} bekommen`, -9, 10); remember(world, a, `Ich habe ${b.name} meine Gefühle gezeigt – und einen Korb bekommen.`, 3); emote(world, a, '💔'); }
      break;
    case 'troesten': both(R.f(6, 10)); moodlet(world, b, 'trost', `Von ${a.name} getröstet`, 11, 8); remember(world, b, `${a.name} war für mich da, als es mir schlecht ging.`, 2); emote(world, b, '🫖'); break;
    case 'lehren': { both(R.f(4, 8)); const ks = Object.keys(SKILLS); const k = ks.reduce((m, x) => (a.skills[x] > a.skills[m] ? x : m), ks[0]); skillUp(world, b, k, 0.6); if (R.chance(0.3)) remember(world, b, `${a.name} hat mir etwas über ${SKILLS[k]} beigebracht.`, 1); break; }
    case 'ki': both(conv.delta); if (conv.gist) { remember(world, a, `Gespräch mit ${b.name}: ${conv.gist}`, 2); remember(world, b, `Gespräch mit ${a.name}: ${conv.gist}`, 2); } break;
    case 'versoehnen': both(R.f(14, 24)); ra.rival = rb.rival = false; moodlet(world, a, 'vers', `Mit ${b.name} versöhnt`, 6, 8); moodlet(world, b, 'vers', `Mit ${a.name} versöhnt`, 6, 8); remember(world, a, `${b.name} und ich haben uns wieder vertragen.`, 2); remember(world, b, `${a.name} hat sich bei mir entschuldigt.`, 2); log(world, `${a.name} und ${b.name} haben sich versöhnt.`, 'sozial'); break;
  }
  if (ra.v > 75 && rb.v > 75 && !ra.best) { ra.best = rb.best = true; log(world, `${a.name} und ${b.name} sind jetzt beste Freunde.`, 'sozial'); remember(world, a, `${b.name} ist mein bester Freund geworden.`, 3); remember(world, b, `${a.name} ist mein bester Freund geworden.`, 3); }
}

export function couple(world, a, b) {
  a.partner = b.id; b.partner = a.id; rel(a, b).v = Math.max(rel(a, b).v, 70); rel(b, a).v = Math.max(rel(b, a).v, 70);
  log(world, `💕 ${a.name} und ${b.name} sind jetzt ein Paar!`, 'liebe'); remember(world, a, `${b.name} und ich sind ein Paar geworden. Ich bin so glücklich.`, 5); remember(world, b, `${a.name} und ich sind ein Paar geworden.`, 5);
  moodlet(world, a, 'verliebt', 'Frisch verliebt', 14, 48); moodlet(world, b, 'verliebt', 'Frisch verliebt', 14, 48);
}

// ---------- Lebenslauf ----------
function life(world, w) {
  const age = ageOf(world, w), st = stageOf(world, w);
  if (w.stage && w.stage !== st) {
    if (st === 'erwachsen') { const t = R.pick(TRAIT_IDS.filter((x) => !w.traits.includes(x))); w.traits.push(t); log(world, `🎉 ${w.name} ist jetzt erwachsen – und entpuppt sich als ${TRAITS[t].name}.`, 'leben'); remember(world, w, 'Ich bin erwachsen geworden.', 4); startParty(world, 0.6); }
    else if (st === 'alt') { log(world, `${w.name} wird alt und grau – und ein bisschen weiser.`, 'leben'); remember(world, w, 'Meine Haare sind grau geworden. Die Jahre vergehen.', 3); w.skills.wissen += 1; }
  }
  w.stage = st;
  const dec = Math.floor(age / 10); if (w.dec != null && dec > w.dec && age < w.lifespan) { log(world, `🎂 ${w.name} feiert den ${dec * 10}. Geburtstag!`, 'leben'); remember(world, w, `Ich bin ${dec * 10} geworden.`, 3); moodlet(world, w, 'geb', 'Geburtstag!', 10, 12); startParty(world, 0.5); }
  w.dec = dec;
  if (age >= w.lifespan && !w.held) die(world, w, 'ist friedlich eingeschlafen');
}

export function die(world, w, how) {
  const age = Math.floor(ageOf(world, w));
  log(world, `🕯️ ${w.name} ${how} – im Alter von ${age} Jahren.`, 'tod'); world.stats.died++;
  for (const fu of world.house.furn) { if (fu.owner === w.id) fu.owner = null; if (fu.owner2 === w.id) fu.owner2 = null; if (fu.carriedBy === w.id) fu.carriedBy = null; }
  for (const o of world.wichtls) if (o !== w) {
    const v = rel(o, w).v, p = o.partner === w.id, fam = o.parents.includes(w.id) || w.parents.includes(o.id);
    if (p) o.partner = null;
    const g = p ? -26 : fam ? -22 : v > 50 ? -16 : v > 10 ? -8 : v < -40 ? 0 : -3;
    if (g) { o.moodlets.push({ k: 'trauer' + w.id, text: `Trauer um ${w.name}`, v: g, until: world.t + (p || fam ? 96 : 48) * HOUR, who: w.name }); }
    remember(world, o, p ? `${w.name}, meine große Liebe, ist gestorben.` : v < -40 ? `${w.name} ist gestorben. Wir haben uns nie vertragen.` : `${w.name} ist gestorben. ${v > 40 ? 'Ich vermisse meinen Freund sehr.' : 'Das Haus ist stiller geworden.'}`, p || fam ? 5 : 4);
    if (o.act?.partner === w.id) o.act = null;
  }
  const ro = world.house.rooms.find((r) => r.type === 'stube') || world.house.rooms.find((r) => r.type !== 'garten');
  placeFurn(world.house, 'bild', ro, { r: null }, { memorial: w.id, name: 'Andenken an ' + w.name });
  world.departed.push({ id: w.id, name: w.name, look: w.look, born: w.born, died: world.t, age, backstory: w.backstory, summary: w.summary, memories: w.memories, traits: w.traits });
  world.wichtls.splice(world.wichtls.indexOf(w), 1); world.onHouse?.(); world.onPop?.();
}

export function birth(world, a, b) {
  const r = new RNG(Math.floor(Math.random() * 1e9)); const look = randomLook(r);
  look.skin = R.pick([a, b]).look.skin; look.hair = R.pick([a, b]).look.hair.map((v, i) => v + (i === 0 ? R.f(-12, 12) : 0)); look.hairStyle = R.pick([a, b]).look.hairStyle;
  const w = makeWichtl(world, r, { age: 0, look, parents: [a.id, b.id], parentNames: [a.name, b.name] });
  w.pos = { f: 0, x: 80, y: FLOOR_Y[0] }; addWichtl(world, w); world.lastBirth = world.t;
  rel(w, a).v = rel(w, b).v = 60; rel(a, w).v = rel(b, w).v = 80;
  log(world, `🍄 Aus dem Zauberpilz im Garten ist ein Wichtl-Kind gesprossen: ${w.name}, Kind von ${a.name} und ${b.name}!`, 'leben');
  for (const p of [a, b]) { remember(world, p, `Unser Kind ${w.name} ist aus dem Zauberpilz gesprossen. Der schönste Tag meines Lebens.`, 5); moodlet(world, p, 'kind', `${w.name} ist da!`, 16, 72); }
  startParty(world, 0.8); world.onPop?.(); return w;
}

export function arrive(world) {
  const r = new RNG(Math.floor(Math.random() * 1e9)); const w = makeWichtl(world, r, { age: r.f(16, 45) }); w.pos = { f: 0, x: 60, y: FLOOR_Y[0] }; addWichtl(world, w);
  log(world, `🎒 Ein Wanderer klopft an: ${w.name} zieht ins Haus ein.`, 'leben'); remember(world, w, 'Ich habe ein neues Zuhause gefunden.', 4); world.onPop?.(); return w;
}

export function startParty(world, p = 1) {
  if (world.party || !R.chance(p)) return; const t = world.house.furn.find((f) => f.kind === 'tisch') || { f: 0, x: 1000 };
  world.party = { f: t.f, x: t.x, until: world.t + R.f(420, 780) }; log(world, '🎶 Im Haus wird gefeiert!', 'fest');
  for (const w of world.wichtls) if (!w.asleep && w.act?.type !== 'plaudern' && !w.carry) { w.act = null; w.pose = 'stand'; w.dy = 0; w.behind = false; }
}

// ---------- Wetter & Ereignisse ----------
function changeWeather(world) {
  const m = new Date(world.t * 1000).getMonth(), winter = m === 11 || m <= 1, prev = world.weather;
  world.weather = R.weighted(winter ? [['schnee', 30], ['wolken', 28], ['sonne', 27], ['nebel', 15]] : [['sonne', 46], ['wolken', 24], ['regen', 18], ['gewitter', 5], ['nebel', 7]]);
  world.weatherUntil = world.t + R.f(1, 4) * HOUR; world.fireflies = !winter && R.chance(0.6);
  if (world.weather === prev) return;
  if (world.weather === 'gewitter') { log(world, '⛈️ Ein Gewitter zieht über das Haus.', 'wetter'); for (const w of world.wichtls) if (has(w, 'angsthase')) { moodlet(world, w, 'gew', 'Angst vor dem Gewitter', -7, 3); say(world, w, 'Hilfe, es donnert!'); } }
  if (world.weather === 'schnee' && prev !== 'schnee') { if ((world.cdSnow || 0) < world.t) { world.cdSnow = world.t + 4 * 86400; log(world, '❄️ Es schneit.', 'wetter'); } for (const w of world.wichtls) if (stageOf(world, w) === 'kind') moodlet(world, w, 'schnee', 'Es schneit!', 8, 4); }
  if (world.weather === 'regen') for (const w of world.wichtls) if (has(w, 'traeumer')) moodlet(world, w, 'regen', 'Gemütliches Regenwetter', 4, 3);
}

function randomEvent(world, hr) {
  const ws = world.wichtls, awake = ws.filter((w) => !w.asleep), adults = ws.filter((w) => stageOf(world, w) !== 'kind'); if (!ws.length) return;
  const pairs = []; for (const a of ws) if (a.partner && a.id < a.partner) { const b = byId(world, a.partner); if (b && rel(a, b).v > 62) pairs.push([a, b]); }
  const cap = Math.min(MAX_POP, Math.max(4, bedCap(world)));
  const night = hr > 21.5 || hr < 5, E = [
    ['maus', world.vorrat > 40 ? 14 : world.vorrat > 6 ? 5 : 0], ['fund', world.vorrat < 30 ? 5 : 0], ['schnuppen', night && awake.length ? 10 : 0], ['haendler', !night && (world.noSpace || 0) < world.t ? 5 : 0], ['alptraum', ws.some((w) => w.asleep) ? 6 : 0],
    ['blitz', adults.length && (world.noSpace || 0) < world.t ? 6 : 0], ['schnupfen', 2.5], ['fest', awake.length >= 3 && ws.reduce((s, w) => s + w.mood, 0) / ws.length > 62 ? 3.5 : 0],
    ['fernweh', 4], ['wandel', 0.5], ['kind', pairs.length && ws.length < cap && world.t - world.lastBirth > 3 * 86400 ? 14 : 0],
    ['wanderer', ws.length < 4 ? 16 : ws.length < cap ? 2.5 : 0], ['brief', adults.length > 1 ? 4 : 0], ['geschenk', ws.length > 1 ? 6 : 0], ['fund2', 4],
  ];
  const e = R.weighted(E), w = R.pick(awake.length ? awake : ws);
  switch (e) {
    case 'maus': { const n = R.i(2, 4) + Math.floor(world.vorrat * 0.12); world.vorrat = Math.max(0, world.vorrat - n); log(world, `🐭 Eine Maus hat sich nachts an den Vorräten bedient (−${n}).`, 'ereignis'); break; }
    case 'fund': { const n = R.i(2, 5); world.vorrat += n; log(world, `🍄 ${w.name} findet hinterm Haus einen ganzen Hexenring voller Pilze (+${n} Vorräte).`, 'ereignis'); remember(world, w, 'Ich habe einen Hexenring voller Pilze entdeckt.', 2); moodlet(world, w, 'fund', 'Glücksfund', 5, 6); break; }
    case 'schnuppen': log(world, '🌠 Ein Sternschnuppenregen zieht über das Tal.', 'ereignis'); for (const o of awake) { moodlet(world, o, 'wunsch', 'Sternschnuppen gesehen', 7, 10); remember(world, o, 'Ich habe den Sternschnuppenregen gesehen und mir etwas gewünscht.', 2); emote(world, o, '🌠'); } break;
    case 'haendler': { const kind = R.pick(['pflanze', 'pilzlampe', 'bild', 'hocker']); const fu = placeFurn(world.house, kind, R.pick(world.house.rooms.filter((r) => r.type !== 'garten')), { r: null }, {}); if (fu) { log(world, `🛒 Ein wandernder Käferhändler schenkt den Wichtls ${ART[kind]}.`, 'ereignis'); world.onHouse?.(); } break; }
    case 'alptraum': { const s = R.pick(ws.filter((x) => x.asleep)); moodlet(world, s, 'alb', 'Alptraum', -6, 5); remember(world, s, 'Ich hatte einen schlimmen Alptraum von einer riesigen Schnecke.', 1); break; }
    case 'blitz': { const a = R.pick(adults); if (!a.plan) { a.plan = { build: R.pick(['hocker', 'pilzlampe', 'pflanze', 'schaukelstuhl', 'kiste', 'sessel', 'bild']) }; log(world, `💡 ${a.name} hat einen Geistesblitz und will ${ART[a.plan.build]} bauen.`, 'ereignis'); say(world, a, 'Ich hab eine Idee!'); emote(world, a, '💡'); } break; }
    case 'schnupfen': w.sick = world.t + R.f(10, 20) * HOUR; moodlet(world, w, 'krank', 'Schnupfen', -5, 14); log(world, `🤧 ${w.name} hat sich einen Schnupfen eingefangen.`, 'ereignis'); say(world, w, 'Hatschi!'); break;
    case 'fest': startParty(world, 1); break;
    case 'fernweh': { const a = ws.find((x) => has(x, 'abenteurer')) || w; moodlet(world, a, 'fern', 'Fernweh', -3, 8); a.thought = 'Was wohl hinter dem alten Baum liegt?'; say(world, a, 'Ich bin sicher: hinter dem alten Baum gibt es einen neuen Pfad!'); remember(world, a, 'Mich hat das Fernweh gepackt. Ich will die Welt da draußen erkunden.', 2); break; }
    case 'wandel': { const a = R.pick(adults.length ? adults : ws); if (a.traits.length > 1) { const old = R.pick(a.traits); const nu = R.pick(TRAIT_IDS.filter((x) => !a.traits.includes(x))); a.traits[a.traits.indexOf(old)] = nu; log(world, `🌀 ${a.name} hat sich verändert: nicht mehr ${TRAITS[old].name}, sondern ${TRAITS[nu].name}.`, 'leben'); remember(world, a, `Etwas in mir hat sich verändert. Früher war ich ${TRAITS[old].name}, jetzt bin ich ${TRAITS[nu].name}.`, 4); } break; }
    case 'kind': { const [a, b] = R.pick(pairs); birth(world, a, b); break; }
    case 'wanderer': arrive(world); break;
    case 'brief': { const a = R.pick(adults), c = adults.filter((x) => x !== a && rel(a, x).v > 15 && !a.parents.includes(x.id) && !x.parents.includes(a.id)); if (c.length) { const b = R.pick(c); rel(b, a).v += 8; rel(b, a).love++; rel(a, b).love++; moodlet(world, b, 'brief', 'Einen lieben Brief bekommen', 6, 8); log(world, `💌 ${a.name} hat ${b.name} heimlich einen Brief unters Kissen gelegt.`, 'sozial'); remember(world, b, `Ich habe einen Brief von ${a.name} unter meinem Kissen gefunden.`, 2); } break; }
    case 'geschenk': { const b = R.pick(ws.filter((x) => x !== w)); rel(b, w).v += 7; rel(w, b).v += 3; moodlet(world, b, 'gesch', `Geschenk von ${w.name}`, 6, 8); log(world, `🎁 ${w.name} schenkt ${b.name} ${R.pick(['einen Glückskiesel', 'einen Grashalm-Ring', 'eine gepresste Blume', 'ein Glas Mus', 'eine schöne Feder'])}.`, 'sozial'); remember(world, b, `${w.name} hat mir etwas geschenkt.`, 1); break; }
    case 'fund2': { const what = R.pick(['einen alten Schlüssel', 'eine Flaschenpost', 'eine glitzernde Murmel', 'eine vergilbte Karte', 'einen einzelnen roten Handschuh']); log(world, `🔎 ${w.name} findet unter einer Diele ${what}. Wozu der wohl gehört?`, 'ereignis'); remember(world, w, `Ich habe ${what} gefunden. Ein Rätsel!`, 2); break; }
  }
}

// ---------- Spieler-Interaktion ----------
export function pet(world, w) {
  emote(world, w, '💗'); if ((w.cd.pet || 0) > world.t) return; w.cd.pet = world.t + 1800;
  moodlet(world, w, 'pet', 'Wurde gestreichelt', has(w, 'grantler') ? 2 : 6, 4); if (w.asleep) return; say(world, w, R.pick(has(w, 'grantler') ? ['Hmpf. Na gut.', 'Nicht so fest!'] : ['Hihi!', 'Das kitzelt!', 'Oh, hallo da oben!', 'Mehr!']));
}
export function pickUp(world, w) {
  if (w.carry) { const fu = world.house.furn.find((f) => f.id === w.carry); if (fu) fu.carriedBy = null; w.carry = null; }
  if (w.act?.type === 'plaudern') { const b = byId(world, w.act.partner); if (b) { b.act = null; b.talking = false; } }
  w.held = true; w.act = null; w.path = []; w.moving = false; w.asleep = false; w.pose = 'stand'; w.dy = 0; w.behind = false; w.talking = false; w.prop = null; w.sitRead = false;
  say(world, w, R.pick(has(w, 'angsthase') ? ['Aaah! Lass mich runter!', 'Hilfe!'] : has(w, 'abenteurer') ? ['Juhuu, ich fliege!', 'Höher!'] : ['Huch!', 'Hey!', 'Was passiert hier?!']));
}
export function drop(world, w, x, y) {
  let f = 0, bd = 1e9; for (let i = 0; i < 3; i++) { const d = Math.abs(FLOOR_Y[i] - 40 - y) + (x < WALK[i][0] - 60 || x > WALK[i][1] + 60 ? 400 : 0); if (d < bd) { bd = d; f = i; } }
  w.held = false; w.pos = { f, x: clamp(x, WALK[f][0], WALK[f][1]), y: FLOOR_Y[f] };
  if (has(w, 'angsthase')) moodlet(world, w, 'flug', 'Wurde hochgehoben', -4, 2); else if (has(w, 'abenteurer')) moodlet(world, w, 'flug', 'Ist geflogen!', 4, 2);
}

const VERBS = [[/schlaf|bett|müde/, 'schlafen'], [/iss|ess|futter|mampf/, 'essen'], [/koch/, 'kochen'], [/tanz/, 'tanzen'], [/lies|les|buch/, 'lesen'], [/bau/, 'bauen'], [/bastel|werk|erfind/, 'basteln'], [/musik|sing|laute|spiel.*lied/, 'musizieren'], [/gart|gärt|ernt|beet/, 'gaertnern'], [/gie[sß]/, 'giessen'], [/bad/, 'baden'], [/mal/, 'malen'], [/stern|teleskop/, 'sterne'], [/räum|möbel|umstell/, 'umraeumen'], [/putz|sauber/, 'putzen'], [/feier|party|fest/, 'feiern'], [/spazier|raus|drau[sß]en/, 'spazieren'], [/red|plauder|sprich|unterhalt/, 'plaudern'], [/kamin|feuer|wärm/, 'kamin'], [/fenster|schau/, 'fenster']];
// Einfache Befehlserkennung ohne KI. Gibt Text fuer die Rueckmeldung zurueck.
export function command(world, text) {
  const low = text.toLowerCase(); const named = world.wichtls.filter((w) => low.includes(w.name.toLowerCase())); const targets = named.length ? named : world.wichtls;
  const v = VERBS.find(([re]) => re.test(low)); if (!v) return null;
  if (v[1] === 'feiern') { startParty(world, 1); return 'Die Wichtls feiern!'; }
  let n = 0;
  for (const w of targets) {
    if (w.asleep && v[1] !== 'schlafen' && !named.length) continue;
    if (has(w, 'dickkopf') && R.chance(0.4)) { say(world, w, R.pick(['Nö.', 'Keine Lust.', 'Mach doch selber!'])); continue; }
    if (v[1] === 'bauen' && !w.plan) w.plan = { build: R.pick(['hocker', 'pilzlampe', 'pflanze', 'schaukelstuhl', 'kiste']) };
    const opts = v[1] === 'plaudern' && named.length === 2 ? { with: named.find((x) => x !== w) } : {};
    if (w.act?.type === 'plaudern') continue;
    if (w.carry) continue;
    w.asleep = false; w.act = null; w.pose = 'stand'; w.dy = 0; w.behind = false; w.forced = { type: v[1], opts }; n++;
    say(world, w, R.pick(['Na gut!', 'Bin schon dabei!', 'Wird gemacht!', 'Okay!']));
    if (opts.with) break;
  }
  return n ? `${n} Wichtl${n > 1 ? 's' : ''} ${n > 1 ? 'hören' : 'hört'} auf dich.` : 'Niemand hört zu.';
}

// ---------- Texte ----------
export function actText(world, w) {
  if (w.held) return ACT_LABEL.getragen; const a = w.act; if (!a) return ACT_LABEL.idle;
  if (a.phase === 'go' && a.type !== 'umraeumen') return a.type === 'plaudern' ? `will mit ${byId(world, a.partner)?.name || '…'} reden` : `ist unterwegs (${ACT_LABEL[a.type] || a.type})`;
  if (a.type === 'plaudern') return `plaudert mit ${byId(world, a.partner)?.name || '…'}`;
  if (a.type === 'lesen' && a.data.book) return `liest ${a.data.book}`;
  if (a.type === 'wandern') return 'schlendert durchs Haus';
  return ACT_LABEL[a.type] || a.type;
}
export function autoSummary(world, w) {
  const st = stageOf(world, w), age = Math.floor(ageOf(world, w));
  const top = w.memories.slice().sort((a, b) => b.imp - a.imp || b.t - a.t).slice(0, 5).sort((a, b) => a.t - b.t).map((m) => m.text);
  const friends = world.wichtls.filter((o) => o !== w && rel(w, o).v > 40).map((o) => o.name), foes = world.wichtls.filter((o) => o !== w && rel(w, o).v < -25).map((o) => o.name);
  let s = `${w.name} (${age}, ${st === 'kind' ? 'Kind' : st === 'alt' ? 'alt' : 'erwachsen'}) ist ${w.traits.map((t) => TRAITS[t]?.name || t).join(', ')}.`;
  if (w.partner) s += ` Liebt ${byId(world, w.partner)?.name}.`; if (friends.length) s += ` Mag ${friends.join(', ')}.`; if (foes.length) s += ` Hat Ärger mit ${foes.join(', ')}.`;
  if (top.length) s += ' Wichtige Erinnerungen: ' + top.join(' ');
  return s;
}
export function worldBrief(world) {
  return `Wetter: ${WEATHER_NAMES[world.weather]}. Vorräte: ${world.vorrat}, fertige Mahlzeiten: ${world.meals}. Bewohner: ${world.wichtls.length}.`;
}

// ---------- Speichern / Nachholen ----------
export function serialize(world) {
  const skip = new Set(['onLog', 'onHouse', 'onPop', 'quiet']);
  return JSON.stringify(world, (k, v) => (skip.has(k) || k === 'bubble' || k === 'emo' ? undefined : v));
}
export function deserialize(json) {
  const world = JSON.parse(json); if (world.v !== 2) throw new Error('alte Version');
  for (const w of world.wichtls) { w.held = false; w.talking = false; if (w.act?.type === 'plaudern' || w.act?.type === 'umraeumen' || w.act?.type === 'feiern') { w.act = null; w.pose = 'stand'; w.dy = 0; w.behind = false; } w.carry = null; w.pos.y = FLOOR_Y[w.pos.f]; if (w.act?.phase === 'go') { w.act = null; w.path = []; } }
  for (const fu of world.house.furn) fu.carriedBy = null;
  return world;
}
// Simuliert verpasste Zeit im Schnelldurchlauf und liefert die neuen Chronik-Eintraege
export function catchUp(world, seconds) {
  const max = 30 * 86400; seconds = Math.min(seconds, max); const from = world.chron.length, dt = seconds > 3 * 86400 ? 20 : 8;
  world.quiet = true; const cbs = [world.onLog, world.onHouse, world.onPop]; world.onLog = world.onHouse = world.onPop = null;
  for (let s = 0; s < seconds; s += dt) step(world, dt);
  world.quiet = false; [world.onLog, world.onHouse, world.onPop] = cbs;
  return world.chron.slice(from);
}
