// Screens: home, new journal, trip (log / totals / summary), draft. Everything renders from state.
const $ = s => document.querySelector(s);
const UI_KEY = 'wildlife-tally-illustrated-ui';
const ui = { guide: { q: '', park: '', cls: '', hab: '' }, finder: { type: '', size: 3, park: '' }, form: null, step: 0, tab: 'log', day: 0, trip: null, sort: 'points', q: '', log: { form: 'seen', age: 'adult', trail: false, qty: 1 } };
try { Object.assign(ui, JSON.parse(sessionStorage.getItem(UI_KEY)) || {}); } catch (e) { /* first visit, or storage blocked */ }
ui.q = '';
const saveUI = () => { try { sessionStorage.setItem(UI_KEY, JSON.stringify(ui)); } catch (e) { /* fine without it */ } };
const route = () => { try { return decodeURIComponent(location.hash.slice(1)) || 'home'; } catch (e) { return 'home'; } };   // a damaged link opens the home page
const go = h => { location.hash = h; };
const scrolls = {};
let shown = null;
const curTrip = () => appState.trips[ui.trip];
const pts = n => `${n} ${n === 1 ? 'pt' : 'pts'}`;
const tier = p => p >= 12 ? 't3' : p >= 6 ? 't2' : 't1';
const badge = (p, extra = '') => `<span class="badge ${tier(p)} ${extra}">${p}<small>pts</small></span>`;
const animalImg = (a, cls) => plate(speciesOf(a), cls);

function render() {
  const r = route(), moved = r !== shown;
  if (moved && shown) scrolls[shown] = window.scrollY;
  let html, nav = 'home';
  if (r === 'new') html = newView();
  else if (r === 'guide') { html = guideView(ui.guide); nav = 'guide'; }
  else if (FINDERS[r]) { html = finderView(ui.finder, r); nav = r; }
  else if (r === 'credits') { html = creditsView(); nav = 'guide'; }
  else if (r.startsWith('sp-')) { const t = curTrip(); html = speciesView(r.slice(3), ui.from === 'trip' && t ? t.parkId : ui.from === 'finder' ? finderPark(ui.finder) : ui.guide.park); nav = 'guide'; }
  else if (r.startsWith('shot-') && findShot(r)) { const x = findShot(r); ui.trip = x.t.id; html = shotView(x); }
  else if (r.startsWith('trip-') && appState.trips[r]) {
    if (ui.trip !== r) { ui.who = null; const t = appState.trips[r], i = t.days.findIndex(d => d.date === todayISO()); Object.assign(ui, { trip: r, today: todayISO(), tab: 'log', day: Math.max(0, i), q: '', log: { form: 'seen', age: 'adult', trail: false, qty: 1 } }); }
    rollDay(curTrip());
    if (moved && PARKS[curTrip().parkId]) ui.finder.park = curTrip().parkId;   // the finders follow the open journal
    html = tripView(curTrip());
  } else html = homeView();
  $('#app').innerHTML = html;
  if (!r.startsWith('sp-')) ui.from = /^(trip|shot)-/.test(r) ? 'trip' : FINDERS[r] ? 'finder' : '';
  $('#nav').innerHTML = [['home', 'Journals', 'dog'], ['tracks', 'Track finder', 'cat'], ['scat', 'Scat finder', 'scat'], ['guide', 'Field Guide', 'hoof']].map(([h, n, g]) => `<a href="#${h}" ${nav === h ? 'aria-current="page"' : ''}>${g === 'scat' ? SCAT_ICON : glyph(g)}<span>${n}</span></a>`).join('');
  if (moved) { closeSheet(); window.scrollTo(0, r === 'new' || /^(sp|shot)-/.test(r) ? 0 : scrolls[r] || 0); }
  shown = r;
  fillPhotos();
  saveUI();
}

// Left open overnight: move to the new day once, without fighting a day the person picked.
function rollDay(t) {
  if (ui.today === todayISO()) return;
  ui.today = todayISO();
  const i = t.days.findIndex(d => d.date === ui.today);
  if (i >= 0) ui.day = i;
}

/* ---------- home ---------- */
let offline = null;   // { offline: files saved, total }, from the service worker
function offlineText() {
  if (!offline) return '';
  if (offline.offline >= offline.total) return 'Ready for offline use.';
  return navigator.onLine ? `Saving for offline use: ${Math.floor(offline.offline / offline.total * 100)}%. Keep the app open.` : 'Not fully saved for offline use yet. Open it once with signal.';
}
function status(t) {
  if (t.mode === 'team') { const n = tripTotal(t); return n >= t.goal ? `${pts(n)}, goal reached` : n ? `${pts(n)}, ${t.goal - n} to go` : `${pts(t.goal)} to reach the goal`; }
  if (drafting(t)) return `Draft: pick ${t.draft.pickIndex + 1} of ${t.draft.sequence.length}`;
  const [a, b] = ranked(t);
  return !a || !a.score ? 'No points yet' : b && b.score === a.score ? `Tied at ${pts(a.score)}` : `${esc(a.name)} leads with ${pts(a.score)}`;
}
function homeView() {
  const trips = Object.values(appState.trips).sort((a, b) => b.lastModified - a.lastModified), old = originalTrips();
  return `<header class="hero home">${SCENE('yellowstone-teton')}<div class="hero-text"><h1>Wildlife Tally</h1><p>The illustrated field journal</p></div></header>
  <div class="wrap">
    <a class="btn big" href="#new">Start a new journal</a>
    <p id="offline" class="hint" role="status">${offlineText()}</p>
    ${old.length ? `<div class="note"><p>Found ${old.length} ${old.length === 1 ? 'journal' : 'journals'} from the original Wildlife Tally on this device.</p><button class="btn alt" data-act="import">Copy ${old.length === 1 ? 'it' : 'them'} here</button><small>The original keeps its own copy.</small></div>` : ''}
    ${trips.length ? `<h2>Your journals</h2><div class="posters">${trips.map(t => `<a class="poster" href="#${t.id}">${SCENE(t.parkId)}<span class="no">№ ${String(t.journalNum).padStart(2, '0')}</span><span class="pcap"><b>${esc(t.park)}</b><span>${esc(dateRange(t.days.map(d => d.date)))} · ${MODES[t.mode].name}</span><span>${esc(t.players.map(p => p.name).join(', '))}</span><strong>${status(t)}</strong>${t.mode === 'team' ? `<i class="bar"><i style="width:${Math.min(100, tripTotal(t) / t.goal * 100)}%"></i></i>` : ''}</span></a>`).join('')}</div>`
      : `<h2>Four ways to play</h2><div class="modes intro">${modeCards()}</div><h2>Extra ways to score</h2>${signCards()}`}
  </div>`;
}
const modeCards = sel => Object.entries(MODES).map(([k, m]) => { const inner = `<span class="mart">${plate(SPECIES[m.art], '', true)}</span><span class="mtxt"><b>${m.name}</b><strong>${m.line}</strong><span>${m.how}</span></span>`; return sel === undefined ? `<div class="mode">${inner}</div>` : `<button class="mode" data-act="mode" data-v="${k}" aria-pressed="${sel === k}">${inner}</button>`; }).join('');
const SCAT_ART = '<svg viewBox="0 0 80 60" aria-hidden="true"><ellipse cx="40" cy="50" rx="34" ry="6" fill="#3d2817" opacity=".25"/><g fill="#6b3f1d"><path d="M12 46q-4-12 12-13h26q18 0 18 10 0 8-14 8H22q-8 0-10-5z"/><path d="M22 34q-2-12 12-12h14q14 0 12 9-2 7-12 7H32q-9 0-10-4z" fill="#7d4c26"/><path d="M34 22q0-12 14-14-3 5 2 9 4 8-8 9-8 0-8-4z" fill="#8f5a30"/></g></svg>';
const SCAT_ICON = '<svg class="glyph" viewBox="0 0 80 62" aria-hidden="true" fill="currentColor"><path d="M12 58q-10-2-8-12t14-10h44q14 0 14 11t-12 11z"/><path d="M22 33q-8-2-6-10t12-8h24q12 0 12 9t-10 9z"/><path d="M32 12q-2-8 12-12-2 5 3 7 5 5-3 5z"/></svg>';
const signCards = m => `<div class="signmodes">${[['scat', 'Scat Mode', SCAT_ART, 'Predator scat scores full points. Everything else scores half, rounded up.'], ['tracks', 'Tracks Mode', glyph('bear'), 'Same deal for a good clear track. Predators full, the rest half.']].map(([k, n, art, txt]) => { const inner = `<span class="sart">${art}</span><b>${n}</b><span>${txt}</span>`; return m ? `<button data-act="sign" data-v="${k}" aria-pressed="${!!m[k]}">${inner}<em>${m[k] ? 'On' : 'Off'}</em></button>` : `<div>${inner}</div>`; }).join('')}</div>`;

/* ---------- new journal ---------- */
function freshForm() {
  const parkId = DEFAULT_PARK, animals = deepClone(PARKS[parkId].animals);
  return { parkId, mode: 'team', startDate: todayISO(), days: 3, goal: suggestedGoal(parkId, 3), goalEdited: false, players: [{ id: newId('p'), name: '', teamAnimalId: animals[0].id, teamId: 't0' }], animals, modes: { scat: false, tracks: false }, teams: [{ id: 't0', name: 'Team 1' }, { id: 't1', name: 'Team 2' }] };
}
const STEPS = ['Park', 'Game', 'Crew', 'Rules'];
const stepper = (id, v, label) => `<div class="stepper"><button data-act="${id}" data-v="-1" aria-label="Fewer ${label}">−</button><output>${v}</output><button data-act="${id}" data-v="1" aria-label="More ${label}">+</button></div>`;
const pname = (p, i) => p.name.trim() || `Player ${i + 1}`;
function newView() {
  const f = ui.form || (ui.form = freshForm()), s = ui.step;
  const body = [
    () => `<h1 class="page">Where are you headed?</h1><div class="parks">${PARK_LIST.map(p => `<button class="parkcard" data-act="park" data-v="${p.id}" aria-pressed="${f.parkId === p.id}">${SCENE(p.id, true)}<span><b>${esc(p.name)}</b><small>${esc(p.region)}</small></span></button>`).join('')}</div>`,
    () => `<h1 class="page">Pick your game</h1><div class="modes">${modeCards(f.mode)}</div>`,
    () => `<h1 class="page">Who’s coming, and when?</h1>
      <div class="two"><label class="fld"><span>First day</span><input id="fdate" type="date" value="${f.startDate}"></label><div class="fld"><span>Days</span>${stepper('days', f.days, 'days')}</div></div>
      <p class="dates">${Array.from({ length: f.days }, (_, i) => `<span>${dateShort(addDays(f.startDate, i))}</span>`).join('')}</p>
      <h2>Players</h2><div class="players">${f.players.map((p, i) => `<div class="prow"><input id="pl-${p.id}" data-player="${p.id}" type="text" maxlength="24" aria-label="Player ${i + 1} name" placeholder="Player ${i + 1}" value="${esc(p.name)}">${f.players.length > 1 ? `<button class="x" data-act="rmplayer" data-v="${p.id}" aria-label="Remove player ${i + 1}">×</button>` : ''}</div>`).join('')}</div>
      ${f.players.length < 6 ? '<button class="btn alt" data-act="addplayer">Add a player</button>' : '<p class="fine">Six players is the limit.</p>'}
      ${f.mode === 'team' ? `<h2>Team goal</h2><div class="two"><label class="fld"><span>Points to reach</span><input id="fgoal" type="number" inputmode="numeric" min="1" value="${f.goal}"></label><p class="hint">${f.goalEdited ? `Our suggestion was ${suggestedGoal(f.parkId, f.days)}.` : `Suggested for ${f.days} ${f.days === 1 ? 'day' : 'days'} in this park.`}</p></div>` : ''}
      ${f.mode === 'versus' ? `<h2>Pick your animals</h2><div class="picks">${f.players.map((p, i) => { const a = f.animals.find(x => x.id === p.teamAnimalId) || f.animals[0]; return `<button class="pickcard" data-act="choose" data-v="${p.id}">${a ? animalImg(a) : ''}<span><small data-pn="${p.id}">${esc(pname(p, i))}</small><b>${a ? esc(a.name) : 'Choose'}</b><i>${a ? `${a.points} adult, ${babyPts(a)} baby` : ''}</i></span></button>`; }).join('')}</div>` : ''}
      ${f.mode === 'fantasy' ? `<h2>Teams</h2>${stepper('teams', f.teams.length, 'teams')}<p class="hint">Up to one team per player.</p><div class="players">${f.teams.map((t, i) => `<div class="prow"><i class="dot c${i}"></i><input id="tm-${t.id}" data-team="${t.id}" type="text" maxlength="24" aria-label="Team ${i + 1} name" placeholder="Team ${i + 1}" value="${esc(t.name)}"></div>`).join('')}</div>
        <h2>Who’s on which team</h2>${f.players.map((p, i) => `<div class="assign"><b data-pn="${p.id}">${esc(pname(p, i))}</b><div>${f.teams.map((t, j) => `<button class="chip c${j}" data-act="assign" data-v="${p.id}|${t.id}" data-tn="${t.id}" aria-pressed="${p.teamId === t.id}">${esc(t.name || 'Team ' + (j + 1))}</button>`).join('')}</div></div>`).join('')}` : ''}`,
    () => `<h1 class="page">House rules</h1>${signCards(f.modes)}
      <ul class="rules"><li><b>Baby</b> adult points plus 1</li><li><b>On a trail</b> plus 1, for animals you see</li></ul>
      <h2>${f.animals.length} animals</h2><p class="hint">Change the points, or add your own.</p>
      <div class="edit">${f.animals.slice().sort(byName).map(a => `<div class="erow">${animalImg(a)}<input id="an-${a.id}" data-an="${a.id}" type="text" maxlength="40" aria-label="Animal name" value="${esc(a.name)}"><input id="ap-${a.id}" data-ap="${a.id}" type="number" inputmode="numeric" min="0" max="99" aria-label="Points for ${esc(a.name)}" value="${a.points}"><button class="x" data-act="rmanimal" data-v="${a.id}" aria-label="Remove ${esc(a.name)}">×</button></div>`).join('')}</div>
      <div class="row"><button class="btn alt" data-act="newanimal">Add an animal</button><button class="btn alt" data-act="resetanimals">Reset to park list</button></div>`
  ][s]();
  return `<div class="newhead">${SCENE(f.parkId)}<div class="crumbs">${STEPS.map((n, i) => `<button data-act="step" data-v="${i}" ${i === s ? 'aria-current="step"' : ''} class="${i < s ? 'done' : ''}">${n}</button>`).join('')}</div></div>
  <div class="wrap newbody">${body}</div>
  <div class="dock"><button class="btn alt" data-act="step" data-v="${s - 1}">${s ? 'Back' : 'Cancel'}</button><button class="btn" data-act="${s < 3 ? 'step' : 'start'}" data-v="${s + 1}">${s < 3 ? 'Next: ' + STEPS[s + 1] : f.mode === 'fantasy' ? 'Start the draft' : 'Start the journal'}</button></div>`;
}
function setPark(id) {
  const f = ui.form;
  if (f.parkId === id) return;
  f.parkId = id; f.animals = deepClone(PARKS[id].animals); f.goalEdited = false; f.goal = suggestedGoal(id, f.days);
  f.players.forEach(p => p.teamAnimalId = f.animals[0].id);
}
function fixTeams(f, n) {
  n = Math.max(2, Math.min(n, 6, Math.max(2, f.players.length)));
  while (f.teams.length > n) f.teams.pop();
  while (f.teams.length < n) f.teams.push({ id: 't' + f.teams.length, name: 'Team ' + (f.teams.length + 1) });
  f.players.forEach((p, i) => { if (!f.teams.some(t => t.id === p.teamId)) p.teamId = f.teams[i % n].id; });
  // Nobody on a team? Move someone over from the fullest one, so every team can play.
  const on = t => f.players.filter(p => p.teamId === t.id);
  f.teams.forEach(t => { if (on(t).length) return; const big = f.teams.map(on).sort((a, b) => b.length - a.length)[0]; if (big.length > 1) big[big.length - 1].teamId = t.id; });
}
function startTrip() {
  const f = ui.form, players = f.players.map((p, i) => ({ ...p, name: pname(p, i) }));
  const fail = (step, msg) => { ui.step = step; render(); window.scrollTo(0, 0); toast(msg); };
  const animals = f.animals.filter(a => a.name.trim());
  if (!animals.length) return fail(3, 'You need at least one animal to track.');
  let teams;
  if (f.mode === 'fantasy') {
    teams = f.teams.map((t, i) => ({ id: t.id, name: t.name.trim() || 'Team ' + (i + 1), playerIds: players.filter(p => p.teamId === t.id).map(p => p.id) }));
    const empty = teams.filter(t => !t.playerIds.length);
    if (players.length < 2) return fail(2, 'Fantasy Team needs at least two players. Add one more.');
    if (empty.length) return fail(2, `Every team needs a player. Still empty: ${empty.map(t => t.name).join(', ')}.`);
  }
  const id = newId('trip');
  const t = { id, journalNum: appState.nextJournalNum++, park: PARKS[f.parkId].name, parkId: f.parkId, mode: f.mode, days: Array.from({ length: f.days }, (_, i) => ({ date: addDays(f.startDate, i) })),
    players: players.map(p => ({ id: p.id, name: p.name.trim(), teamAnimalId: animals.some(a => a.id === p.teamAnimalId) ? p.teamAnimalId : animals[0].id, teamId: p.teamId })),
    animals: deepClone(animals), goal: f.goal, modes: { ...f.modes }, sightings: [], created: Date.now(), lastModified: Date.now() };
  if (teams) Object.assign(t, { teams, animalOwners: {}, draft: { sequence: buildDraftSequence(teams.map(x => x.id), animals.length), pickIndex: 0, complete: false } });
  appState.trips[id] = t;
  saveAppState();
  ui.form = null; ui.step = 0;
  location.replace('#' + id);
}

/* ---------- trip ---------- */
// Team tracker: the park poster starts as a pencil sketch and colors in as points arrive, over a trail of prints with a sign at each quarter.
function goalBoard(t) {
  const total = tripTotal(t), k = Math.min(1, total / t.goal), hit = k === 1, W = 640, N = 26;
  const at = u => [20 + u * 532, 118 - 24 * Math.sin(u * 7.2 + .4) - u * 14];
  const steps = Array.from({ length: N }, (_, i) => { const u = (i + .5) / N, [x, y] = at(u), [x2, y2] = at(u + .01), r = Math.atan2(y2 - y, x2 - x), side = i % 2 ? 5.5 : -5.5; return `<g class="${u <= k ? 'on' : ''}" transform="translate(${x - Math.sin(r) * side} ${y + Math.cos(r) * side}) rotate(${r * 57.3 + 90}) scale(19) translate(-.5 -.5)">${GLYPHS.dog()}</g>`; }).join('');
  const signs = [.25, .5, .75].map(q => { const [x, y] = at(q), n = Math.ceil(t.goal * q); return `<g class="sign ${total >= n ? 'on' : ''}" transform="translate(${x} ${y - 15}) scale(1.5)"><path class="post" d="M0 0V-22"/><path class="board" d="M-21 -44H15L24 -33L15 -22H-21Z"/><text x="-2" y="-27.500" text-anchor="middle">${n}</text></g>`; }).join('');
  const [fx, fy] = at(1), n = animalId => where(t, s => s.animalId === animalId).length;
  const kinds = t.animals.map(a => ({ a, n: n(a.id) })).sort((x, y) => !!y.n - !!x.n || byPoints(x.a, y.a)), found = kinds.filter(x => x.n).length;
  return `<section class="goal ${hit ? 'hit' : ''}" style="--k:${(k * 100).toFixed(2)}%" aria-label="Team progress">
    <div class="gscene"><div class="sketch">${SCENE(t.parkId)}</div><div class="inked">${SCENE(t.parkId)}</div>${k > 0 && !hit ? '<i class="brush"></i>' : ''}${hit ? '<strong class="stamp">Goal reached</strong>' : ''}</div>
    <div class="gboard">
      <div class="gnum"><p><b>${total}</b><span>${total === 1 ? 'point' : 'points'}</span></p><p class="togo">${hit ? (total > t.goal ? `<b>+${total - t.goal}</b><span>past the goal</span>` : `<b>${t.goal}</b><span>goal met</span>`) : `<b>${t.goal - total}</b><span>to go</span>`}</p></div>
      <svg class="gtrail" viewBox="0 0 ${W} 160" role="img" aria-label="${total} points toward a goal of ${t.goal}">${steps}${signs}<g class="flag ${hit ? 'on' : ''}" transform="translate(${fx + 12} ${fy + 6}) scale(1.5)"><path class="post" d="M0 0V-54"/><path class="cloth" d="M1 -55H46L38 -43L46 -31H1Z"/><text x="20" y="-37" text-anchor="middle">${t.goal}</text></g></svg>
      <h2>${found ? `${found} ${found === 1 ? 'kind' : 'kinds'} found${found < kinds.length ? `, ${kinds.length - found} still out there` : '. That’s all of them'}` : `${kinds.length} kinds to find`}</h2>
      <div class="medals">${kinds.map(({ a, n }) => `<button class="${n ? 'on' : ''}" data-act="open" data-v="${a.id}" aria-label="${esc(a.name)}, ${n ? `found ${n}` : 'not found yet'}" title="${esc(a.name)}">${animalImg(a)}${n > 1 ? `<i>${n}</i>` : ''}</button>`).join('')}</div>
    </div></section>`;
}
function race(t) {
  const list = ranked(t), max = Math.max(10, ...list.map(s => s.score)) * 1.08;
  return `<div class="race">${list.map(s => { const lead = s.animals.slice().sort((a, b) => sumPts(t, where(t, x => x.animalId === b.id)) - sumPts(t, where(t, x => x.animalId === a.id)) || b.points - a.points)[0];
    return `<div class="lane c${s.color}"><div class="lname"><b>${esc(s.name)}</b><small>${esc(s.who)}</small><strong>${s.score}</strong></div><div class="track"><i style="width:${s.score / max * 100}%"></i><span style="left:${s.score / max * 100}%">${lead ? animalImg(lead) : ''}</span></div></div>`; }).join('')}</div>`;
}
const dayPills = t => `<div class="days" role="group" aria-label="Day">${t.days.map((d, i) => `<button data-act="day" data-v="${i}" aria-pressed="${i === ui.day}"><small>Day ${i + 1}</small>${dateShort(d.date)}<b>${dayTotal(t, i)}</b></button>`).join('')}</div>`;
function tripView(t) {
  if (ui.day >= t.days.length) ui.day = t.days.length - 1;
  const head = `<header class="hero trip ${t.mode === 'team' ? 'plain' : ''}">${t.mode === 'team' ? '' : SCENE(t.parkId)}<a class="back over" href="#home">‹ Journals</a><div class="hero-text"><h1>${esc(t.park)}</h1><p>${esc(dateRange(t.days.map(d => d.date)))} · ${MODES[t.mode].name}</p></div></header>`;
  if (drafting(t)) return head + draftView(t);
  return `${head}<div class="wrap">${ui.tab === 'log' ? quickRow(t) : ''}${t.mode === 'team' ? goalBoard(t) : race(t)}
    <div class="seg tabs" role="group" aria-label="View">${[['log', 'Log'], ['totals', 'Totals'], ['summary', 'Summary'], ['field', 'Map & photos']].map(([k, n]) => `<button data-act="tab" data-v="${k}" aria-pressed="${ui.tab === k}">${esc(n)}</button>`).join('')}</div>
    ${ui.tab === 'log' ? logView(t) : ui.tab === 'totals' ? totalsView(t) : ui.tab === 'field' ? fieldView(t) : summaryView(t)}</div>`;
}
function animalCard(t, a, act = 'open') {
  const n = where(t, s => s.animalId === a.id).length, own = t.mode === 'fantasy' && t.animalOwners[a.id], oi = own ? t.teams.findIndex(x => x.id === own) : -1;
  return `<button class="card ${n ? 'found' : ''}" data-act="${act}" data-v="${a.id}">${animalImg(a)}${badge(a.points)}${n && act === 'open' ? `<span class="count-tag">×${n}</span>` : ''}<span class="cap"><b>${esc(a.name)}</b>${oi >= 0 ? `<small class="own c${oi}">${esc(t.teams[oi].name)}</small>` : ''}</span></button>`;
}
function logGrid(t) {
  const q = ui.q.trim().toLowerCase(), list = t.animals.filter(a => !q || a.name.toLowerCase().includes(q)).sort(ui.sort === 'name' ? byName : byPoints);
  return list.length ? `<div class="grid">${list.map(a => animalCard(t, a)).join('')}</div>` : `<div class="empty">${glyph('cat')}<p>No “${esc(ui.q)}” on this trip’s list.</p></div>`;
}
// The animals logged most often, live. This journal counts first; other journals fill in until it has some of its own.
function regulars(t) {
  const times = trip => { const seen = new Set(trip.sightings.map(s => s.animalId + s.ts)), n = {}; trip.sightings.forEach(s => { const a = trip.animals.find(x => x.id === s.animalId); if (a && !seen.has(s.animalId + (s.ts - 1))) { const k = a.name.toLowerCase(), e = n[k] || (n[k] = { n: 0, ts: 0 }); e.n++; e.ts = Math.max(e.ts, s.ts); } }); return n; };
  const here = times(t), past = {};
  Object.values(appState.trips).forEach(o => { if (o.id !== t.id) Object.entries(times(o)).forEach(([k, e]) => { past[k] = (past[k] || 0) + e.n; }); });
  return t.animals.map(a => { const k = a.name.toLowerCase(), h = here[k] || { n: 0, ts: 0 }; return { a, n: h.n, ts: h.ts, past: past[k] || 0 }; }).filter(x => x.n || x.past)
    .sort((x, y) => y.n - x.n || y.ts - x.ts || y.past - x.past || byPoints(x.a, y.a)).slice(0, 6);
}
function quickRow(t) {
  const list = t.mode === 'versus' ? [] : regulars(t);
  return list.length ? `<section class="quick" aria-label="Most used"><h2>Most used</h2><div>${list.map(({ a }) => { const n = where(t, s => s.animalId === a.id).length; return `<button data-act="open" data-v="${a.id}"><span class="qimg">${animalImg(a)}${n ? `<i>${n}</i>` : ''}</span><b>${esc(a.name)}</b></button>`; }).join('')}</div></section>` : '';
}
function logView(t) {
  const picker = t.mode === 'versus'
    ? `<h2>Who spotted one?</h2><div class="picks">${t.players.map((p, i) => { const a = t.animals.find(x => x.id === p.teamAnimalId); return `<button class="pickcard c${i}" data-act="openp" data-v="${p.id}">${a ? animalImg(a) : ''}<span><small>${esc(p.name)}</small><b>${esc(a ? a.name : 'No animal')}</b><i>${a ? `${a.points} adult, ${babyPts(a)} baby` : ''}</i></span></button>`; }).join('')}</div>`
    : `<div class="loghead"><h2>What did you find?</h2><button class="link" data-act="sort">${ui.sort === 'name' ? 'Sort by points' : 'Sort A to Z'}</button></div><label class="fld"><span>Search this list</span><input id="lq" type="search" autocomplete="off" value="${esc(ui.q)}"></label><div id="logGrid">${logGrid(t)}</div><button class="btn alt" data-act="addmid">Add an animal to this trip</button>`;
  return dayPills(t) + (t.mode === 'versus' ? picker + ledger(t) : ledger(t) + picker) + cameraRow();
}
function ledger(t) {
  const list = where(t, s => s.day === ui.day).sort((a, b) => b.ts - a.ts);
  if (!list.length) return `<div class="ledger none">${trailStrip('dog')}<p>Nothing logged for Day ${ui.day + 1} yet. Tap an animal when you find one.</p></div>`;
  return `<div class="ledger"><h2>Day ${ui.day + 1}: ${list.length} ${list.length === 1 ? 'find' : 'finds'}</h2><ul>${list.map(s => { const a = t.animals.find(x => x.id === s.animalId), p = t.players.find(x => x.id === s.playerId);
    return `<li>${a ? animalImg(a) : ''}<span><b>${esc(a ? a.name : 'Removed animal')}</b><small>${[s.form === 'scat' ? 'Scat' : s.form === 'tracks' ? 'Tracks' : s.age === 'baby' ? 'Baby' : 'Adult', s.trail ? 'on trail' : '', p ? esc(p.name) : '', s.gps ? 'spot marked' : '', shotsOf(t).some(x => x.sightingId === s.id) ? 'photo' : ''].filter(Boolean).join(', ')}</small></span><strong>+${sightingPoints(t, s)}</strong><button class="x" data-act="del" data-v="${s.id}" aria-label="Remove ${esc(a ? a.name : 'entry')}">×</button></li>`; }).join('')}</ul></div>`;
}
function totalsView(t) {
  const m = tripModes(t), g = tally(t, t.sightings), rows = t.animals.map(a => ({ a, c: tally(t, where(t, s => s.animalId === a.id)) })), got = rows.filter(r => r.c.n).sort((x, y) => y.c.pts - x.c.pts || y.c.n - x.c.n), not = rows.filter(r => !r.c.n), top = Math.max(1, ...got.map(r => r.c.pts));
  return `<div class="stats"><div><b>${g.pts}</b>points</div><div><b>${g.a + g.b}</b>seen</div>${m.scat ? `<div><b>${g.s}</b>scat</div>` : ''}${m.tracks ? `<div><b>${g.t}</b>tracks</div>` : ''}<div><b>${got.length}/${rows.length}</b>species</div></div>
    ${got.length ? `<div class="bars">${got.map(({ a, c }) => `<button data-act="notes" data-v="${a.id}">${animalImg(a)}<span class="bmain"><b>${esc(a.name)}</b><small>${[c.a && `${c.a} adult`, c.b && `${c.b} baby`, c.s && `${c.s} scat`, c.t && `${c.t} tracks`].filter(Boolean).join(', ')}</small><i class="bar"><i style="width:${c.pts / top * 100}%"></i></i></span><strong>${c.pts}</strong></button>`).join('')}</div>` : ''}
    ${not.length ? `<h2>Still out there</h2><p class="hint">Tap one for its tracks and habitat.</p><div class="album">${not.sort((x, y) => byPoints(x.a, y.a)).map(({ a }) => `<button data-act="notes" data-v="${a.id}">${animalImg(a)}<b>${esc(a.name)}</b></button>`).join('')}</div>` : '<p class="hint">You found every animal on the list.</p>'}`;
}
function summaryView(t) {
  const m = tripModes(t), sign = anySign(t), dmax = Math.max(1, ...t.days.map((_, i) => dayTotal(t, i)));
  const cell = c => c.n ? `<b>${c.pts}</b><small>${[c.a && c.a + 'A', c.b && c.b + 'B', c.s && c.s + 'S', c.t && c.t + 'T'].filter(Boolean).join(' ')}</small>` : '<i>·</i>';
  const versus = t.mode === 'versus', rows = versus ? t.players.map(p => ({ n: p.name, sub: (t.animals.find(a => a.id === p.teamAnimalId) || {}).name, f: s => s.playerId === p.id, a: t.animals.find(a => a.id === p.teamAnimalId) })) : t.animals.slice().sort(byPoints).map(a => ({ n: a.name, sub: t.mode === 'fantasy' ? (t.teams.find(x => x.id === t.animalOwners[a.id]) || {}).name : '', f: s => s.animalId === a.id, a }));
  return `${t.mode === 'team' ? '' : podium(t)}
    <h2>Day by day</h2><div class="daybars">${t.days.map((d, i) => { const v = dayTotal(t, i); return `<div><b>${v}</b><i style="height:${v / dmax * 100}px"></i><small>${dateShort(d.date)}</small></div>`; }).join('')}</div>
    ${t.mode === 'fantasy' ? `<h2>Rosters</h2>${ranked(t).map(s => `<div class="roster c${s.color}"><h3>${esc(s.name)} <span>${pts(s.score)}</span></h3><p>${esc(s.who)}</p><div class="album small">${s.animals.map(a => ({ a, p: sumPts(t, where(t, x => x.animalId === a.id)) })).sort((x, y) => y.p - x.p || byPoints(x.a, y.a)).map(({ a, p }) => `<button class="${p ? '' : 'dim'}" data-act="notes" data-v="${a.id}">${animalImg(a)}<b>${esc(a.name)}</b><em>${p}</em></button>`).join('')}</div></div>`).join('')}` : ''}
    <h2>Full tally</h2><div class="tablewrap" tabindex="0"><table><thead><tr><th>${versus ? 'Player' : 'Animal'}</th>${t.days.map(d => `<th>${dateShort(d.date)}</th>`).join('')}<th>All</th></tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${esc(r.n)}${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</th>${t.days.map((_, i) => `<td>${cell(tally(t, where(t, s => r.f(s) && s.day === i)))}</td>`).join('')}<td class="sum">${sumPts(t, where(t, r.f))}</td></tr>`).join('')}</tbody></table></div><p class="fine">A adult, B baby${sign ? ', S scat, T tracks' : ''}.</p>
    <h2>Field rules</h2><ul class="rules"><li>Only finds inside the park count.</li>${t.mode === 'open' ? '<li>Every animal counts. Points go to whoever spotted it.</li>' : versus ? '<li>You score for your own animal only.</li>' : t.mode === 'fantasy' ? '<li>Anyone can log. Points go to the team that drafted the animal.</li>' : '<li>Groups stack. Five elk is five finds.</li>'}<li>A baby is worth 1 more than an adult.</li><li>Seen from a trail is worth 1 more.</li>${m.scat ? '<li>Scat: predators full points, others half, rounded up.</li>' : ''}${m.tracks ? '<li>Tracks: predators full points, others half, rounded up.</li>' : ''}</ul>
    <button class="btn danger" data-act="deltrip">Delete this journal</button>`;
}
function podium(t) {
  const list = ranked(t);
  return `<h2>Standings</h2><ol class="podium">${list.map(s => { const r = 1 + list.filter(x => x.score > s.score).length; return `<li class="c${s.color} r${r}"><span class="medal">${r}</span>${t.mode === 'versus' && s.animals[0] ? animalImg(s.animals[0]) : ''}<span><b>${esc(s.name)}</b><small>${esc(s.who)}</small></span><strong>${s.score}</strong></li>`; }).join('')}</ol>`;
}
function draftView(t) {
  const d = t.draft, now = t.teams.findIndex(x => x.id === d.sequence[d.pickIndex]), n = t.teams.length;
  return `<div class="wrap"><div class="clock c${now}"><small>Round ${Math.floor(d.pickIndex / n) + 1} of ${Math.ceil(d.sequence.length / n)}, pick ${d.pickIndex + 1} of ${d.sequence.length}</small><b>${esc(t.teams[now].name)}</b><span>${esc(teamPlayers(t, t.teams[now]))}, you’re up</span><div class="upnext">Next ${d.sequence.slice(d.pickIndex + 1, d.pickIndex + 6).map(id => `<i class="dot c${t.teams.findIndex(x => x.id === id)}" title="${esc(t.teams.find(x => x.id === id).name)}"></i>`).join('')}</div></div>
    <div class="row"><button class="btn alt" data-act="undo" ${d.pickIndex ? '' : 'disabled'}>Undo last pick</button><button class="btn alt" data-act="auto">Auto-pick the rest</button></div>
    <div class="draftteams">${t.teams.map((tm, i) => { const mine = t.animals.filter(a => t.animalOwners[a.id] === tm.id); return `<div class="roster c${i}"><h3>${esc(tm.name)} <span>${mine.length}</span></h3><div class="faces">${mine.map(a => animalImg(a)).join('') || '<small>No picks yet</small>'}</div></div>`; }).join('')}</div>
    <h2>Draft an animal</h2><div class="grid">${undrafted(t).map(a => animalCard(t, a, 'pick')).join('')}</div>
    <button class="btn danger" data-act="deltrip">Delete this journal</button></div>`;
}

/* ---------- sheet ---------- */
let sheet = null, lastFocus = null;
function openSheet(s) { lastFocus = document.activeElement; sheet = s; $('#toast').className = ''; drawSheet(); $('#sheet .panel').classList.add('rise'); $('#sheet').hidden = false; document.body.classList.add('locked'); const f = $('#sheet [data-first]') || $('#sheet button'); if (f) f.focus({ preventScroll: true }); }
function closeSheet() { if (!sheet) return; sheet = null; $('#sheet').hidden = true; $('#sheet').innerHTML = ''; document.body.classList.remove('locked'); if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true }); }
function drawSheet() {
  const old = $('#sheet .panel'), y = old ? old.scrollTop : 0;
  $('#sheet').innerHTML = `<div class="veil" data-act="close"></div><div class="panel ${sheet.kind}" role="dialog" aria-modal="true" aria-label="${esc(sheet.title)}"><button class="x closer" data-act="close" aria-label="Close">×</button>${SHEETS[sheet.kind]()}</div>`;
  $('#sheet .panel').scrollTop = y;
}
const SHEETS = {
  log() {
    const t = curTrip(), a = t.animals.find(x => x.id === sheet.animal), L = ui.log, m = tripModes(t), sp = speciesOf(a), seen = L.form === 'seen', p = t.players.find(x => x.id === sheet.player);
    const each = sightingPoints(t, { animalId: a.id, ...L }), sizes = sp && sp.tr && sp.tr[1];
    const pick = t.mode === 'open' ? `<h3>Who spotted it?</h3><div class="whos">${t.players.map((x, i) => `<button class="chip c${i}" data-act="lwho" data-v="${x.id}" aria-pressed="${sheet.player === x.id}">${esc(x.name)}</button>`).join('')}</div>` : '';
    return `<div class="sheet-art">${plate(sp, '', true)}</div><h2>${esc(a.name)}</h2><p class="sub">${p && t.mode === 'versus' ? esc(p.name) + ', ' : ''}Day ${ui.day + 1}${a.subtitle ? `, ${esc(a.subtitle)}` : ''}</p>
      ${pick}${anySign(t) ? `<div class="seg" role="group" aria-label="What you found">${[['seen', 'Seen'], m.scat && ['scat', 'Scat'], m.tracks && ['tracks', 'Tracks']].filter(Boolean).map(([k, n]) => `<button data-act="lform" data-v="${k}" aria-pressed="${L.form === k}">${n}</button>`).join('')}</div>` : ''}
      ${seen ? `<div class="seg" role="group" aria-label="Age"><button data-act="lage" data-v="adult" aria-pressed="${L.age === 'adult'}">Adult, ${a.points}</button><button data-act="lage" data-v="baby" aria-pressed="${L.age === 'baby'}">Baby, ${babyPts(a)}</button></div><button class="trailbtn" data-act="ltrail" aria-pressed="${L.trail}">${glyph('dog')}Seen from a trail <b>+1</b></button>`
        : `<div class="signhelp">${L.form === 'tracks' && sp && sp.tr ? `<div class="ground g-${groundFor(speciesKey(a))}">${trackCard(sp.tr, groundFor(speciesKey(a)))}</div>${sizes ? `<p>${fmtIn(sizes)} × ${fmtIn(sp.tr[2])} in. ${esc(sp.tr[4])}</p>` : ''}` : `${L.form === 'scat' && SCAT[speciesKey(a)] ? `<div class="ground g-${groundFor(speciesKey(a))}">${scatCard(SCAT[speciesKey(a)].forms[0], groundFor(speciesKey(a)))}</div>` : ''}<p>${esc(L.form === 'scat' ? (sp && sp.scat) || 'No scat notes for this one.' : (sp && sp.spot) || 'No track notes for this one.')}</p>`}<small>${a.predator ? 'Predator sign, full points' : 'Half points, rounded up'}</small></div>`}
      <button class="trailbtn" data-act="lspot" aria-pressed="${spotOn}">${PIN}Mark this spot <b>${spotOn ? 'On' : 'Off'}</b></button>
      <div class="qty"><span>How many</span>${stepper('lqty', L.qty, 'animals')}</div>
      <button class="btn big" data-first data-act="log">Log ${L.qty > 1 ? L.qty + ' ' : ''}for ${pts(each * L.qty)}</button>
      ${sp ? `<button class="link" data-act="notes" data-v="${a.id}">Tracks and habitat notes</button>` : ''}`;
  },
  choose() { const f = ui.form; return `<h2 class="sticky">${esc(sheet.title)}</h2><div class="grid">${f.animals.slice().sort(byPoints).map(a => `<button class="card" data-act="chose" data-v="${a.id}">${animalImg(a)}${badge(a.points)}<span class="cap"><b>${esc(a.name)}</b></span></button>`).join('')}</div>`; },
  add() { const t = curTrip(); return `<h2>Add an animal</h2><label class="fld"><span>Name</span><input id="nm" data-first list="allsp" type="text" maxlength="40" autocomplete="off"></label><datalist id="allsp">${Object.values(SPECIES).map(s => `<option value="${esc(s.n)}">`).join('')}</datalist><p class="hint">Use a Field Guide name to get its picture and notes.</p><label class="fld"><span>Points</span><input id="np" type="number" inputmode="numeric" min="0" max="99" value="2"></label>${t.mode === 'fantasy' ? `<label class="fld"><span>Owned by</span><select id="nt">${t.teams.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></label>` : ''}<button class="btn big" data-act="addok">Add it</button>`; },
  ask() { return `<h2>${esc(sheet.title)}</h2><p>${esc(sheet.text)}</p><div class="row"><button class="btn alt" data-act="close" data-first>Cancel</button><button class="btn ${sheet.danger ? 'danger' : ''}" data-act="askok">${esc(sheet.ok)}</button></div>`; }
};
// Marking a spot: starts looking when the sheet opens, and a slow fix is added to the find after it's logged.
let spotOn = false, spotFix = null, shotId = null;
const ask = (title, text, ok, yes, danger) => openSheet({ kind: 'ask', title, text, ok, yes, danger });

let toastTimer, undoFn = null;
function toast(msg, undo) {
  undoFn = undo || null;
  $('#toast').innerHTML = `<span>${esc(msg)}</span>${undo ? '<button data-act="undotoast">Undo</button>' : ''}`;
  $('#toast').className = 'on';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('#toast').className = ''; }, undo ? 6000 : 4500);
}

/* ---------- actions ---------- */
const ACT = {
  back() { history.length > 1 ? history.back() : go('guide'); },
  import() { const n = importOriginal(); render(); toast(`Copied ${n} ${n === 1 ? 'journal' : 'journals'}.`); },
  gcls(v) { ui.guide.cls = v; render(); }, ghab(v) { ui.guide.hab = ui.guide.hab === v ? '' : v; render(); },
  fshape(v) { const [kind, type] = v.split('|'), F = FINDERS[kind], f = ui.finder, snap = f[F.type] !== type; f[F.type] = type; if (snap) f.inside = ''; fitFinder(f, kind, snap); render(); $('#fnext').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); },
  fin(v) { ui.finder.inside = ui.finder.inside === v ? '' : v; render(); },
  step(v) { v = +v; if (v < 0) { ui.form = null; ui.step = 0; go('home'); return; } ui.step = v; render(); window.scrollTo(0, 0); },
  park(v) { setPark(v); render(); }, mode(v) { ui.form.mode = v; if (v === 'fantasy') fixTeams(ui.form, ui.form.teams.length); render(); },
  sign(v) { ui.form.modes[v] = !ui.form.modes[v]; render(); },
  days(v) { const f = ui.form; f.days = Math.max(1, Math.min(10, f.days + +v)); if (!f.goalEdited) f.goal = suggestedGoal(f.parkId, f.days); render(); },
  teams(v) { fixTeams(ui.form, ui.form.teams.length + +v); render(); },
  addplayer() { const f = ui.form, c = f.teams.map(t => f.players.filter(p => p.teamId === t.id).length), p = { id: newId('p'), name: '', teamAnimalId: (f.animals[f.players.length % f.animals.length] || {}).id || null, teamId: f.teams[c.indexOf(Math.min(...c))].id }; f.players.push(p); render(); $('#pl-' + p.id).focus(); },
  rmplayer(v) { const f = ui.form; f.players = f.players.filter(p => p.id !== v); fixTeams(f, f.teams.length); render(); },
  assign(v) { const [p, t] = v.split('|'); ui.form.players.find(x => x.id === p).teamId = t; render(); },
  choose(v) { const i = ui.form.players.findIndex(p => p.id === v); openSheet({ kind: 'choose', player: v, title: `${pname(ui.form.players[i], i)}, pick your animal` }); },
  chose(v) { ui.form.players.find(p => p.id === sheet.player).teamAnimalId = v; closeSheet(); render(); },
  rmanimal(v) { const f = ui.form; f.animals = f.animals.filter(a => a.id !== v); f.players.forEach(p => { if (p.teamAnimalId === v) p.teamAnimalId = (f.animals[0] || {}).id || null; }); render(); },
  newanimal() { const a = { id: newId('a'), name: '', subtitle: '', points: 1, predator: false }; ui.form.animals.push(a); render(); $('#an-' + a.id).focus(); },
  resetanimals() { ask('Reset the animal list?', 'Your changes to names and points will be lost.', 'Reset the list', () => { const f = ui.form; f.animals = deepClone(PARKS[f.parkId].animals); f.players.forEach(p => { if (!f.animals.some(a => a.id === p.teamAnimalId)) p.teamAnimalId = f.animals[0].id; }); render(); }); },
  start: startTrip,
  tab(v) { ui.tab = v; render(); }, day(v) { ui.day = +v; render(); }, sort() { ui.sort = ui.sort === 'name' ? 'points' : 'name'; render(); },
  open(v) { startLog(v, null); }, openp(v) { const p = curTrip().players.find(x => x.id === v); if (p.teamAnimalId) startLog(p.teamAnimalId, v); },
  lwho(v) { sheet.player = ui.who = v; drawSheet(); focusAct('lwho', v); },
  lform(v) { ui.log.form = v; drawSheet(); focusAct('lform', v); }, lage(v) { ui.log.age = v; drawSheet(); focusAct('lage', v); }, ltrail() { ui.log.trail = !ui.log.trail; drawSheet(); focusAct('ltrail'); },
  lspot() { spotOn = !spotOn; appState.gps = spotOn; saveAppState(); spotFix = spotOn ? locate() : null; if (spotFix) spotFix.catch(e => { if (!spotOn) return; spotOn = false; toast(e.message); if (sheet && sheet.kind === 'log') drawSheet(); }); drawSheet(); focusAct('lspot'); },
  shotback() { const x = findShot(route()); go(x ? x.t.id : 'home'); },
  shotkind(v) { const { t, s } = findShot(route()); s.kind = v; s.m = null; s.f.inside = ''; touch(t); render(); },
  shottype(v) { const { t, s } = findShot(route()), F = FINDERS[s.kind]; s.f[F.type] = v; s.f.inside = ''; const n = s.m && measured(s); fitFinder(s.f, s.kind, true); if (n) s.f[F.size] = Math.round(n * 100) / 100; touch(t); render(); $('#fnext').scrollIntoView({ block: 'start' }); },
  shotin(v) { const { t, s } = findShot(route()); s.f.inside = s.f.inside === v ? '' : v; touch(t); render(); },
  shotmark() { markShot(route()); },
  shotpick(k) { const { t, s } = findShot(route()), a = t.animals.find(x => speciesKey(x) === k); if (!a) { toast('That one was taken off this journal’s list.'); return; } if (!shotScores(t, s)) { s.animalId = a.id; touch(t); render(); window.scrollTo(0, 0); toast(`Saved as ${a.name}.`); return; } ui.day = Math.min(s.day, t.days.length - 1); startLog(a.id, null, s); },
  async shotsave() { const { t, s } = findShot(route()), b = await photoGet(s.id).catch(() => null); if (!b) return toast('The photo is missing from this phone.'); await handOver(new File([b], `${s.kind}-${slug(t.park)}-day-${s.day + 1}.jpg`, { type: 'image/jpeg' })); },
  shotdel() { const { t, s } = findShot(route()); ask('Delete this photo?', 'The find stays if you logged one. The photo can’t be brought back.', 'Delete it', () => { t.shots = t.shots.filter(x => x.id !== s.id); touch(t); photoDrop(s.id); location.replace('#' + t.id); }, true); },
  async here() { toast('Finding your spot…'); try { hereFix = await locate(); $('#toast').className = ''; if (ui.tab === 'field' && route().startsWith('trip-')) render(); } catch (e) { toast(e.message); } },
  spot(v) { const el = document.getElementById('at-' + v); if (el) { document.querySelectorAll('.spots .on').forEach(x => x.classList.remove('on')); el.classList.add('on'); el.scrollIntoView({ block: 'center' }); } },
  async export(v) { const t = curTrip(), [, type, make] = EXPORTS[v]; await handOver(new File([make(t)], `${slug(t.park)}-finds.${v}`, { type })); },
  lqty(v) { ui.log.qty = Math.max(1, Math.min(99, ui.log.qty + +v)); drawSheet(); focusAct('lqty', v); },
  log() {
    const t = curTrip(), L = ui.log, a = t.animals.find(x => x.id === sheet.animal), before = tripTotal(t), ids = [], seen = L.form === 'seen';
    for (let i = 0; i < L.qty; i++) { const s = { id: newId('s'), animalId: a.id, day: ui.day, form: L.form, age: seen ? L.age : 'adult', trail: seen && L.trail, playerId: t.mode === 'versus' || t.mode === 'open' ? sheet.player : null, ts: Date.now() + i }; ids.push(s.id); t.sightings.push(s); }
    const shot = shotId && shotsOf(t).find(x => x.id === shotId), fix = spotOn && spotFix, put = g => { const x = appState.trips[t.id]; if (!x) return; x.sightings.forEach(s => { if (ids.includes(s.id)) s.gps = g; }); touch(x); };
    if (shot) { shot.sightingId = ids[0]; shot.animalId = a.id; if (shot.gps) put(shot.gps); }
    if (fix && !(shot && shot.gps)) fix.then(g => { put(g); if (route() === t.id && !sheet) { const y = window.scrollY; render(); window.scrollTo(0, y); } }, () => { /* said so already */ });
    touch(t); ui.q = ''; closeSheet(); render();
    const now = tripTotal(t), hit = t.mode === 'team' && before < t.goal && now >= t.goal;
    if (hit) { window.scrollTo(0, 0); $('.goal').classList.add('party'); }
    toast(`${hit ? 'Goal hit! ' : ''}${a.name} logged, +${now - before}.`, () => { const x = appState.trips[t.id]; if (!x) return; x.sightings = x.sightings.filter(s => !ids.includes(s.id)); touch(x); render(); });
  },
  undotoast() { const f = undoFn; undoFn = null; $('#toast').className = ''; if (f) f(); },
  del(v) { const t = curTrip(), i = t.sightings.findIndex(s => s.id === v), s = t.sightings[i]; if (!s) return; t.sightings.splice(i, 1); touch(t); render(); toast('Entry removed.', () => { const x = appState.trips[t.id]; if (!x) return; x.sightings.splice(i, 0, s); touch(x); render(); }); },
  notes(v) { const a = curTrip().animals.find(x => x.id === v), k = speciesKey(a); if (k) go('sp-' + k); else toast(`No field notes for ${a.name}.`); },
  addmid() { openSheet({ kind: 'add', title: 'Add an animal' }); },
  addok() { const t = curTrip(), name = $('#nm').value.trim(); if (!name) { $('#nm').focus(); toast('Give the animal a name.'); return; } const twin = t.animals.find(x => x.name.trim().toLowerCase() === name.toLowerCase()); if (twin) { closeSheet(); startLog(twin.id, null); toast(`${twin.name} is already on this list.`); return; } const a = { id: newId('a'), name, subtitle: 'Added mid-trip', points: Math.max(0, Math.min(99, parseInt($('#np').value, 10) || 0)), predator: isPredator(name) }; if (t.mode === 'fantasy') t.animalOwners[a.id] = $('#nt').value; t.animals.push(a); touch(t); closeSheet(); ui.q = ''; render(); startLog(a.id, null); },
  pick(v) { const t = curTrip(), a = t.animals.find(x => x.id === v), tm = t.teams.find(x => x.id === t.draft.sequence[t.draft.pickIndex]); draftPick(t, v); render(); toast(drafting(t) ? `${tm.name} drafts ${a.name}.` : 'Draft complete. Go find them.'); if (!drafting(t)) window.scrollTo(0, 0); },
  undo() { draftUndo(curTrip()); render(); },
  auto() { ask('Auto-pick the rest?', 'Each team takes the highest-scoring animal left, in turn.', 'Auto-pick', () => { draftAuto(curTrip()); render(); window.scrollTo(0, 0); toast('Draft complete. Go find them.'); }); },
  deltrip() { const t = curTrip(); ask(`Delete the ${t.park} journal?`, 'Every find and photo in it goes too. This can’t be undone.', 'Delete it', () => { shotsOf(t).forEach(s => photoDrop(s.id)); delete appState.trips[t.id]; saveAppState(); ui.trip = null; location.replace('#home'); }, true); },
  close: closeSheet, askok() { const y = sheet.yes; closeSheet(); y(); }
};
function startLog(animal, player, shot) { const t = curTrip(), L = ui.log; Object.assign(L, { form: shot ? shot.kind : 'seen', age: 'adult', trail: false, qty: 1 }); shotId = shot ? shot.id : null; spotOn = !!appState.gps && !(shot && shot.gps) && t.days[ui.day].date === todayISO(); spotFix = spotOn ? locate() : null; if (spotFix) spotFix.catch(e => { if (!spotOn) return; spotOn = false; toast(e.message); if (sheet && sheet.kind === 'log') drawSheet(); }); if (t.mode === 'open' && !player) player = t.players.some(p => p.id === ui.who) ? ui.who : t.players[0].id; openSheet({ kind: 'log', animal, player, title: 'Log a find' }); }
function focusAct(a, v) { const el = [...document.querySelectorAll(`#sheet [data-act="${a}"]`)].find(e => v === undefined || e.dataset.v === String(v)); if (el) el.focus({ preventScroll: true }); }

document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (el && !el.disabled) ACT[el.dataset.act](el.dataset.v, el); });
document.addEventListener('keydown', e => {
  if (!sheet) return;
  if (e.key === 'Escape') closeSheet();
  if (e.key === 'Tab') { const f = [...document.querySelectorAll('#sheet button, #sheet input, #sheet select')], i = f.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
});
document.addEventListener('input', e => {
  const el = e.target, d = el.dataset, f = ui.form;
  if (el.id === 'shotnote') { const { t, s } = findShot(route()); s.note = el.value; touch(t); }
  else if (el.id === 'shotsize') { const { t, s } = findShot(route()), F = FINDERS[s.kind]; s.f[F.size] = +el.value; s.m.set = ''; $('#mtext').innerHTML = measureText(s); $('#shotsizeOut').textContent = F.fmt(+el.value) + ' in'; $('#shotres').innerHTML = shotResults(t, s); touch(t); }
  else if (el.id === 'gq') { ui.guide.q = el.value; $('#guideGrid').innerHTML = guideGrid(ui.guide); }
  else if (el.id === 'lq') { ui.q = el.value; $('#logGrid').innerHTML = logGrid(curTrip()); }
  else if (el.id === 'fsize') { const F = FINDERS[d.kind]; ui.finder[F.size] = +el.value; $('#fsizeOut').textContent = F.fmt(+el.value) + ' in'; $('#fprev').innerHTML = finderPreview(ui.finder, d.kind); $('#fres').innerHTML = finderResults(ui.finder, d.kind); }
  else if (el.id === 'fgoal') { f.goalEdited = true; f.goal = Math.max(1, parseInt(el.value, 10) || 1); }
  else if (d.player) { const i = f.players.findIndex(p => p.id === d.player); f.players[i].name = el.value; document.querySelectorAll(`[data-pn="${d.player}"]`).forEach(n => n.textContent = pname(f.players[i], i)); }
  else if (d.team) { const i = f.teams.findIndex(t => t.id === d.team); f.teams[i].name = el.value; document.querySelectorAll(`[data-tn="${d.team}"]`).forEach(n => n.textContent = el.value || 'Team ' + (i + 1)); }
  else if (d.an) { const a = f.animals.find(x => x.id === d.an); a.name = el.value; a.predator = isPredator(el.value); }
  else if (d.ap) f.animals.find(a => a.id === d.ap).points = Math.max(0, Math.min(99, parseInt(el.value, 10) || 0));
  else return;
  saveUI();
});
document.addEventListener('change', e => {
  if (e.target.dataset.shot) { const file = e.target.files[0], how = e.target.dataset.shot; e.target.value = ''; takeShot(file, how); }
  else if (e.target.id === 'shotref') { const { t, s } = findShot(route()); s.m.ref = e.target.value; applyMeasure(t, s); }
  else if (e.target.id === 'gpark') { ui.guide.park = e.target.value; render(); }
  else if (e.target.id === 'fpark') { ui.finder.park = e.target.value; render(); }
  else if (e.target.id === 'fdate') { ui.form.startDate = e.target.value || todayISO(); render(); }
});
window.addEventListener('hashchange', render);
document.addEventListener('pointerdown', dragMarks);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !sheet && ui.today && ui.today !== todayISO() && appState.trips[route()]) render(); });
// Another tab saved: take its copy, so neither tab writes over the other's finds.
window.addEventListener('storage', e => { if (e.key !== STORAGE_KEY || !e.newValue) return; loadAppState(); if (route() === 'new') return; if (sheet) closeSheet(); render(); });
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
// Offline copy: ask on every open whether it's whole. The original app shares this address and clears it whenever it installs or updates.
function showOffline() { const el = $('#offline'); if (el) el.textContent = offlineText(); }
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const check = () => navigator.serviceWorker.ready.then(r => r.active && r.active.postMessage('offline?'));
  navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.total) { offline = e.data; showOffline(); } });
  navigator.serviceWorker.startMessages();
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').then(check).catch(() => { /* offline copy unavailable here */ }));
  window.addEventListener('online', check); window.addEventListener('offline', showOffline);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
}

loadAppState();
render();
