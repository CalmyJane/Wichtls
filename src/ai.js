// Optionale KI-Schicht (eigener API-Key, direkt aus dem Browser).
// Die Simulation laeuft ohne sie; mit ihr bekommen die Wichtls echte Gedanken, Absichten und kreative Entscheidungen.
import { clamp, hourOf, fmtTime, store } from './util.js';
import { FDEF, roomAt } from './house.js';
import { HATS } from './wdraw.js';
import { TRAITS, ROOM_NAMES, FURN_NAMES, WEATHER_NAMES } from './data.js';
import * as S from './sim.js';

const LS = 'wichtls.ai';
export const AI = {
  cfg: Object.assign({ on: false, provider: 'anthropic', key: '', model: 'claude-opus-5-5', base: 'https://api.openai.com/v1', every: 10 }, (() => { try { return JSON.parse(store.get(LS) || '{}'); } catch { return {}; } })()),
  busy: false, last: 0, status: 'aus', usage: { calls: 0, inp: 0, out: 0 }, awakened: false,
};
export function saveCfg() { store.set(LS, JSON.stringify(AI.cfg)); }
export const aiReady = () => AI.cfg.on && !!AI.cfg.key;

const ACTIONS = ['schlafen', 'essen', 'kochen', 'gaertnern', 'lesen', 'basteln', 'musizieren', 'tanzen', 'baden', 'malen', 'sterne', 'spazieren', 'putzen', 'kamin', 'fenster', 'schmollen', 'feiern'];
const BUILD = ['bett', 'hocker', 'sessel', 'schaukelstuhl', 'pflanze', 'pilzlampe', 'kiste', 'bild', 'fass', 'buecherregal', 'tisch', 'bank'];

const SYSTEM = `Du bist die Seele und der Erzähler von „Wichtls“, einer gemütlichen Lebenssimulation kleiner Wichtel in einem magischen Holzhaus. Die Simulation läuft von allein (Bedürfnisse, Wege, Alltagsaktionen). Du gibst den Wichtls in regelmäßigen Abständen echte Gedanken, Absichten und eine fortlaufende Geschichte.

Ton: warm, verschmitzt, liebevoll, manchmal melancholisch – wie ein Bilderbuch für Erwachsene. Keine Gewalt. Jeder Wichtl hat eine eigene Stimme, passend zu Eigenschaften, Alter und Vorgeschichte. Bleib konsistent mit Zusammenfassungen und Erinnerungen; knüpfe an Vergangenes an, lass Dinge wachsen (Freundschaften, Rivalitäten, Liebe, Lebensentscheidungen, Projekte).

Antworte AUSSCHLIESSLICH mit einem JSON-Objekt (kein Markdown, kein Text davor oder danach). Alle Felder sind optional – nutze nur, was gerade zur Geschichte passt, und übertreibe nicht (meist 1–3 Wichtls mit Änderungen, nicht alle Felder auf einmal):
{
 "wichtls": [{
   "id": "…",
   "gedanke": "kurzer innerer Gedanke in Ich-Form (max 14 Wörter)",
   "sagt": "ein Satz, den der Wichtl jetzt laut sagt (max 16 Wörter)",
   "aktion": "eine von: ${ACTIONS.join(', ')}",
   "erinnerung": "neue wichtige Erinnerung in Ich-Form (nur bei echten Wendepunkten)",
   "zusammenfassung": "aktualisierte Kurzbiografie in dritter Person, max 70 Wörter, enthält das Wichtigste aus dem bisherigen Leben",
   "wunsch": "neuer Lebenstraum, als Infinitivsatz ('… zu …')",
   "eigenschaft_neu": "eine Eigenschafts-ID", "eigenschaft_weg": "eine Eigenschafts-ID",
   "aussehen": { "hut": "eine von: ${HATS.join(', ')}", "hutfarbe": [h,s,l], "kleidung": [h,s,l], "schal": [h,s,l], "haare": [h,s,l], "frisur": 0 },
   "bauen": { "art": "eine von: ${BUILD.join(', ')}", "name": "fantasievoller Name des Stücks", "farbton": 0, "raum": "Raum-ID" },
   "umstellen": { "moebel": "Möbel-ID", "raum": "Raum-ID" }
 }],
 "beziehungen": [{ "a": "id", "b": "id", "delta": -20, "paar": true, "grund": "kurz" }],
 "gespraech": { "a": "id", "b": "id", "zeilen": [{ "wer": "a", "text": "…" }, { "wer": "b", "text": "…" }], "delta": 5, "kern": "ein Satz, worum es ging" },
 "ereignis": "ein Satz für die Chronik, falls etwas Erzählenswertes geschieht",
 "antwort": "kurze Antwort an den Menschen, nur wenn er etwas gesagt hat"
}
Regeln: Farben als HSL [0-360, 0-100, 0-100]. "delta" zwischen -20 und 20. "paar": true nur bei erwachsenen, nicht verwandten Wichtls mit guter Beziehung; false trennt ein Paar. Gespräche: 3–6 Zeilen, jede max 16 Wörter. Verwende nur IDs aus dem Zustand. Schlafende Wichtls sagen nichts und bekommen keine Aktion. Sprache: Deutsch.`;

function stateFor(world, extra) {
  const h = world.house;
  const ws = world.wichtls.map((w) => ({
    id: w.id, name: w.name, alter: Math.floor(S.ageOf(world, w)), phase: S.stageOf(world, w),
    eigenschaften: w.traits, stimmung: Math.round(w.mood), beduerfnisse: Object.fromEntries(Object.entries(w.needs).map(([k, v]) => [k, Math.round(v)])),
    gefuehle: w.moodlets.map((m) => m.text), tut_gerade: S.actText(world, w), schlaeft: !!w.asleep, ort: ROOM_NAMES[roomAt(h, w.pos.f, w.pos.x).type],
    partner: w.partner || undefined, eltern: w.parents.length ? w.parents : undefined, traum: w.wish,
    hut: w.look.hat, plan: w.plan?.build,
    biografie: w.summary || w.backstory,
    letzte_erinnerungen: w.memories.slice(-6).map((m) => m.text),
    beziehungen: Object.fromEntries(world.wichtls.filter((o) => o !== w).map((o) => [o.id, Math.round(S.rel(w, o).v)])),
  }));
  return {
    zeit: fmtTime(world.t), wetter: WEATHER_NAMES[world.weather], vorraete: world.vorrat, mahlzeiten: world.meals,
    raeume: h.rooms.map((r) => ({ id: r.id, art: ROOM_NAMES[r.type], etage: r.f })),
    moebel: h.furn.filter((f) => FDEF[f.kind].movable).map((f) => ({ id: f.id, art: FURN_NAMES[f.kind], name: f.name, raum: roomAt(h, f.f, f.x).id })),
    eigenschaften_katalog: Object.fromEntries(Object.entries(TRAITS).map(([k, v]) => [k, v.name])),
    verstorben: world.departed.slice(-4).map((d) => `${d.name} (${d.age})`),
    chronik: world.chron.slice(-12).map((c) => c.text),
    wichtls: ws, ...extra,
  };
}

async function callLLM(system, user) {
  const c = AI.cfg;
  if (c.provider === 'anthropic') {
    const headers = { 'content-type': 'application/json', 'x-api-key': c.key, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' };
    const base = { model: c.model, max_tokens: 6000, system, messages: [{ role: 'user', content: user }] };
    // Erst mit sparsamem Denk-Aufwand und Refusal-Fallback; lehnt das Modell diese Parameter ab, schlicht wiederholen.
    const rich = { ...base, output_config: { effort: 'low' } }; const h2 = { ...headers };
    if (/opus-5|sonnet-5-5|fable/.test(c.model)) { rich.fallbacks = 'default'; h2['anthropic-beta'] = 'server-side-fallback-2026-07-01'; }
    let res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: h2, body: JSON.stringify(rich) });
    if (res.status === 400) res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers, body: JSON.stringify(base) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(res.status === 401 ? 'API-Key ungültig' : res.status === 429 ? 'Rate-Limit erreicht' : j.error?.message || 'HTTP ' + res.status);
    AI.usage.inp += j.usage?.input_tokens || 0; AI.usage.out += j.usage?.output_tokens || 0;
    if (j.stop_reason === 'refusal') throw new Error('Das Modell hat abgelehnt');
    if (j.stop_reason === 'max_tokens') throw new Error('Antwort zu lang');
    return (j.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
  }
  const res = await fetch(c.base.replace(/\/$/, '') + '/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + c.key }, body: JSON.stringify({ model: c.model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }], response_format: { type: 'json_object' } }) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(res.status === 401 ? 'API-Key ungültig' : j.error?.message || 'HTTP ' + res.status);
  AI.usage.inp += j.usage?.prompt_tokens || 0; AI.usage.out += j.usage?.completion_tokens || 0;
  return j.choices?.[0]?.message?.content || '';
}

function parseJSON(text) { const a = text.indexOf('{'), b = text.lastIndexOf('}'); if (a < 0 || b <= a) throw new Error('Keine JSON-Antwort'); return JSON.parse(text.slice(a, b + 1)); }
const isHSL = (c) => Array.isArray(c) && c.length === 3 && c.every((v) => typeof v === 'number');
const hslFix = (c) => [((c[0] % 360) + 360) % 360, clamp(c[1], 5, 90), clamp(c[2], 18, 88)];
const txt = (s, n = 220) => (typeof s === 'string' && s.trim() ? s.trim().slice(0, n) : null);

// Wendet die Entscheidungen der KI auf die Welt an (alles wird validiert).
export function apply(world, d) {
  const W = (id) => world.wichtls.find((w) => w.id === id || w.name === id); let changed = 0;
  for (const e of Array.isArray(d.wichtls) ? d.wichtls : []) {
    const w = W(e.id); if (!w) continue; changed++;
    const t = txt(e.gedanke, 140); if (t) { w.aiThought = w.thought = t; w.aiThoughtUntil = world.t + 3600; if (!w.asleep) S.say(world, w, t, 'think'); }
    const s = txt(e.sagt, 160); if (s && !w.asleep) setTimeout(() => S.say(world, w, s), t ? 4200 : 0);
    const m = txt(e.erinnerung); if (m) S.remember(world, w, m, 3);
    const z = txt(e.zusammenfassung, 700); if (z) w.summary = z;
    const wu = txt(e.wunsch, 160); if (wu) { w.wish = wu; S.remember(world, w, `Ich habe einen neuen Traum: ${wu}.`, 3); }
    if (TRAITS[e.eigenschaft_neu] && !w.traits.includes(e.eigenschaft_neu) && w.traits.length < 5) { w.traits.push(e.eigenschaft_neu); S.log(world, `🌀 ${w.name} entdeckt eine neue Seite an sich: ${TRAITS[e.eigenschaft_neu].name}.`, 'leben'); }
    if (w.traits.includes(e.eigenschaft_weg) && w.traits.length > 1) { w.traits.splice(w.traits.indexOf(e.eigenschaft_weg), 1); S.log(world, `🌀 ${w.name} ist nicht mehr ${TRAITS[e.eigenschaft_weg].name}.`, 'leben'); }
    const L = e.aussehen;
    if (L && typeof L === 'object') {
      let ch = false;
      if (HATS.includes(L.hut) && L.hut !== w.look.hat) { w.look.hat = L.hut; ch = true; }
      for (const [k, to] of [['hutfarbe', 'hatCol'], ['kleidung', 'outfit'], ['schal', 'accent'], ['haare', 'hair']]) if (isHSL(L[k])) { w.look[to] = hslFix(L[k]); ch = true; }
      if (Number.isInteger(L.frisur) && L.frisur >= 0 && L.frisur < 5) { w.look.hairStyle = L.frisur; ch = true; }
      if (ch) { S.log(world, `👗 ${w.name} hat sich ein neues Aussehen zugelegt.`, 'leben'); S.emote(world, w, '✨'); world.onPop?.(); }
    }
    if (e.bauen && BUILD.includes(e.bauen.art) && S.stageOf(world, w) !== 'kind') { w.plan = { build: e.bauen.art, name: txt(e.bauen.name, 40), hue: typeof e.bauen.farbton === 'number' ? e.bauen.farbton : undefined, roomId: e.bauen.raum }; S.log(world, `💡 ${w.name} nimmt sich vor, ${w.plan.name ? '„' + w.plan.name + '“' : FURN_NAMES[e.bauen.art]} zu bauen.`, 'ereignis'); }
    if (!w.asleep && !w.held && w.act?.type !== 'plaudern' && !w.carry) {
      if (e.umstellen && world.house.furn.some((f) => f.id === e.umstellen.moebel)) { w.forced = { type: 'umraeumen', opts: { furnId: e.umstellen.moebel, roomId: e.umstellen.raum } }; w.act = null; reset(w); }
      else if (ACTIONS.includes(e.aktion)) { if (e.aktion === 'feiern') S.startParty(world, 1); else { w.forced = { type: e.aktion }; w.act = null; reset(w); } }
    }
  }
  for (const r of Array.isArray(d.beziehungen) ? d.beziehungen : []) {
    const a = W(r.a), b = W(r.b); if (!a || !b || a === b) continue;
    const dl = clamp(Number(r.delta) || 0, -20, 20); S.rel(a, b).v = clamp(S.rel(a, b).v + dl, -100, 100); S.rel(b, a).v = clamp(S.rel(b, a).v + dl * 0.8, -100, 100);
    const fam = a.parents.includes(b.id) || b.parents.includes(a.id), adult = S.stageOf(world, a) !== 'kind' && S.stageOf(world, b) !== 'kind';
    if (r.paar === true && adult && !fam && !a.partner && !b.partner) S.couple(world, a, b);
    if (r.paar === false && a.partner === b.id) { a.partner = b.partner = null; S.log(world, `💔 ${a.name} und ${b.name} haben sich getrennt.`, 'liebe'); S.remember(world, a, `${b.name} und ich haben uns getrennt.`, 5); S.remember(world, b, `${a.name} und ich haben uns getrennt.`, 5); S.moodlet(world, a, 'trennung', 'Trennung', -14, 48); S.moodlet(world, b, 'trennung', 'Trennung', -14, 48); }
  }
  const g = d.gespraech;
  if (g && Array.isArray(g.zeilen)) {
    const a = W(g.a), b = W(g.b); const lines = g.zeilen.map((l) => ({ who: l.wer === 'b' ? 'b' : 'a', text: txt(l.text, 170) })).filter((l) => l.text).slice(0, 7);
    if (a && b && a !== b && lines.length && !a.asleep && !b.asleep && !a.held && !b.held && a.act?.type !== 'plaudern' && b.act?.type !== 'plaudern' && !a.carry) { a.act = null; reset(a); a.forced = { type: 'plaudern', opts: { with: b, script: lines, delta: clamp(Number(g.delta) || 3, -20, 20), gist: txt(g.kern, 200) } }; }
  }
  const ev = txt(d.ereignis, 240); if (ev) S.log(world, '✨ ' + ev, 'ki');
  return { changed, answer: txt(d.antwort, 300) };
}
function reset(w) { w.pose = 'stand'; w.dy = 0; w.behind = false; w.prop = null; w.sitRead = false; w.path = []; }

// Ein "Denk-Schritt": schickt eine knappe Zusammenfassung der Welt und wendet die Antwort an.
export async function think(world, o = {}) {
  if (!aiReady() || AI.busy) return null;
  AI.busy = true; AI.status = 'denkt nach…'; AI.onStatus?.();
  try {
    const extra = {};
    if (o.command) extra.mensch_sagt = o.command;
    if (o.awaken) extra.auftrag = 'Die KI wurde gerade eingeschaltet. Schreibe für JEDEN Wichtl eine lebendige "zusammenfassung" (auf Basis von Biografie, Eigenschaften, Erinnerungen und Beziehungen), dazu "gedanke" und – wenn es passt – einen neuen "wunsch". Lass außerdem ein erstes Gespräch stattfinden.';
    const text = await callLLM(SYSTEM, 'Aktueller Zustand der Welt:\n' + JSON.stringify(stateFor(world, extra)) + '\n\nWas geschieht als Nächstes in den Köpfen und Herzen der Wichtls? Antworte nur mit dem JSON-Objekt.');
    const res = apply(world, parseJSON(text));
    AI.usage.calls++; AI.last = Date.now(); AI.status = `aktiv · ${AI.usage.calls} Aufrufe · ${AI.usage.inp + AI.usage.out} Tokens`;
    if (o.awaken) { AI.awakened = true; S.log(world, '✨ Die Wichtls erwachen: Ihre Gedanken gehören jetzt ihnen selbst.', 'ki'); }
    return res;
  } catch (e) { AI.status = 'Fehler: ' + e.message; AI.last = Date.now(); return { error: e.message }; }
  finally { AI.busy = false; AI.onStatus?.(); }
}

// Regelmaessig aufrufen (aus der Hauptschleife)
export function tick(world) {
  if (!aiReady() || AI.busy || document.hidden || !AI.cfg.every) return;
  if (!world.aiAwake) { world.aiAwake = true; think(world, { awaken: true }); return; }
  if (Date.now() - AI.last > AI.cfg.every * 60000 && world.wichtls.some((w) => !w.asleep)) think(world);
}
