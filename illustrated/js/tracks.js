// Track drawings, made from code so they stay sharp at any size.
// Each glyph is drawn in a unit box (0..1 wide, 0..1 tall, toes up), then scaled to the animal's real track size.
const TRACK_TYPES = {
  dog:   { label:'Four toes with claws', group:'Dogs & foxes', gait:'line' },
  cat:   { label:'Round, no claws', group:'Cats', gait:'line' },
  bear:  { label:'Big and flat, five toes', group:'Bears', gait:'walk' },
  weasel:{ label:'Five toes, wide', group:'Weasel family', gait:'pairs' },
  otter: { label:'Five toes, webbed', group:'Otters', gait:'slide' },
  skunk: { label:'Small, five toes in a row', group:'Skunks', gait:'walk' },
  hand:  { label:'Like a tiny hand', group:'Raccoons', gait:'pairs' },
  hoof:  { label:'Pointed heart', group:'Deer family', gait:'line' },
  block: { label:'Blunt, blocky pair', group:'Sheep', gait:'line' },
  goat:  { label:'Pair that spreads in a V', group:'Goats', gait:'line' },
  round: { label:'Two half-moons', group:'Bison', gait:'walk' },
  equid: { label:'One undivided hoof', group:'Burros', gait:'walk' },
  beaver:{ label:'Big webbed foot', group:'Beavers', gait:'drag' },
  porky: { label:'Pebbly oval, claw dots', group:'Porcupines', gait:'drag' },
  rodent:{ label:'Small, four or five toes', group:'Marmots & kin', gait:'walk' },
  bound: { label:'Four prints in a square', group:'Squirrels & chipmunks', gait:'groups' },
  rabbit:{ label:'Two long, two small', group:'Rabbits & hares', gait:'groups' },
  krat:  { label:'Two feet and a tail line', group:'Kangaroo rats', gait:'groups' },
  bird:  { label:'Three forward, one long back', group:'Ravens & jays', gait:'walk' },
  raptor:{ label:'Thick toes, talon points', group:'Eagles & falcons', gait:'walk' },
  owl:   { label:'A chunky K', group:'Owls', gait:'walk' },
  fowl:  { label:'Three toes only', group:'Turkeys, grouse & cranes', gait:'line' },
  xbird: { label:'A perfect X', group:'Roadrunners', gait:'line' },
  web:   { label:'Webbed triangle', group:'Swans, ducks & gulls', gait:'walk' },
  heron: { label:'Four long, thin toes', group:'Herons & storks', gait:'line' },
  gator: { label:'Clawed foot, tail groove', group:'Alligators & crocs', gait:'drag' },
  tortoise:{ label:'Two rows of round dents', group:'Tortoises', gait:'walk' },
  snake: { label:'One winding line', group:'Snakes', gait:'none' },
  flipper:{ label:'Wide drag mark', group:'Seals & sea lions', gait:'none' }
};
const _e = (x,y,rx,ry,r=0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${r} ${x} ${y})"/>`;
const _p = d => `<path d="${d}"/>`;
const _l = (d,w) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const _claw = (x,y,r=0,s=1) => `<path d="M${x-.022*s} ${y+.035*s}L${x} ${y-.045*s}L${x+.022*s} ${y+.035*s}Z" transform="rotate(${r} ${x} ${y})"/>`;
const GLYPHS = {
  dog: () => _e(.35,.27,.115,.15,-6)+_e(.65,.27,.115,.15,6)+_e(.13,.5,.105,.145,-16)+_e(.87,.5,.105,.145,16)+
    _claw(.36,.07)+_claw(.64,.07)+_claw(.07,.3,-10)+_claw(.93,.3,10)+
    _p('M.5 .55C.62 .55 .68 .68 .78 .78C.86 .87 .8 .98 .68 .96C.6 .945 .56 .92 .5 .92C.44 .92 .4 .945 .32 .96C.2 .98 .14 .87 .22 .78C.32 .68 .38 .55 .5 .55Z'),
  cat: () => _e(.36,.2,.115,.14,-8)+_e(.64,.16,.115,.14,6)+_e(.12,.42,.1,.135,-22)+_e(.88,.37,.1,.135,20)+
    _p('M.36 .53C.42 .47 .47 .52 .5 .52C.53 .52 .58 .47 .64 .53C.74 .61 .84 .72 .85 .84C.86 .96 .75 .99 .67 .94C.6 .9 .57 .97 .5 .97C.43 .97 .4 .9 .33 .94C.25 .99 .14 .96 .15 .84C.16 .72 .26 .61 .36 .53Z'),
  bear: () => _e(.13,.27,.075,.06)+_e(.31,.2,.08,.065)+_e(.5,.17,.085,.068)+_e(.69,.185,.085,.068)+_e(.88,.24,.09,.07)+
    [.13,.31,.5,.69,.88].map((x,i)=>_claw(x,[.12,.05,.03,.045,.095][i],0,1.1)).join('')+
    _p('M.1 .38C.25 .29 .72 .27 .93 .37C1 .45 .9 .56 .83 .66C.76 .77 .76 .98 .54 .985C.34 .99 .32 .8 .25 .66C.19 .55 .02 .46 .1 .38Z'),
  weasel: () => _e(.1,.52,.075,.095,-30)+_e(.27,.3,.08,.105,-12)+_e(.5,.23,.08,.11)+_e(.73,.3,.08,.105,12)+_e(.9,.52,.075,.095,30)+
    _claw(.05,.36,-25)+_claw(.24,.13,-8)+_claw(.5,.06)+_claw(.76,.13,8)+_claw(.95,.36,25)+
    _p('M.22 .67C.32 .5 .68 .5 .78 .67C.85 .79 .74 .86 .66 .8C.58 .74 .42 .74 .34 .8C.26 .86 .15 .79 .22 .67Z')+_e(.42,.92,.07,.045),
  otter: () => `<path d="M.08 .5Q.17 .44 .26 .25Q.38 .28 .5 .17Q.62 .28 .74 .25Q.83 .44 .92 .5L.75 .7H.25Z" opacity=".28"/>`+
    _e(.09,.48,.07,.085,-35)+_e(.27,.25,.07,.09,-12)+_e(.5,.16,.07,.095)+_e(.73,.25,.07,.09,12)+_e(.91,.48,.07,.085,35)+_claw(.5,.03)+_claw(.24,.1)+_claw(.76,.1)+
    _p('M.3 .62C.38 .5 .62 .5 .7 .62C.8 .76 .7 .93 .5 .93C.3 .93 .2 .76 .3 .62Z'),
  skunk: () => [.16,.33,.5,.67,.84].map((x,i)=>_e(x,[.34,.28,.26,.28,.34][i],.07,.075)+_claw(x,[.12,.05,.04,.05,.12][i],0,.9)).join('')+
    _p('M.15 .46C.35 .38 .65 .38 .85 .46C.93 .55 .84 .66 .76 .72C.7 .8 .7 .98 .5 .98C.3 .98 .3 .8 .24 .72C.16 .66 .07 .55 .15 .46Z'),
  hand: () => _l('M.5 .62L.08 .42',.1)+_l('M.5 .62L.24 .16',.1)+_l('M.5 .62L.5 .07',.1)+_l('M.5 .62L.76 .15',.1)+_l('M.5 .62L.94 .42',.1)+
    _p('M.26 .62C.32 .48 .68 .48 .75 .62C.82 .8 .7 .97 .5 .97C.3 .97 .18 .8 .26 .62Z'),
  hoof: () => _p('M.46 .04C.2 .16 .02 .52 .08 .82C.12 1 .4 1.01 .45 .84C.48 .62 .47 .3 .46 .04Z')+_p('M.54 .04C.8 .16 .98 .52 .92 .82C.88 1 .6 1.01 .55 .84C.52 .62 .53 .3 .54 .04Z'),
  block: () => _p('M.42 .06C.2 .04 .1 .3 .08 .6C.06 .9 .12 .97 .28 .97C.42 .97 .46 .9 .45 .6C.44 .4 .46 .1 .42 .06Z')+_p('M.58 .06C.8 .04 .9 .3 .92 .6C.94 .9 .88 .97 .72 .97C.58 .97 .54 .9 .55 .6C.56 .4 .54 .1 .58 .06Z'),
  goat: () => _p('M.3 .05C.12 .04 .04 .14 .06 .32L.18 .84C.21 .97 .42 .98 .45 .85C.47 .62 .43 .32 .38 .14C.37 .08 .35 .05 .3 .05Z')+_p('M.7 .05C.88 .04 .96 .14 .94 .32L.82 .84C.79 .97 .58 .98 .55 .85C.53 .62 .57 .32 .62 .14C.63 .08 .65 .05 .7 .05Z'),
  round: () => _p('M.46 .06C.16 .05 .02 .28 .03 .54C.04 .82 .2 .97 .4 .96C.5 .95 .46 .74 .42 .54C.4 .36 .5 .14 .46 .06Z')+_p('M.54 .06C.84 .05 .98 .28 .97 .54C.96 .82 .8 .97 .6 .96C.5 .95 .54 .74 .58 .54C.6 .36 .5 .14 .54 .06Z'),
  equid: () => `<path fill-rule="evenodd" d="M.5 .02C.82 .02 .95 .3 .95 .58C.95 .84 .84 .98 .72 .98L.5 .52L.28 .98C.16 .98 .05 .84 .05 .58C.05 .3 .18 .02 .5 .02Z"/>`+_p('M.5 .62L.62 .96H.38Z'),
  beaver: () => `<path d="M.04 .3L.24 .08L.5 .02L.76 .08L.96 .3L.66 .78H.34Z" opacity=".3"/>`+_l('M.45 .8L.06 .3',.07)+_l('M.47 .76L.25 .09',.07)+_l('M.5 .76L.5 .04',.07)+_l('M.53 .76L.75 .09',.07)+_l('M.55 .8L.94 .3',.07)+_e(.5,.86,.17,.13),
  porky: () => [.2,.35,.5,.65,.8].map((x,i)=>_claw(x,[.12,.05,.03,.05,.12][i],0,1.1)).join('')+_p('M.5 .24C.8 .24 .92 .44 .88 .68C.84 .9 .68 .99 .5 .99C.32 .99 .16 .9 .12 .68C.08 .44 .2 .24 .5 .24Z')+
    `<g fill="var(--ground,#d9c9a3)" opacity=".5">`+[[.35,.45],[.5,.4],[.65,.45],[.3,.6],[.45,.56],[.6,.57],[.73,.62],[.38,.73],[.54,.72],[.67,.77],[.48,.87]].map(([x,y])=>_e(x,y,.045,.03)).join('')+`</g>`,
  rodent: () => _e(.17,.36,.07,.11,-24)+_e(.38,.2,.07,.12,-6)+_e(.62,.2,.07,.12,6)+_e(.83,.36,.07,.11,24)+_claw(.12,.18,-20)+_claw(.37,.04)+_claw(.63,.04)+_claw(.88,.18,20)+
    _e(.3,.58,.1,.085)+_e(.5,.52,.1,.085)+_e(.7,.58,.1,.085)+_e(.36,.83,.1,.11)+_e(.64,.83,.1,.11),
  bound: () => { const f=(x,y,s,h)=>`<g transform="translate(${x} ${y}) scale(${s})">`+(h?_e(0,.12,.1,.17):_e(0,.08,.09,.1))+[-.12,-.04,.04,.12].map((q,i)=>_e(q,[-.1,-.16,-.16,-.1][i],.028,.055,q*100)).join('')+`</g>`; return f(.2,.27,1.15,1)+f(.8,.27,1.15,1)+f(.36,.8,.85,0)+f(.64,.8,.85,0); },
  rabbit: () => _p('M.2 .03C.33 .03 .36 .18 .34 .34C.33 .48 .3 .56 .22 .56C.13 .56 .09 .46 .08 .32C.07 .16 .1 .03 .2 .03Z')+_p('M.8 .03C.93 .03 .94 .16 .92 .32C.91 .46 .87 .56 .78 .56C.7 .56 .67 .48 .66 .34C.64 .18 .67 .03 .8 .03Z')+_e(.45,.72,.08,.075)+_e(.55,.92,.08,.075),
  krat: () => _p('M.22 .05C.4 .05 .4 .3 .36 .5C.33 .62 .2 .62 .17 .5C.12 .3 .06 .05 .22 .05Z')+_p('M.78 .05C.94 .05 .88 .3 .83 .5C.8 .62 .67 .62 .64 .5C.6 .3 .6 .05 .78 .05Z')+_l('M.5 .55Q.46 .78 .5 .98',.06),
  bird: () => _l('M.5 .55L.5 .05',.09)+_l('M.5 .55L.17 .16',.09)+_l('M.5 .55L.83 .16',.09)+_l('M.5 .55L.5 .96',.09)+_e(.5,.55,.09,.05),
  raptor: () => _l('M.5 .58L.5 .14',.13)+_l('M.5 .58L.12 .28',.13)+_l('M.5 .58L.88 .28',.13)+_l('M.5 .58L.54 .86',.13)+[[.5,.3],[.5,.44],[.28,.41],[.72,.41]].map(([x,y])=>_e(x,y,.085,.06)).join('')+_claw(.5,.04)+_claw(.03,.19,-55)+_claw(.97,.19,55)+_claw(.55,.97,178),
  owl: () => _l('M.45 .52L.36 .1',.14)+_l('M.45 .52L.72 .14',.14)+_l('M.45 .52L.92 .55',.14)+_l('M.45 .52L.42 .92',.14)+_claw(.34,.02)+_claw(.77,.05,30)+_claw(.99,.56,90),
  fowl: () => _l('M.5 .74L.5 .06',.1)+_l('M.5 .74L.06 .34',.1)+_l('M.5 .74L.94 .34',.1)+_e(.5,.76,.09,.06)+_e(.56,.94,.035,.035),
  xbird: () => _l('M.46 .5L.2 .06',.13)+_l('M.54 .5L.8 .04',.13)+_l('M.46 .5L.16 .92',.13)+_l('M.54 .5L.84 .96',.13)+_e(.5,.5,.11,.08),
  web: () => `<path d="M.5 .86L.05 .24Q.26 .24 .5 .06Q.74 .24 .95 .24Z" opacity=".3"/>`+_l('M.5 .86L.05 .24',.075)+_l('M.5 .86L.5 .06',.075)+_l('M.5 .86L.95 .24',.075)+_e(.5,.95,.035,.03),
  heron: () => _l('M.47 .58L.52 .04',.055)+_l('M.47 .58L.08 .22',.055)+_l('M.47 .58L.92 .26',.055)+_l('M.47 .58L.36 .97',.055)+_e(.47,.58,.05,.035),
  gator: () => [['.5 .66','.06 .5'],['.5 .62','.2 .2'],['.5 .6','.46 .05'],['.52 .62','.76 .16'],['.54 .66','.96 .42']].map(([a,b])=>_l(`M${a}L${b}`,.085)).join('')+_p('M.3 .62C.4 .5 .62 .5 .72 .62C.76 .8 .66 .97 .5 .97C.34 .97 .26 .8 .3 .62Z'),
  tortoise: () => _p('M.5 .2C.82 .2 .95 .44 .9 .68C.85 .9 .68 .97 .5 .97C.32 .97 .15 .9 .1 .68C.05 .44 .18 .2 .5 .2Z')+[.2,.4,.6,.8].map((x,i)=>_e(x,[.15,.07,.07,.15][i],.06,.06)).join(''),
  snake: () => _l('M.5 1C.05 .88 .05 .74 .5 .68S.95 .48 .5 .4S.05 .14 .5 .02',.12),
  flipper: () => `<path d="M.36 0Q.3 .5 .36 1H.64Q.7 .5 .64 0Z" opacity=".35"/>`+[.1,.4,.7].map(y=>_p(`M.3 ${y}Q.1 ${y+.02} .03 ${y+.16}Q.18 ${y+.12} .31 ${y+.12}Z`)+_p(`M.7 ${y+.1}Q.9 ${y+.12} .97 ${y+.26}Q.82 ${y+.22} .69 ${y+.22}Z`)).join('')
};
function glyph(type, cls = '') {
  return `<svg class="glyph ${cls}" viewBox="0 0 1 1" aria-hidden="true" fill="currentColor">${GLYPHS[type]()}</svg>`;
}
function fmtIn(v) {
  const w = Math.floor(v), q = Math.round((v - w) * 4);
  if (q === 4) return String(w + 1);
  return (w || !q ? w : '') + ['', '¼', '½', '¾'][q];
}
// Painted prints: img/tracks/<type>_<ground>.webp. Numbers are the artwork's size without its 32 px margin.
const TRACK_ART = {bear:  [311, 500],  beaver:  [392, 500],  bird:  [285, 500],  block:  [377, 500],  bound:  [334, 500],  cat:  [498, 500],  dog:  [431, 500],  equid:  [375, 500],  flipper:  [300, 500],  fowl:  [500, 493],  gator:  [453, 500],  goat:  [429, 500],  hand:  [447, 500],  heron:  [421, 500],  hoof:  [376, 500],  krat:  [167, 500],  otter:  [500, 500],  owl:  [437, 500],  porky:  [266, 500],  rabbit:  [241, 500],  raptor:  [423, 500],  rodent:  [404, 500],  round:  [500, 500],  skunk:  [355, 500],  snake:  [300, 500],  tortoise:  [442, 500],  weasel:  [441, 500],  web:  [495, 500],  xbird:  [334, 500]};
const SNOW = new Set(['lynx', 'wolverine', 'wolf', 'hare', 'marten', 'fisher', 'moose', 'caribou', 'muskox', 'ptarmigan', 'willowptarmigan', 'grouse', 'redfox', 'cascadefox', 'mink', 'bobcat', 'redsquirrel', 'porcupine', 'grayjay', 'graygowl']);
const groundFor = k => SNOW.has(k) ? 'snow' : SPECIES[k] && ['desert', 'coast', 'ocean'].includes(SPECIES[k].hab[0]) ? 'sand' : 'mud';
// A print filling the box x, y, w, h (toes up).
function printImg(type, ground, x, y, w, h, extra = '') {
  const [aw, ah] = TRACK_ART[type], mx = 32 / aw * w, my = 32 / ah * h;
  return `<image href="img/tracks/${type}_${ground}.webp" x="${x - mx}" y="${y - my}" width="${w + 2 * mx}" height="${h + 2 * my}" preserveAspectRatio="none" ${extra}/>`;
}
const printTile = (type, ground = 'mud') => { const [w, h] = TRACK_ART[type], s = 72 / Math.max(w, h); return `<svg class="ptile g-${ground}" viewBox="0 0 100 100" aria-hidden="true">${printImg(type, ground, 50 - w * s / 2, 50 - h * s / 2, w * s, h * s)}</svg>`; };
// The print at true proportions beside a ruler and a US quarter.
function trackCard(tr, ground = 'mud') {
  const [type, len, wid] = tr;
  if (!len) { const [w, h] = TRACK_ART[type], s = 180 / Math.max(w, h); return `<svg class="trackcard" viewBox="0 0 300 220" role="img" aria-label="${TRACK_TYPES[type].label}">${printImg(type, ground, 150 - w * s / 2, 110 - h * s / 2, w * s, h * s)}</svg>`; }
  const s = Math.min(170 / len, 130 / wid, 95), L = len * s, W = wid * s, q = .955 * s, x0 = 62 + (150 - W) / 2, y0 = 200 - L, showQ = q <= 80, ticks = [];
  for (let i = 0; i <= Math.ceil(len); i++) {
    const y = 200 - i * s; if (y < 14) break;
    ticks.push(`<path d="M34 ${y}h-${12}"/>` + (s > 14 || i % 2 === 0 ? `<text x="19" y="${y + 3.5}" text-anchor="end">${i}</text>` : ''));
    if (s > 30 && y - s / 2 > 14) ticks.push(`<path d="M34 ${y - s / 2}h-7"/>`);
  }
  const top = Math.max(14, 200 - Math.ceil(len) * s);
  return `<svg class="trackcard" viewBox="0 0 300 220" role="img" aria-label="${TRACK_TYPES[type].label}, about ${fmtIn(len)} inches long and ${fmtIn(wid)} inches wide">
    <rect x="7" y="${top - 8}" width="30" height="${228 - top}" fill="#1c1214" opacity=".4"/><rect x="4" y="${top - 11}" width="30" height="${228 - top}" fill="#f3c65a" stroke="#1c1214" stroke-width="1.5"/><g class="ruler">${ticks.join('')}<text x="19" y="213" text-anchor="middle">in</text></g>
    ${printImg(type, ground, x0, y0, W, L)}
    ${showQ ? `<g transform="translate(${290 - q / 2} ${200 - q / 2})"><circle r="${q / 2}" cx="2.5" cy="2.5" fill="#1c1214" opacity=".45"/><circle r="${q / 2}" fill="#d8d4c4" stroke="#1c1214" stroke-width="1.5"/><circle r="${q / 2 * .84}" fill="none" stroke="#8c8778" stroke-width="1"/>${q > 24 ? `<text y="4" text-anchor="middle" font-size="${Math.min(13, q / 3.2)}">25¢</text>` : ''}</g>` : ''}
  </svg>`;
}
// How the trail looks on the ground, left to right.
function trailStrip(type, ground = 'mud') {
  const g = TRACK_TYPES[type].gait, out = []; let i = 0;
  const [aw, ah] = TRACK_ART[type], m = Math.max(aw, ah);
  const put = (x, y, s, r = 90) => { s *= 1.25; const w = s * aw / m, h = s * ah / m; out.push(`<g class="step" style="--i:${i++}" transform="translate(${x} ${y}) rotate(${r})">${printImg(type, ground, -w / 2, -h / 2, w, h)}</g>`); };
  let extra = '';
  if (g === 'none') return '';
  if (g === 'line') for (let k = 0; k < 9; k++) put(24 + k * 36, k % 2 ? 33 : 27, 20, k % 2 ? 93 : 87);
  if (g === 'walk') for (let k = 0; k < 9; k++) put(24 + k * 36, k % 2 ? 42 : 18, 21, k % 2 ? 97 : 83);
  if (g === 'pairs') for (let k = 0; k < 6; k++) { put(26 + k * 54, 20, 18); put(34 + k * 54, 40, 18); }
  if (g === 'slide') { for (const k of [0, 1, 4, 5]) { put(24 + k * 54, 21, 18); put(32 + k * 54, 40, 18); } extra = '<rect x="104" y="20" width="118" height="20" rx="10" opacity=".28"/>'; }
  if (g === 'groups') for (let k = 0; k < 5; k++) put(32 + k * 64, 30, 40);
  if (g === 'drag') { extra = '<path d="M0 30Q20 22 40 30T80 30T120 30T160 30T200 30T240 30T280 30T320 30T340 30" fill="none" stroke="currentColor" stroke-width="5" opacity=".28"/>'; for (let k = 0; k < 8; k++) put(24 + k * 41, k % 2 ? 46 : 14, 21, k % 2 ? 97 : 83); }
  return `<svg class="trail" viewBox="0 0 340 60" fill="currentColor" aria-hidden="true">${extra}${out.join('')}</svg>`;
}
