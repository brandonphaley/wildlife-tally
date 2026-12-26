// Scat types, sizes and pictures. The art is one sheet, img/tracks/scat.webp: 4 columns of 480 × 360, painted by scat.py.
// at: place on the sheet. unit: how many sheet pixels the measured size covers (0 = no size to match).
const SCAT_TYPES = {
  rope:   { at: 0, unit: 60, label: 'Twisted, pointed ends', ask: 'How thick' },
  seg:    { at: 1, unit: 62, label: 'In segments, blunt ends', ask: 'How thick' },
  tube:   { at: 2, unit: 84, label: 'Smooth, even tube', ask: 'How thick' },
  loose:  { at: 3, unit: 0, label: 'Loose, messy pile' },
  pellet: { at: 4, unit: 62, label: 'Oval pellets', ask: 'How long is one' },
  ball:   { at: 5, unit: 50, label: 'Round little balls', ask: 'How wide is one' },
  apple:  { at: 6, unit: 96, label: 'Big, grassy balls', ask: 'How wide is one' },
  pat:    { at: 7, unit: 392, label: 'Flat, soft pat', ask: 'How wide' },
  grain:  { at: 8, unit: 0, label: 'Tiny dark grains' },
  bean:   { at: 9, unit: 82, label: 'Curved like cashews', ask: 'How long is one' },
  curl:   { at: 10, unit: 112, label: 'Dry curls, white tip', ask: 'How long is one' },
  splash: { at: 11, unit: 0, label: 'White splash' },
  owl:    { at: 12, unit: 206, label: 'Gray lump of fur and bone', ask: 'How long' },
  cap:    { at: 13, unit: 0, label: 'Dark with a chalky tip' }
};
const SCAT_IN = { h: 'Hair or bone', b: 'Berries or seeds', i: 'Insect bits', f: 'Fish or shell', p: 'Grass or wood' };
// species: 'type size, type size | what is in it'. Sizes are inches, typical adult. Animals whose scat nobody finds on land are left out.
const SCAT = {};
Object.entries({
  grizzly: 'tube 2, loose|hbp', brownbear: 'tube 2.25, loose|hbfp', blackbear: 'tube 1.25, loose|hbp',
  wolf: 'rope 1.25|h', coyote: 'rope .9|hb', redfox: 'rope .5|hbi', cascadefox: 'rope .5|hbi', grayfox: 'rope .5|hb', kitfox: 'rope .4|hi', swiftfox: 'rope .4|hi', islandfox: 'rope .4|hbi',
  lion: 'seg 1.25|h', panther: 'seg 1.25|h', bobcat: 'seg .75|h', lynx: 'seg .75|h',
  wolverine: 'rope 1|h', badger: 'rope .6|h', marten: 'rope .3|hb', fisher: 'rope .5|h', mink: 'rope .3|hf', ferret: 'rope .25|h', mongoose: 'rope .3|hbi',
  otter: 'loose|f', seaotter: 'loose|f', skunk: 'tube .5|i', islandskunk: 'tube .25|i', hognose: 'tube .5|i', ringtail: 'rope .3|bi', raccoon: 'tube .75|bf', coati: 'tube .75|bi', opossum: 'tube .75|hbi', armadillo: 'ball 1|i',
  bison: 'pat 12|p', muskox: 'pellet .6, pat 6|p', elk: 'pellet .75, pat 5|p', rooseveltelk: 'pellet .75, pat 5|p', moose: 'pellet 1.25, pat 8|p', caribou: 'pellet .5, pat 4|p',
  muledeer: 'pellet .5|p', blacktail: 'pellet .5|p', whitetail: 'pellet .5|p', deerglacier: 'pellet .5|p', pronghorn: 'pellet .5|p',
  bighorn: 'pellet .5|p', desertbighorn: 'pellet .5|p', sierrabighorn: 'pellet .5|p', dallsheep: 'pellet .5|p', mtngoat: 'pellet .5|p',
  burro: 'apple 2|p', wildhorse: 'apple 2.25|p', javelina: 'tube 1, loose|bp', hog: 'tube 1.25|bp',
  beaver: 'ball 1|p', porcupine: 'bean 1|p', marmot: 'rope .5|p', hoarymarmot: 'rope .6|p', olympicmarmot: 'rope .6|p', groundhog: 'rope .5|p', muskrat: 'pellet .5|p',
  prairiedog: 'pellet .5|p', blackprairiedog: 'pellet .5|p', arcticsquirrel: 'grain|p', chipmunk: 'grain|bp', squirrel: 'grain|bp', douglas: 'grain|bp', rocksquirrel: 'grain|bp', kaibab: 'grain|bp', goldenmantled: 'grain|bp', antelopesquirrel: 'grain|bp', graysquirrel: 'grain|bp', foxsquirrel: 'grain|bp', redsquirrel: 'grain|bp', krat: 'grain|bp', bat: 'grain|i',
  pika: 'ball .125|p', hare: 'ball .5|p', jackrabbit: 'ball .5|p', marshrabbit: 'ball .375|p', cottontail: 'ball .25|p',
  harborseal: 'loose|f', furseal: 'loose|f', sealion: 'loose|f', stellersealion: 'loose|f', elephantseal: 'loose|f', walrus: 'loose|f', fruitbat: 'loose|b',
  graygowl: 'owl 3.5, splash|h', owls: 'owl 2.5, splash|h', spottedowl: 'owl 2, splash|h', nspottedowl: 'owl 2, splash|h', barredowl: 'owl 2.5, splash|h', pueo: 'owl 1.75, splash|h', burrowingowl: 'owl 1.25, splash|hi',
  turkey: 'curl 2|p', grouse: 'curl 1|p', ptarmigan: 'curl 1|p', willowptarmigan: 'curl 1|p', quail: 'curl .5|p', chukar: 'curl 1|p', nene: 'tube .375|p', swan: 'tube .75|p',
  roadrunner: 'cap|hi', snake: 'cap|h', collared: 'cap|i', gila: 'cap|h', alligator: 'tube 1.5|hf', crocodile: 'tube 1.5|hf', hornedlizard: 'pellet .75|i', tortoise: 'tube .5|p', boxturtle: 'tube .375|bp', pileated: 'loose|i', woodduck: 'loose|p'
}).forEach(([k, v]) => { const [forms, inside] = v.split('|'); SCAT[k] = { forms: forms.split(', ').map(f => { const [type, size] = f.split(' '); return [type, +size || 0]; }), inside }; });
'baldeagle goldeneagle osprey peregrine prairiefalcon snailkite condor hawaiianhawk redtail turkeyvulture raven jay stellersjay pinyonjay grayjay nutcracker scrubjay bluejay crane harlequin gull wading reddishegret spoonbill woodstork tuftedpuffin hornedpuffin booby brownpelican noddy'.split(' ').forEach(k => { SCAT[k] = { forms: [['splash', 0]], inside: '' }; });

// Buried, dropped in water or gone by morning: listed last.
const SCAT_RARE = new Set(['badger', 'groundhog', 'ferret', 'beaver', 'seaotter', 'elephantseal', 'walrus', 'gila', 'opossum']);

// Inches to the nearest eighth.
const fmt8 = v => { const n = Math.round(v * 8), w = Math.floor(n / 8), q = ['', '1/8', '¼', '3/8', '½', '5/8', '¾', '7/8'][n % 8]; return (w || !q ? w : '') + (w && q.length > 1 ? ' ' : '') + q; };
// One picture from the sheet, filling the box x, y, w, h.
const scatImg = (type, x, y, w, h) => { const n = SCAT_TYPES[type].at; return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${n % 4 * 480} ${(n >> 2) * 360} 480 360"><image href="img/tracks/scat.webp" width="1920" height="1440"/></svg>`; };
const scatTile = (type, ground = 'mud') => `<svg class="ptile stile g-${ground}" viewBox="0 0 120 90" aria-hidden="true">${scatImg(type, 3, 2, 114, 85.5)}</svg>`;
// The scat at true size beside a US quarter and an inch bar.
function scatCard([type, size], ground = 'mud') {
  const T = SCAT_TYPES[type];
  if (!size || !T.unit) return `<svg class="trackcard" viewBox="0 0 300 200" role="img" aria-label="${T.label}">${scatImg(type, 25, 8, 250, 187.5)}</svg>`;
  const s = 190 / 480 * T.unit / size, q = .955 * s, span = s < 26 ? 6 : 1, L = span * s;   // s: card units per inch
  const coin = q <= 84 ? `<g transform="translate(248 ${160 - q / 2})"><circle r="${q / 2}" cx="2.5" cy="2.5" fill="#1c1214" opacity=".45"/><circle r="${q / 2}" fill="#d8d4c4" stroke="#1c1214" stroke-width="1.5"/><circle r="${q / 2 * .84}" fill="none" stroke="#8c8778"/>${q > 24 ? `<text y="4" text-anchor="middle">25¢</text>` : ''}</g>` : '';
  const bar = L <= 190 ? `<g transform="translate(${290 - L} 170)"><rect width="${L}" height="20" fill="#f3c65a" stroke="#1c1214" stroke-width="1.5"/>${L > 26 ? `<text x="${L / 2}" y="13.5" text-anchor="middle">${span} in</text>` : ''}</g>` : '';
  return `<svg class="trackcard" viewBox="0 0 300 200" role="img" aria-label="${T.label}, about ${fmt8(size)} inches ${T.ask.replace(/^How | is one/g, '')}">${scatImg(type, 4, 14, 190, 142.5)}${coin}${bar}</svg>`;
}
