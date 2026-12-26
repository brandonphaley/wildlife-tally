// Field photos and locations. Everything stays on this device: pictures in IndexedDB, spots inside the journal.
// trip.shots: [{ id, kind: 'tracks' | 'scat', day, ts, w, h, gps, note, f: finder answers, m: measuring marks, animalId, sightingId }]
// A sighting may carry gps: { lat, lng, acc (metres), at }.
const PHOTO_DB = 'wildlife-illustrated-photos';
let photoDb = null;
const openPhotos = () => photoDb || (photoDb = new Promise((ok, no) => {
  const q = indexedDB.open(PHOTO_DB, 1);
  q.onupgradeneeded = () => q.result.createObjectStore('photos');
  q.onsuccess = () => ok(q.result); q.onerror = () => { photoDb = null; no(q.error); };
}));
async function photoStore(mode, use) {
  const db = await openPhotos();
  return new Promise((ok, no) => { const tx = db.transaction('photos', mode), q = use(tx.objectStore('photos')); tx.oncomplete = () => ok(q.result); tx.onerror = tx.onabort = () => no(tx.error); });
}
const photoUrls = {};
const photoPut = (id, blob) => photoStore('readwrite', s => s.put(blob, id));
const photoGet = id => photoStore('readonly', s => s.get(id));
const photoDrop = id => { if (photoUrls[id]) { URL.revokeObjectURL(photoUrls[id]); delete photoUrls[id]; } return photoStore('readwrite', s => s.delete(id)).catch(() => { /* already gone */ }); };
// Pictures load after the screen is drawn: any element with data-photo gets its source here.
function fillPhotos() {
  document.querySelectorAll('[data-photo]').forEach(async el => {
    const id = el.dataset.photo;
    try { if (!photoUrls[id]) { const b = await photoGet(id); if (!b) throw Error('missing'); photoUrls[id] = photoUrls[id] || URL.createObjectURL(b); } el.setAttribute(el.tagName === 'IMG' ? 'src' : 'href', photoUrls[id]); }
    catch (e) { el.classList.add('lost'); }
  });
}
// Shrinks a camera picture to 1600 px so hundreds fit on a phone.
async function shrinkPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .86));
    if (!blob) throw Error('no picture');
    return { blob, w: c.width, h: c.height };
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- location ---------- */
const PIN = '<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path fill-rule="evenodd" d="M12 1.5a7.6 7.6 0 0 0-7.6 7.6c0 5.5 7.6 13.4 7.6 13.400s7.6-7.9 7.6-13.400A7.6 7.6 0 0 0 12 1.500zm0 4.800a2.9 2.9 0 1 1 0 5.8 2.9 2.9 0 0 1 0-5.800z"/></svg>';
const CAMERA = '<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path fill-rule="evenodd" d="M8.5 4 7 6.500H2.500v13h19v-13H17L15.5 4zM12 8.700a4.2 4.2 0 1 1 0 8.4 4.2 4.2 0 0 1 0-8.400zm0 2a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.400z"/></svg>';
// GPS works with no signal, but the first fix can take a minute under trees.
const locate = () => new Promise((ok, no) => {
  if (!navigator.geolocation) return no(Error('This device has no location service.'));
  navigator.geolocation.getCurrentPosition(p => ok({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6), acc: Math.round(p.coords.accuracy), at: p.timestamp || Date.now() }),
    e => no(Error(e.code === 1 ? 'Location is turned off for this app. You can allow it in your phone’s settings.' : 'No GPS fix yet. Try again with a clear view of the sky.')),
    { enableHighAccuracy: true, timeout: 60000, maximumAge: 15000 });
});
const feet = m => m * 3.28084;
const accText = g => `within ${Math.max(5, Math.round(feet(g.acc) / 5) * 5)} ft`;
const gpsText = g => `${Math.abs(g.lat).toFixed(5)}° ${g.lat < 0 ? 'S' : 'N'}, ${Math.abs(g.lng).toFixed(5)}° ${g.lng < 0 ? 'W' : 'E'}`;

/* ---------- photos in a journal ---------- */
const shotsOf = t => t.shots || [];
function findShot(id) { for (const t of Object.values(appState.trips)) { const s = shotsOf(t).find(x => x.id === id); if (s) return { t, s }; } return null; }
const shotFind = (t, s) => t.sightings.find(x => x.id === s.sightingId);   // empty again if that find was removed
const shotAnimal = (t, s) => { const f = shotFind(t, s); return t.animals.find(a => a.id === (f ? f.animalId : s.animalId)); };
const cameraRow = () => `<section class="snap"><h2>Found sign you can’t place?</h2><p class="hint">Take a photo with a quarter beside it. You can work out what left it later, with no signal.</p><div class="row">
  <label class="btn alt">${CAMERA}<span>Photo a track</span><input type="file" accept="image/*" capture="environment" data-shot="tracks"></label>
  <label class="btn alt">${CAMERA}<span>Photo scat</span><input type="file" accept="image/*" capture="environment" data-shot="scat"></label></div>
  <label class="link">Use a picture already on this phone<input type="file" accept="image/*" data-shot="library"></label></section>`;
async function takeShot(file, how) {
  const t = curTrip(); if (!file || !t) return;
  toast('Saving the photo…');
  const id = newId('shot'), kind = how === 'scat' ? 'scat' : 'tracks';
  try {
    const p = await shrinkPhoto(file); await photoPut(id, p.blob);
    const x = appState.trips[t.id]; if (!x) return photoDrop(id);
    const s = { id, kind, day: ui.day, ts: Date.now(), w: p.w, h: p.h, note: '', f: { park: x.parkId } };
    (x.shots = x.shots || []).push(s); touch(x);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { /* the browser decides */ });
    $('#toast').className = ''; go(id);
    if (how !== 'library' && appState.gps) markShot(id, true);   // an old picture was taken somewhere else
  } catch (e) { toast(e && e.name === 'QuotaExceededError' ? 'This phone is out of space for photos.' : 'That photo could not be saved. Try another one.'); }
}
async function markShot(id, quiet) {
  if (!quiet) toast('Finding your spot…');
  try { const g = await locate(), r = findShot(id); if (!r) return; r.s.gps = g; const f = shotFind(r.t, r.s); if (f && !f.gps) f.gps = g; appState.gps = true; touch(r.t); if (route() === id) { const el = $('#shotgps'); if (el) el.innerHTML = shotGps(r.s); } if (!quiet) toast(`Spot marked, ${accText(g)}.`); }
  catch (e) { toast(e.message); }
}
const shotGps = s => s.gps ? `<p class="spot">${PIN}<span><b>${gpsText(s.gps)}</b><small>${accText(s.gps)}</small></span></p><button class="link" data-act="shotmark">Mark it again</button>` : `<button class="trailbtn" data-act="shotmark">${PIN}Mark this spot</button>`;

const RULERS = { quarter: ['Quarter', .955], card: ['Bank or ID card, long side', 3.37], dollar: ['Dollar bill, long side', 6.14], inch: ['One inch', 1] };
const freshMarks = s => { const { w, h } = s, y = h * .5; return { ref: 'quarter', a: [[w * .12, y], [w * .28, y]], b: [[w * .55, h * .3], [w * .55, h * .7]], set: '' }; };
function measured(s) {
  const m = s.m; if (!m || !m.set.includes('a') || !m.set.includes('b')) return 0;
  const d = q => Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]), r = d(m.a);
  return r > 2 ? d(m.b) / r * RULERS[m.ref][1] : 0;
}
function measureSvg(s) {
  const m = s.m, R = Math.max(s.w, s.h) * .03, c = { a: '#f3c65a', b: '#ff7a3c' };
  const pair = k => { const [[x1, y1], [x2, y2]] = m[k]; return `<g data-pair="${k}"><path d="M${x1} ${y1}L${x2} ${y2}" stroke="#1c1214" stroke-width="${R * .34}"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c[k]}" stroke-width="${R * .18}"/>${[0, 1].map(i => `<g data-grip="${k}${i}" transform="translate(${m[k][i]})"><circle r="${R * 2.1}" fill="transparent"/><circle r="${R}" fill="${c[k]}" fill-opacity=".25" stroke="#1c1214" stroke-width="${R * .36}"/><circle r="${R}" fill="none" stroke="${c[k]}" stroke-width="${R * .2}"/><circle r="${R * .13}" fill="${c[k]}"/></g>`).join('')}</g>`; };
  return `<svg id="measure" viewBox="0 0 ${s.w} ${s.h}" role="img" aria-label="Your photo with two measuring lines"><image data-photo="${s.id}" width="${s.w}" height="${s.h}"/>${pair('a')}${pair('b')}<g id="loupe" hidden></g></svg>`;
}
function measureText(s) {
  const n = measured(s), F = FINDERS[s.kind], m = s.m;
  return n ? `<b>${F.fmt(n)} in</b> from your photo` : m.set.includes('a') ? 'Now drag the orange ends to the edges of what you’re measuring.' : 'Drag the yellow ends to the edges of the object you know.';
}
function dragMarks(e) {
  const grip = e.target.closest && e.target.closest('[data-grip]'), svg = $('#measure'), r = findShot(route()); if (!grip || !svg || !r) return;
  e.preventDefault();
  const { s, t } = r, k = grip.dataset.grip[0], i = +grip.dataset.grip[1], R = Math.max(s.w, s.h), pt = ev => { const q = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; };
  const from = pt(e), start = s.m[k][i].slice(), id = e.pointerId;
  const move = ev => {
    if (ev.pointerId !== id) return;
    const q = pt(ev), x = Math.max(0, Math.min(s.w, start[0] + q[0] - from[0])), y = Math.max(0, Math.min(s.h, start[1] + q[1] - from[1]));
    s.m[k][i] = [Math.round(x), Math.round(y)]; if (!s.m.set.includes(k)) s.m.set += k;
    grip.setAttribute('transform', `translate(${s.m[k][i]})`);
    grip.parentNode.querySelectorAll('path').forEach(p => p.setAttribute('d', `M${s.m[k][0]}L${s.m[k][1]}`));
    // Magnifier in the far corner, so a finger never hides the edge.
    const L = R * .17, cx = x > s.w / 2 ? L * 1.1 : s.w - L * 1.1, cy = L * 1.1, z = 3, lo = $('#loupe');
    lo.removeAttribute('hidden');
    lo.innerHTML = `<clipPath id="lc"><circle cx="${cx}" cy="${cy}" r="${L}"/></clipPath><g clip-path="url(#lc)"><rect width="${s.w}" height="${s.h}" fill="#1c1214"/><image href="${photoUrls[s.id] || ''}" width="${s.w}" height="${s.h}" transform="translate(${cx - x * z} ${cy - y * z}) scale(${z})"/></g><circle cx="${cx}" cy="${cy}" r="${L}" fill="none" stroke="#1c1214" stroke-width="${R * .008}"/><path d="M${cx - L * .3} ${cy}h${L * .6}M${cx} ${cy - L * .3}v${L * .6}" stroke="${k === 'a' ? '#f3c65a' : '#ff7a3c'}" stroke-width="${R * .004}"/>`;
    $('#mtext').innerHTML = measureText(s);
  };
  const end = ev => { if (ev.pointerId !== id) return; removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); applyMeasure(t, s); };
  addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
}
function applyMeasure(t, s) { const n = measured(s); if (n) s.f[FINDERS[s.kind].size] = Math.max(.05, Math.round(n * 100) / 100); touch(t); render(); }

function shotView({ t, s }) {
  const kind = s.kind, F = FINDERS[kind], f = s.f, type = f[F.type], a = shotAnimal(t, s), logged = shotFind(t, s), word = kind === 'scat' ? 'scat' : 'track';
  const shapes = Object.entries(F.types).filter(([k]) => finderList(f, kind, k).length), list = type ? finderList(f, kind, type) : [], sized = list.some(x => x.form[1]);
  const inside = kind === 'scat' && type ? Object.keys(SCAT_IN).filter(c => list.some(x => SCAT[x.k].inside.includes(c))) : [], [lo, hi, step] = sized ? F.range(type) : [];
  if (sized && !s.m) s.m = freshMarks(s);
  return `<div class="topbar"><button class="back" data-act="shotback">‹ ${esc(t.park)}</button></div><div class="wrap shot">
    <h1 class="page">${a ? esc(a.name) : `Mystery ${word}`}</h1>
    <p class="hint">Day ${s.day + 1}, ${dateShort((t.days[s.day] || t.days[0]).date)}${logged ? `. Logged for ${pts(sightingPoints(t, logged))}` : a ? '. Identified, no points' : ''}</p>
    <figure class="photo"><img data-photo="${s.id}" alt="Your photo of the ${word}" width="${s.w}" height="${s.h}"></figure>
    <div id="shotgps">${shotGps(s)}</div>
    <label class="fld"><span>Notes</span><input id="shotnote" type="text" maxlength="200" placeholder="Near the creek, fresh this morning" value="${esc(s.note)}"></label>
    ${logged ? '' : `<div class="seg" role="group" aria-label="What is in the photo">${[['tracks', 'It’s a track'], ['scat', 'It’s scat']].map(([k, n]) => `<button data-act="shotkind" data-v="${k}" aria-pressed="${kind === k}">${n}</button>`).join('')}</div>
    <h2>${F.first}</h2><div class="shapes">${shapes.map(([k, x]) => `<button data-act="shottype" data-v="${k}" aria-pressed="${type === k}">${F.tile(k)}<b>${x.label}</b></button>`).join('')}</div>
    <div id="fnext">${sized ? `<h2>2. ${F.ask(type)}</h2>
      <label class="fld"><span>Measure against</span><select id="shotref">${Object.entries(RULERS).map(([k, [n]]) => `<option value="${k}" ${s.m.ref === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <div class="measure">${measureSvg(s)}</div><p id="mtext" aria-live="polite">${measureText(s)}</p>
      <p class="hint">Nothing in the photo to measure by? Set the size here.</p>
      <div class="slider"><input id="shotsize" type="range" min="${lo}" max="${hi}" step="${step}" value="${f[F.size]}" aria-label="${F.ask(type)}, in inches"><output id="shotsizeOut">${F.fmt(f[F.size])} in</output></div>` : ''}
      ${inside.length > 1 ? `<h3>Can you see what’s in it?</h3><div class="whos">${inside.map(c => `<button class="chip" data-act="shotin" data-v="${c}" aria-pressed="${f.inside === c}">${SCAT_IN[c]}</button>`).join('')}</div>` : ''}
      ${type ? `<h2>${sized ? 3 : 2}. Who it could be</h2>` : ''}<div id="shotres">${type ? shotResults(t, s) : ''}</div></div>`}
    <div class="row"><button class="btn alt" data-act="shotsave">Save photo to this phone</button><button class="btn danger" data-act="shotdel">Delete photo</button></div></div>`;
}
// Points only when the journal plays this kind of sign, and never in Pick an Animal, where one player owns each animal.
const shotScores = (t, s) => tripModes(t)[s.kind] && t.mode !== 'versus' && !drafting(t);
const shotResults = (t, s) => finderResults(s.f, s.kind, k => `<button class="btn alt" data-act="shotpick" data-v="${k}">${shotScores(t, s) ? 'Log it' : 'That’s it'}</button>`);

/* ---------- sharing and files ---------- */
function saveFile(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
async function handOver(file) {   // the phone's share menu where there is one, else a download
  const data = { files: [file] };
  if (navigator.canShare && navigator.canShare(data) && matchMedia('(pointer: coarse)').matches) { try { await navigator.share(data); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'stopped'; } }
  saveFile(file, file.name); return 'saved';
}
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Every marked spot in a journal: finds, plus photos that aren't tied to a find.
function spots(t) {
  const own = new Set(shotsOf(t).map(s => shotFind(t, s)).filter(Boolean).map(f => f.id));
  const kind = f => f === 'scat' ? 'Scat' : f === 'tracks' ? 'Tracks' : 'Seen';
  return [...t.sightings.filter(s => s.gps).map(s => { const a = t.animals.find(x => x.id === s.animalId), p = t.players.find(x => x.id === s.playerId), shot = own.has(s.id) ? shotsOf(t).find(x => x.sightingId === s.id) : null; return { id: s.id, gps: s.gps, a, name: a ? a.name : 'Removed animal', kind: s.form === 'seen' && s.age === 'baby' ? 'Baby seen' : kind(s.form), day: s.day, ts: s.ts, points: sightingPoints(t, s), who: p ? p.name : '', note: shot ? shot.note : '', shot: shot ? shot.id : '' }; }),
    ...shotsOf(t).filter(s => s.gps && !shotFind(t, s)).map(s => { const a = shotAnimal(t, s); return { id: s.id, gps: s.gps, a, name: a ? a.name : `Mystery ${s.kind === 'scat' ? 'scat' : 'track'}`, kind: kind(s.kind), day: s.day, ts: s.ts, points: 0, who: '', note: s.note, shot: s.id }; })].sort((x, y) => x.ts - y.ts);
}
const EXPORTS = {
  gpx: ['GPX', 'application/gpx+xml', t => `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Wildlife Tally Illustrated" xmlns="http://www.topografix.com/GPX/1/1">\n${spots(t).map(s => `  <wpt lat="${s.gps.lat}" lon="${s.gps.lng}"><time>${new Date(s.gps.at).toISOString()}</time><name>${esc(s.name)}</name><desc>${esc([s.kind, s.who, s.note].filter(Boolean).join(', '))}</desc></wpt>`).join('\n')}\n</gpx>\n`],
  geojson: ['GeoJSON', 'application/geo+json', t => JSON.stringify({ type: 'FeatureCollection', features: spots(t).map(s => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [s.gps.lng, s.gps.lat] }, properties: { animal: s.name, found: s.kind, points: s.points, player: s.who, date: t.days[s.day] ? t.days[s.day].date : '', time: new Date(s.gps.at).toISOString(), accuracy_m: s.gps.acc, notes: s.note, park: t.park } })) }, null, 1)],
  csv: ['CSV', 'text/csv', t => { const q = v => { v = String(v); if (/^[=+\-@]/.test(v) && isNaN(v)) v = "'" + v; return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; }; return ['animal,found,latitude,longitude,accuracy_m,time,date,points,player,notes', ...spots(t).map(s => [s.name, s.kind, s.gps.lat, s.gps.lng, s.gps.acc, new Date(s.gps.at).toISOString(), t.days[s.day] ? t.days[s.day].date : '', s.points, s.who, s.note].map(q).join(','))].join('\r\n') + '\r\n'; }]
};

/* ---------- map and photos tab ---------- */
let hereFix = null;
function mapSvg(t, list) {
  const pts_ = list.map(s => s.gps).concat(hereFix ? [hereFix] : []), W = 600, H = 460, P = 58;
  const mLat = 111320, lat0 = pts_.reduce((n, g) => n + g.lat, 0) / pts_.length, mLng = Math.max(1, mLat * Math.cos(lat0 * Math.PI / 180));
  const lng0 = pts_[0].lng, un = g => { let d = g.lng - lng0; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };   // parks near the date line
  const X = pts_.map(g => un(g) * mLng), Y = pts_.map(g => (g.lat - lat0) * mLat), mid = v => (Math.min(...v) + Math.max(...v)) / 2, span = v => Math.max(...v) - Math.min(...v);
  const k = Math.min((W - 2 * P) / Math.max(span(X), 120), (H - 2 * P - 20) / Math.max(span(Y), 90)), cx = mid(X), cy = mid(Y), at = i => [W / 2 + (X[i] - cx) * k, H / 2 - 8 - (Y[i] - cy) * k];
  const mile = 1609.344, unit = W * .3 / k > mile * .5 ? [mile, 'mi'] : [.3048, 'ft'], raw = W * .3 / k / unit[0], p10 = 10 ** Math.floor(Math.log10(raw)), nice = [5, 2, 1].map(n => n * p10).find(n => n <= raw) || p10, bar = nice * unit[0] * k;
  const grid = []; for (let x = W / 2 % bar; x < W; x += bar) grid.push(`M${x} 0V${H}`); for (let y = H / 2 % bar; y < H; y += bar) grid.push(`M0 ${y}H${W}`);
  return `<svg class="map" viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of ${list.length} marked ${list.length === 1 ? 'spot' : 'spots'}, north at the top"><rect width="${W}" height="${H}" fill="#dfe3bd"/><path d="${grid.join('')}" stroke="#8d9a66" stroke-width="1" opacity=".55"/>
    ${list.length > 1 ? `<path d="M${list.map((_, i) => at(i).map(n => n.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="#7a4a22" stroke-width="2.5" stroke-dasharray="3 8" stroke-linecap="round"/>` : ''}
    ${list.map((s, i) => { const [x, y] = at(i), sp = s.a && speciesOf(s.a); return `<g class="pin" data-act="spot" data-v="${s.id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><path d="M0 0L-13 -20H13Z" fill="#3b2415"/><circle cy="-34" r="23" fill="#f8efd9" stroke="#3b2415" stroke-width="4"/>${sp ? `<clipPath id="c${i}"><circle cy="-34" r="21"/></clipPath><image href="img/plates/${LIGHT.has(sp.art) ? '' : 'small/'}${sp.art}.webp" x="-23" y="-57" width="46" height="46" preserveAspectRatio="xMidYMid slice" clip-path="url(#c${i})"/>` : '<text y="-25" text-anchor="middle" font-size="26">?</text>'}</g>`; }).join('')}
    ${hereFix ? (([x, y]) => `<circle cx="${x}" cy="${y}" r="15" fill="#2b6cb0" opacity=".25"/><circle cx="${x}" cy="${y}" r="7.5" fill="#2b6cb0" stroke="#fff" stroke-width="3"/>`)(at(list.length)) : ''}
    <g transform="translate(${W - 34} 44)"><path d="M0 -30L10 6L0 -2L-10 6Z" fill="#3b2415"/><text y="26" text-anchor="middle" font-size="19">N</text></g>
    <g transform="translate(16 ${H - 18})"><path d="M0 -8V0H${bar}V-8" fill="none" stroke="#3b2415" stroke-width="3"/><text x="${bar + 9}" y="2" font-size="19">${nice} ${unit[1]}</text></g></svg>`;
}
function fieldView(t) {
  const list = spots(t), shots = shotsOf(t).slice().sort((a, b) => b.ts - a.ts);
  return `<h2>Where you found them</h2>${list.length || hereFix ? `<div class="mapbox">${mapSvg(t, list)}</div><p class="hint">${list.length ? 'Tap a pin to see it. ' : ''}This is a plain grid, so it works with no signal. For trails and terrain, open the file below in a map app.</p>` : `<div class="empty">${PIN}<p>No spots marked yet. Turn on “Mark this spot” when you log a find. It works with no signal.</p></div>`}
    <button class="btn alt" data-act="here">Show where I am</button>
    ${list.length ? `<ol class="spots">${list.map(s => `<li id="at-${s.id}">${s.a ? animalImg(s.a) : `<span class="plate noart">${glyph('cat')}</span>`}<span><b>${esc(s.name)}</b><small>${esc([s.kind, `Day ${s.day + 1}`, s.who].filter(Boolean).join(', '))}</small><small>${gpsText(s.gps)}, ${accText(s.gps)}</small></span>${s.shot ? `<a class="link" href="#${s.shot}">Photo</a>` : ''}</li>`).join('')}</ol>
    <h3>Take it to a map or GIS</h3><div class="row">${Object.entries(EXPORTS).map(([k, [n]]) => `<button class="btn alt" data-act="export" data-v="${k}">${n}</button>`).join('')}</div><p class="hint">GPX suits trail apps, GeoJSON suits ArcGIS and QGIS, and CSV opens in a spreadsheet. Think twice before posting dens, nests or rare animals.</p>` : ''}
    <h2>Track and scat photos</h2>${shots.length ? `<div class="grid">${shots.map(s => { const a = shotAnimal(t, s); return `<a class="card" href="#${s.id}"><img class="plate" data-photo="${s.id}" alt=""><span class="cap"><b>${a ? esc(a.name) : `Mystery ${s.kind === 'scat' ? 'scat' : 'track'}`}</b><small>Day ${s.day + 1}${shotFind(t, s) ? ', logged' : ''}</small></span></a>`; }).join('')}</div>` : '<p>No photos yet.</p>'}${cameraRow()}`;
}
