// State, saving and scoring. Scoring rules match the original Wildlife Tally exactly.
const STORAGE_KEY = 'wildlife-tally-illustrated-v1';
const ORIGINAL_KEY = 'wildlife-tally-app-v2';   // the original app's journals: read for import, never written
let appState = { trips: {}, nextJournalNum: 1 };

function loadAppState() {
  try {
    const p = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (p && typeof p === 'object') appState = Object.assign({ trips: {}, nextJournalNum: 1 }, p);
  } catch (e) { console.warn('Could not read saved journals', e); }
}
let saveWarned = false;
function saveAppState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appState)); }
  catch (e) { if (!saveWarned) { saveWarned = true; toast('This browser is blocking storage, so journals will not be kept after you close the page.'); } }
}
function originalTrips() {
  try {
    const p = JSON.parse(localStorage.getItem(ORIGINAL_KEY));
    return Object.values((p && p.trips) || {}).filter(t => t && t.id && Array.isArray(t.sightings) && !appState.trips[t.id]);
  } catch (e) { return []; }
}
function importOriginal() {
  const list = originalTrips();
  list.forEach(t => { appState.trips[t.id] = deepClone(t); appState.nextJournalNum = Math.max(appState.nextJournalNum, (t.journalNum || 0) + 1); });
  saveAppState();
  return list.length;
}

const newId = prefix => prefix + '-' + Math.random().toString(36).slice(2, 9);
const deepClone = o => JSON.parse(JSON.stringify(o));
const esc = s => (s == null ? '' : s).toString().replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isoOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const todayISO = () => isoOf(new Date());
function addDays(iso, n) { const [y, m, d] = iso.split('-').map(Number); return isoOf(new Date(y, m - 1, d + n)); }
function dateShort(iso) { const [y, m, d] = iso.split('-').map(Number); return `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(y, m - 1, d).getDay()]} ${m}/${d}`; }
function dateRange(dates) {
  if (!dates.length) return '';
  if (dates.length === 1) return dateShort(dates[0]);
  const [y1, m1, d1] = dates[0].split('-').map(Number), [y2, m2, d2] = dates[dates.length - 1].split('-').map(Number);
  return y1 === y2 && m1 === m2 ? `${m1}/${d1}–${d2}, ${y1}` : `${m1}/${d1} – ${m2}/${d2}, ${y2}`;
}
function shuffle(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const byName = (a, b) => a.name.localeCompare(b.name);
const byPoints = (a, b) => b.points - a.points || byName(a, b);

const MODES = {
  team: { name: 'Team', line: 'Everyone together, chasing one goal.', how: 'Every sighting goes into one pot. Hit the point goal before the trip ends.', art: 'wolf' },
  open: { name: 'Every Animal', line: 'Head to head. Every animal counts for everyone.', how: 'Nobody picks anything. Whoever spots it gets the points, whatever it is.', art: 'elk' },
  fantasy: { name: 'Fantasy Team', line: 'Draft the whole park, then race.', how: 'Teams take turns drafting every animal. Anyone can log a sighting, and the points go to the team that owns it.', art: 'baldeagle' },
  versus: { name: 'Pick an Animal', line: 'One favorite each. Most points wins.', how: 'For a quick side game. Each player picks one animal and scores only when they find that one.', art: 'moose' }
};

const babyPts = a => a.points + 1;
// Predator sign scores in full. Nobody has to say which animals are predators: the park lists know theirs, and a typed-in name is matched here.
const PREDATORS = {};
Object.values(PARKS).forEach(p => p.animals.forEach(a => { PREDATORS[a.name.toLowerCase()] = !!a.predator; }));
const PREDATOR_WORDS = /\b(bears?|wol(f|ves)|coyotes?|fox(es)?|lions?|cougars?|pumas?|panthers?|bobcats?|lynx|jaguars?|ocelots?|wolverines?|badgers?|otters?|martens?|fishers?|minks?|weasels?|ermines?|stoats?|ferrets?|skunks?|raccoons?|ringtails?|eagles?|hawks?|falcons?|kestrels?|merlins?|ospreys?|owls?|kites?|orcas?|sharks?|snakes?|rattlesnakes?|alligators?|crocodiles?|gila monsters?)\b/;
const isPredator = name => { const n = name.trim().toLowerCase(); return n in PREDATORS ? PREDATORS[n] : PREDATOR_WORDS.test(n) && !/sea lion|sea otter|flying fox|prairie dog|antlion/.test(n); };
const signPts = a => a.predator ? a.points : Math.ceil(a.points / 2);   // scat and tracks
const tripModes = t => t.modes || { scat: false, tracks: false };
const anySign = t => { const m = tripModes(t); return !!(m.scat || m.tracks); };
function sightingPoints(trip, s) {
  const a = trip.animals.find(x => x.id === s.animalId);
  if (!a) return 0;
  if (s.form === 'scat' || s.form === 'tracks') return signPts(a);
  return (s.age === 'baby' ? babyPts(a) : a.points) + (s.trail ? 1 : 0);
}
const where = (t, f) => (t.sightings || []).filter(f);
const sumPts = (t, list) => list.reduce((n, s) => n + sightingPoints(t, s), 0);
const tripTotal = t => sumPts(t, t.sightings || []);
const dayTotal = (t, d) => sumPts(t, where(t, s => s.day === d));
function tally(t, list) {
  const c = { a: 0, b: 0, s: 0, t: 0, n: list.length, pts: 0 };
  list.forEach(x => { c[x.form === 'scat' ? 's' : x.form === 'tracks' ? 't' : x.age === 'baby' ? 'b' : 'a']++; c.pts += sightingPoints(t, x); });
  return c;
}
// One list of competitors for every competitive mode.
function sides(t) {
  const list = t.mode === 'fantasy'
    ? t.teams.map((tm, i) => ({ id: tm.id, name: tm.name, who: teamPlayers(t, tm), color: i, mine: s => t.animalOwners[s.animalId] === tm.id, animals: t.animals.filter(a => t.animalOwners[a.id] === tm.id) }))
    : t.mode === 'open' ? t.players.map((p, i) => { const own = where(t, s => s.playerId === p.id), ids = new Set(own.map(s => s.animalId)); return { id: p.id, name: p.name, who: own.length ? `${own.length} ${own.length === 1 ? 'find' : 'finds'}, ${ids.size} species` : 'No finds yet', color: i, mine: s => s.playerId === p.id, animals: t.animals.filter(a => ids.has(a.id)) }; })
    : t.players.map((p, i) => { const a = t.animals.find(x => x.id === p.teamAnimalId); return { id: p.id, name: p.name, who: a ? a.name : 'No animal', color: i, mine: s => s.playerId === p.id, animals: a ? [a] : [] }; });
  list.forEach(s => s.score = sumPts(t, where(t, s.mine)));
  return list;
}
const ranked = t => sides(t).sort((a, b) => b.score - a.score);
const teamPlayers = (t, tm) => tm.playerIds.map(id => (t.players.find(p => p.id === id) || {}).name).filter(Boolean).join(' & ');
const drafting = t => t.mode === 'fantasy' && !(t.draft && t.draft.complete);

function buildDraftSequence(teamIds, count) {
  const base = shuffle(teamIds), snake = teamIds.length >= 3, seq = [];   // snake for 3+, alternating for 2
  for (let round = 0; seq.length < count; round++)
    for (const t of (snake && round % 2 ? base.slice().reverse() : base)) if (seq.length < count) seq.push(t);
  return seq;
}
const undrafted = t => t.animals.filter(a => !(a.id in t.animalOwners)).sort(byPoints);
function draftPick(t, id) {
  const d = t.draft;
  if (d.complete || id in t.animalOwners) return;
  t.animalOwners[id] = d.sequence[d.pickIndex++];
  if (d.pickIndex >= d.sequence.length) d.complete = true;
  touch(t);
}
function draftUndo(t) {
  const d = t.draft, keys = Object.keys(t.animalOwners);
  if (!d.pickIndex || !keys.length) return;
  d.pickIndex--; d.complete = false;
  delete t.animalOwners[keys[keys.length - 1]];
  touch(t);
}
function draftAuto(t) { while (!t.draft.complete) { const r = undrafted(t); if (!r.length) t.draft.complete = true; else draftPick(t, r[0].id); } touch(t); }
function touch(t) { t.lastModified = Date.now(); saveAppState(); }

const speciesKey = a => SPECIES_BY_NAME[a.name] || Object.keys(SPECIES).find(k => SPECIES[k].n.toLowerCase() === (a.name || '').trim().toLowerCase()) || null;
const speciesOf = a => SPECIES[speciesKey(a)] || null;
