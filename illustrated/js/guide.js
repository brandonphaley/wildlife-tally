// Field guide: browsing, the track finder and the species pages.
const CLASSES = { mammal: 'Mammals', bird: 'Birds', reptile: 'Reptiles', fish: 'Fish' };
// These drawings are light enough that cards use the full file. Every other one has a copy in small/.
const LIGHT = new Set('alligator baldeagle blackprairiedog bluewhale bottlenose boxturtle brownpelican collared commondolphin condor cottontail desertbighorn elk2 frigatebird goldeneagle graywhale greenturtle harlequin hawksbill hornedlizard hornedpuffin humpback murrelet muskox nene noddy nspotted nutcracker osprey panther peregrine pinyonjay porpoise puffin pupfish roadrunner rocksquirrel2 seaotter2 sootytern stellersjay swiftfox tortoise trogon tuftedpuffin whiteside willowptarmigan'.split(' '));
const plate = (sp, cls = '', eager) => sp
  ? `<img class="plate ${cls}" src="img/plates/${eager || LIGHT.has(sp.art) ? '' : 'small/'}${sp.art}.webp" alt="" ${eager ? '' : 'loading="lazy"'} decoding="async">`
  : `<span class="plate noart ${cls}">${glyph('dog')}</span>`;
// Every park entry that points at a species: [{park, animal}]
const RANGE = {};
Object.values(PARKS).forEach(park => park.animals.forEach(animal => { const k = speciesKey(animal); if (k) (RANGE[k] = RANGE[k] || []).push({ park, animal }); }));
const PARK_LIST = Object.values(PARKS).sort(byName);
const parkOptions = (sel, all) => (all ? `<option value="">All parks</option>` : '') + PARK_LIST.map(p => `<option value="${p.id}" ${p.id === sel ? 'selected' : ''}>${esc(p.name)}</option>`).join('');

function guideMatches(g) {
  const q = g.q.trim().toLowerCase();
  return Object.entries(SPECIES).filter(([k, s]) =>
    (!g.park || (RANGE[k] || []).some(r => r.park.id === g.park)) && (!g.cls || s.cls === g.cls) && (!g.hab || s.hab.includes(g.hab)) &&
    (!q || (s.n + ' ' + s.sci).toLowerCase().includes(q))).sort((a, b) => a[1].n.localeCompare(b[1].n));
}
function guideGrid(g) {
  const list = guideMatches(g);
  return `<p class="count">${list.length} ${list.length === 1 ? 'animal' : 'animals'}</p>` + (list.length
    ? `<div class="grid">${list.map(([k, s]) => `<a class="card" href="#sp-${k}">${plate(s)}<span class="cap"><b>${esc(s.n)}</b></span></a>`).join('')}</div>`
    : `<div class="empty">${glyph('fowl')}<p>Nothing matches. Try another habitat or park.</p></div>`);
}
function guideView(g) {
  return `<header class="hero short">${SCENE(g.park || 'rocky-mountain')}<div class="hero-text"><h1>Field Guide</h1><p>Tracks, sign and habitat for ${Object.keys(SPECIES).length} animals</p></div></header>
  <div class="wrap">
    <a class="finder-link" href="#tracks"><span class="prints">${printTile('cat')}${printTile('hoof')}${printTile('hand')}</span><span><b>What made this track?</b>Match a print by shape and size</span></a>
    <a class="finder-link" href="#scat"><span class="prints">${scatTile('rope')}${scatTile('pellet')}${scatTile('curl')}</span><span><b>Who left this scat?</b>Match it by look, size and what’s in it</span></a>
    <div class="filters">
      <label class="fld"><span>Search</span><input id="gq" type="search" placeholder="Wolf, heron, otter" value="${esc(g.q)}" autocomplete="off"></label>
      <label class="fld"><span>Park</span><select id="gpark">${parkOptions(g.park, true)}</select></label>
    </div>
    <div class="seg" role="group" aria-label="Kind of animal">${[['', 'All'], ...Object.entries(CLASSES)].map(([k, n]) => `<button data-act="gcls" data-v="${k}" aria-pressed="${g.cls === k}">${n}</button>`).join('')}</div>
    <div class="habs" role="group" aria-label="Habitat">${Object.entries(HABITATS).map(([k, n]) => `<button data-act="ghab" data-v="${k}" aria-pressed="${g.hab === k}">${habIcon(k)}<span>${n}</span></button>`).join('')}</div>
    <div id="guideGrid">${guideGrid(g)}</div>
    <p class="fine"><a href="#credits">Where the art and the field notes come from</a></p>
  </div>`;
}

/* ---------- track and scat finders: only animals on the chosen park's list ---------- */
// The park in play: the one picked here or the journal just open, else the latest journal's.
function finderPark(f) {
  if (PARKS[f.park]) return f.park;
  const t = Object.values(appState.trips).filter(x => PARKS[x.parkId]).sort((a, b) => (b.lastModified || 0) - (a.lastModified || 0))[0];
  return t ? t.parkId : '';
}
// [{k, s, name}], under the name the park's list uses
function parkSpecies(id) {
  const out = new Map();
  (PARKS[id] ? PARKS[id].animals : []).forEach(a => { const k = speciesKey(a); if (k) out.set(k, { k, s: SPECIES[k], name: out.has(k) ? SPECIES[k].n : a.name }); });
  return [...out.values()];
}
const FINDERS = {
  tracks: { title: 'What made this track?', types: TRACK_TYPES, forms: k => SPECIES[k].tr ? [SPECIES[k].tr] : [], tile: printTile, type: 'type', size: 'size', first: '1. Closest shape', none: 'cat',
    range: () => [.25, 12, .25], fmt: fmtIn, ask: () => 'Length, not counting claws' },
  scat: { title: 'Who left this scat?', types: SCAT_TYPES, forms: k => SCAT[k] ? SCAT[k].forms : [], tile: scatTile, type: 'stype', size: 'ssize', first: '1. Closest look', none: 'dog',
    range: t => { const m = Math.max(...Object.values(SCAT).flatMap(x => x.forms).filter(x => x[0] === t).map(x => x[1])); return t === 'pat' ? [2, 16, 1] : [.125, Math.ceil(m * 1.5 * 4) / 4, .125]; }, fmt: fmt8, ask: t => SCAT_TYPES[t].ask }
};
const finderList = (f, kind, type) => parkSpecies(finderPark(f)).map(x => ({ ...x, form: FINDERS[kind].forms(x.k).find(q => q[0] === type) })).filter(x => x.form);
// Keep the picked type and size possible in this park.
function fitFinder(f, kind, snap) {
  const F = FINDERS[kind], type = f[F.type]; if (!type) return;
  const sizes = finderList(f, kind, type).map(x => x.form[1]), some = sizes.filter(Boolean).sort((a, b) => a - b);
  if (!sizes.length) { f[F.type] = ''; f.inside = ''; return; }
  const [lo, hi, step] = F.range(type), v = f[F.size];
  if (some.length && (snap || !v || v > some[some.length - 1] * 1.4 || v < some[0] * .6)) f[F.size] = Math.max(lo, Math.min(hi, Math.round(some[some.length >> 1] / step) * step));
}
function finderResults(f, kind, extra) {
  const F = FINDERS[kind], type = f[F.type], size = f[F.size];
  if (!type) return `<div class="empty">${glyph(F.none)}<p>Pick the one that looks closest.</p></div>`;
  const list = finderList(f, kind, type).filter(x => kind !== 'scat' || !f.inside || SCAT[x.k].inside.includes(f.inside))
    .map(x => ({ ...x, rare: kind === 'scat' && SCAT_RARE.has(x.k), off: x.form[1] ? Math.abs(Math.log(x.form[1] / size)) : 0 })).sort((a, b) => a.rare - b.rare || a.off - b.off || a.name.localeCompare(b.name));
  return list.map(({ k, s, name, form, off, rare }) => {
    const note = kind === 'scat' ? s.scat : form[1] ? `${fmtIn(form[1])} × ${fmtIn(form[2])} in` : 'Any size';
    const card = `<a class="match" href="#sp-${k}">${plate(s)}<span><b>${esc(name)}</b><small>${esc(note)}</small><em class="${!rare && form[1] && off < .25 ? 'good' : ''}">${rare ? 'Seldom found' : !form[1] ? 'Look matches' : off < .25 ? 'Strong match' : off < .55 ? 'Possible' : form[1] > size ? 'Usually bigger' : 'Usually smaller'}</em></span></a>`;
    return extra ? `<div class="matchrow">${card}${extra(k)}</div>` : card;
  }).join('');
}
function finderPreview(f, kind) {
  const F = FINDERS[kind], type = f[F.type]; if (!type) return '';
  return `<div class="ground g-mud">${kind === 'scat' ? scatCard([type, f[F.size]]) : trackCard([type, TRACK_NOSIZE.has(type) ? 0 : f.size, f.size * (TRACK_RATIO[type] || .85)])}</div>`;
}
const TRACK_NOSIZE = new Set(['snake', 'flipper']);
const TRACK_RATIO = {};
Object.values(SPECIES).forEach(s => { if (s.tr && s.tr[1] && !TRACK_RATIO[s.tr[0]]) TRACK_RATIO[s.tr[0]] = s.tr[2] / s.tr[1]; });
function finderView(f, kind) {
  const F = FINDERS[kind], park = finderPark(f);
  fitFinder(f, kind);
  const type = f[F.type], who = t => { const n = finderList(f, kind, t).map(x => x.name); return n.length > 3 ? `${n.slice(0, 2).join(', ')} and ${n.length - 2} more` : n.join(', '); };
  const shapes = Object.entries(F.types).filter(([k]) => finderList(f, kind, k).length), sized = type && finderList(f, kind, type).some(x => x.form[1]);
  const inside = kind === 'scat' && type ? Object.keys(SCAT_IN).filter(c => finderList(f, kind, type).some(x => SCAT[x.k].inside.includes(c))) : [];
  const [lo, hi, step] = sized ? F.range(type) : [], n = sized ? 3 : 2;
  return `${park ? `<header class="hero short">${SCENE(park)}<div class="hero-text"><h1>${F.title}</h1><p>${esc(PARKS[park].name)}</p></div></header>` : ''}<div class="wrap">
    ${park ? '' : `<h1 class="page">${F.title}</h1>`}
    <label class="fld"><span>Where are you?</span><select id="fpark" data-kind="${kind}">${park ? '' : '<option value="">Choose your park</option>'}${parkOptions(park)}</select></label>
    ${kind === 'scat' ? '<p class="hint caution"><b>Look, don’t touch.</b> Scat can carry disease, and raccoon latrines are the worst for it.</p>' : ''}
    ${!park ? `<div class="empty">${glyph(F.none)}<p>Choose a park to see what lives there.</p></div>` : `<h2>${F.first}</h2>
    <div class="shapes">${shapes.map(([k, t]) => `<button data-act="fshape" data-v="${kind}|${k}" aria-pressed="${type === k}">${F.tile(k)}<b>${t.label}</b><small>${esc(who(k))}</small></button>`).join('')}</div>
    <div id="fnext">${sized ? `<h2 id="fsize-h">2. ${F.ask(type)}</h2>
    <div class="slider"><input id="fsize" data-kind="${kind}" type="range" min="${lo}" max="${hi}" step="${step}" value="${f[F.size]}" aria-labelledby="fsize-h"><output id="fsizeOut">${F.fmt(f[F.size])} in</output></div>` : ''}
    <div id="fprev">${finderPreview(f, kind)}</div>
    ${type === 'owl' ? '<p class="hint">Owls cough these up. They aren’t scat, but they tell you who’s roosting above.</p>' : ''}
    ${inside.length > 1 ? `<h3>Can you see what’s in it?</h3><div class="whos">${inside.map(c => `<button class="chip" data-act="fin" data-v="${c}" aria-pressed="${f.inside === c}">${SCAT_IN[c]}</button>`).join('')}</div>` : ''}
    ${type ? `<h2>${n}. Who it could be</h2>` : ''}<div id="fres">${finderResults(f, kind)}</div></div>`}
  </div>`;
}

function dayDial(time) {
  const lab = ['Dawn', 'Day', 'Dusk', 'Night'], word = ['Rarely', 'Some', 'Often', 'Peak'];
  return `<div class="dial">${lab.map((l, i) => { const v = +time[i]; return `<div class="${v === 3 ? 'peak' : ''}"><svg viewBox="0 0 60 44" aria-hidden="true"><rect width="60" height="44" fill="${['#efb27c', '#a9cbc4', '#d9835a', '#2b3a23'][i]}"/>${i === 3 ? '<path d="M36 10a11 11 0 1 0 8 19a13 13 0 0 1-8-19z" fill="#f6efdc"/>' : `<circle cx="30" cy="${i === 1 ? 17 : 32}" r="10" fill="#fff0b8"/>`}<path d="M0 ${i === 1 ? 38 : 34}q15-5 30-1t30-1v12H0z" fill="${i === 3 ? '#141d10' : '#3d5230'}"/></svg><b>${l}</b><span class="pips">${[1, 2, 3].map(n => `<i class="${n <= v ? 'on' : ''}"></i>`).join('')}</span><small>${word[v]}</small></div>`; }).join('')}</div>`;
}
function speciesView(k, parkId) {
  const s = SPECIES[k];
  if (!s) return `<div class="wrap"><div class="empty"><p>No field notes for that one.</p><a class="btn" href="#guide">Open the Field Guide</a></div></div>`;
  const gr = groundFor(k), range = RANGE[k] || [], here = range.filter(r => r.park.id === parkId), T = s.tr && TRACK_TYPES[s.tr[0]];
  const kin = s.tr ? Object.entries(SPECIES).filter(([q, o]) => q !== k && o.tr && o.tr[0] === s.tr[0] && o.tr[1] && s.tr[1] && o.art !== s.art).sort((a, b) => Math.abs(a[1].tr[1] - s.tr[1]) - Math.abs(b[1].tr[1] - s.tr[1])).slice(0, 4) : [];
  return `<div class="topbar"><button class="back" data-act="back">‹ Back</button></div>
  <article class="species">
    <figure class="hero-plate"><div class="bigposter">${plate(s, '', true)}<div class="ptitle"><h1>${esc(s.n)}</h1><p>${esc(s.sci)}</p></div></div>${s.rel ? `<figcaption>${esc(s.rel)}.</figcaption>` : ''}</figure>
    <div class="wrap">
      <div class="facts"><div><small>Size</small>${esc(s.size)}</div><div><small>When</small>${esc(s.season)}</div><div class="far"><small>Stay back</small><b>${s.far} yards</b></div></div>
      <section class="tracking"><h2>Tracking</h2>
        ${s.tr ? `<div class="ground g-${gr}">${trackCard(s.tr, gr)}</div>
          ${s.tr[1] ? `<p class="measure"><b>${fmtIn(s.tr[1])} in</b> long <b>${fmtIn(s.tr[2])} in</b> wide</p>` : ''}
          <p>${esc(s.tr[4])}</p>
          ${trailStrip(s.tr[0]) ? `<div class="ground strip g-${gr}">${trailStrip(s.tr[0], gr)}</div>` : ''}<p class="stride">${esc(s.tr[3])}</p>`
        : `<p class="lead">${esc(s.spot)}</p>`}
        ${s.seton ? `<figure class="seton"><img src="img/plates/tk_${s.seton}.webp" alt="Drawing of ${esc(s.n)} tracks" loading="lazy"><figcaption>Track drawing by Ernest Thompson Seton, 1918</figcaption></figure>` : ''}
        <div class="signs">${s.scat ? `<div><h3>Scat</h3>${SCAT[k] ? `<div class="ground g-${gr}">${scatCard(SCAT[k].forms[0], gr)}</div>` : ''}<p>${esc(s.scat)}</p></div>` : ''}<div><h3>Other sign</h3><p>${esc(s.sign)}</p></div><div><h3>Easy to confuse</h3><p>${esc(s.like)}</p></div></div>
        ${kin.length ? `<h3>Similar prints</h3><div class="kin">${kin.map(([q, o]) => `<a href="#sp-${q}"><span class="kp">${printTile(o.tr[0], groundFor(q))}</span><b>${esc(o.n)}</b><small>${fmtIn(o.tr[1])} × ${fmtIn(o.tr[2])} in</small></a>`).join('')}</div>` : ''}
      </section>
      <section><h2>Habitat</h2>
        <div class="habband">${s.hab.map(h => `<div>${habIcon(h, true)}<span>${HABITATS[h]}</span></div>`).join('')}</div>
        <p>${esc(s.habitat)}</p><h3>Where to look</h3><p>${esc(s.look)}</p><h3>When it moves</h3>${dayDial(s.time)}
      </section>
      <section><h2>In the parks</h2><div class="range">${range.slice().sort((a, b) => (b.park.id === parkId) - (a.park.id === parkId) || byName(a.park, b.park)).map(r => `<div class="${here.includes(r) ? 'here' : ''}">${SCENE(r.park.id, true)}<span><b>${esc(r.park.name)}</b>${r.animal.name !== s.n ? `<small>Listed as ${esc(r.animal.name)}</small>` : ''}${r.animal.subtitle ? `<small>${esc(r.animal.subtitle)}</small>` : ''}</span><em>${r.animal.points}<small>pts</small></em></div>`).join('')}</div></section>
      <p class="fine">If the park posts a longer viewing distance, follow the park.</p>
    </div>
  </article>`;
}
function creditsView() {
  return `<div class="topbar"><a href="#guide" class="back">‹ Field Guide</a></div><div class="wrap prose"><h1 class="page">Art and notes</h1>
  <p>The park posters, habitat pictures and tracks were made for this app in the style of the WPA park posters of the 1930s. The animals are public domain natural history drawings and paintings, most of them from the 1800s and early 1900s, scanned by the Biodiversity Heritage Library. For this app they were cleaned up, with the old paper taken out and the color and line work brought back. The animals on the park posters are cut from the same plates.</p>
  <h2>Landscapes</h2><p>Many of the park posters are drawn from the real shape of the land. Elevation data comes from Terrain Tiles on AWS, which draws on USGS 3DEP and SRTM, ArcticDEM, GMTED2010 and ETOPO1. The rest are composed by hand from each park’s landmarks, so they are impressions and not maps.</p>
  <h2>Animal art</h2><ul>
  <li>Edward W. Nelson, <i>Wild Animals of North America</i>, 1918. Paintings by Louis Agassiz Fuertes, track drawings by Ernest Thompson Seton.</li>
  <li>John James Audubon, <i>The Birds of America</i>, octavo edition, 1840s.</li>
  <li>John James Audubon and John Bachman, <i>The Quadrupeds of North America</i>, 1849–1854.</li>
  <li>Chester A. Reed, <i>The Bird Book</i>, 1915.</li>
  <li>John George Wood, <i>Animate Creation</i>, 1880s.</li>
  <li>A. K. Fisher, <i>The Hawks and Owls of the United States</i>, 1893.</li>
  <li>John Cassin, <i>Illustrations of the Birds of California, Texas, Oregon, British and Russian America</i>.</li>
  <li>William Leon Dawson, <i>The Birds of California</i>, 1923.</li>
  <li>Charles M. Scammon, <i>The Marine Mammals of the North-western Coast</i>, 1874.</li>
  <li>Frederick W. True, <i>A Review of the Family Delphinidae</i>, 1889.</li>
  <li>John Edwards Holbrook, <i>North American Herpetology</i>.</li>
  <li>Albert M. Reese, <i>The Alligator and Its Allies</i>, 1915.</li>
  <li>Charles Hamilton Smith, <i>The Natural History of Horses</i>, 1841.</li>
  <li>Henry E. Dresser, <i>A History of the Birds of Europe</i>.</li>
  <li>Raymond L. Ditmars, <i>The Reptile Book</i>, 1915.</li>
  <li>Scott B. Wilson and A. H. Evans, <i>Aves Hawaiienses</i>, 1890s, and Walter Rothschild, <i>The Avifauna of Laysan</i>, 1893–1900.</li>
  <li>John Gould, <i>A Monograph of the Trogonidae</i>, 1830s.</li>
  <li><i>Brehms Tierleben</i>, 4th edition, 1910s and 1920s.</li>
  <li>Samuel Garman, <i>The Cyprinodonts</i>, 1895.</li></ul>
  <p>Where no plate of the exact animal was used, the page says which relative is shown.</p>
  <h2>Field notes</h2><p>Viewing distances follow National Park Service and NOAA Fisheries guidance. Track and scat sizes are typical for adults; real ones vary with age, speed and ground. The notes are a starting point for tracking, so double-check anything that matters with a ranger or a printed guide.</p></div>`;
}
