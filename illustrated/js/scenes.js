// Park posters (img/parks, painted by the scripts in wildlife-art-tools) and the habitat pictures, which are details of those posters.
const SCENE = (parkId, small) => `<img class="scene" src="img/parks/${small ? 'small/' : ''}${PARKS[parkId] ? parkId : 'glacier'}.webp" alt="" ${small ? 'loading="lazy"' : ''} decoding="async">`;
// [poster, focal point]
const HAB_ART = {
  forest: ['redwood', '50% 60%'], meadow: ['theodore-roosevelt', '50% 80%'], alpine: ['mount-rainier', '50% 40%'], rock: ['chiricahua', '50% 60%'], cliff: ['zion', '50% 50%'],
  river: ['new-river-gorge', '58% 100%'], wetland: ['everglades', '50% 90%'], desert: ['saguaro', '50% 70%'], coast: ['acadia', '60% 60%'], ocean: ['biscayne', '30% 60%']
};
const habIcon = (h, big) => `<img class="habicon" src="img/parks/${big ? '' : 'small/'}${HAB_ART[h][0]}.webp" style="object-position:${HAB_ART[h][1]}" alt="" loading="lazy" decoding="async">`;
