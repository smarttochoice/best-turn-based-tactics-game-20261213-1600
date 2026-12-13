// Emberfall Tactics - the three-map campaign. Terrain chars per config.js.
'use strict';
window.EF = window.EF || {};

// Each map ends: rout every enemy (map 3: fell the Warlord and his guard).
// Spawns are [class, x, y, displayName].
EF.MAPS = [
  {
    name: 'Map 1 - Ford of Embers',
    objective: 'Rout the raiding party. Hold the bridge or take the fort.',
    rows: [
      '....FF..H...',
      '.F......~~..',
      '...RRR..~~F.',
      '.H.R...=~~..',
      '....R.K.~~.H',
      '.F..R...~~..',
      '....RRR.~~F.',
      '..F.....~~..',
      '....H...~~..',
    ],
    players: [
      ['knight', 1, 4, 'Bram'], ['archer', 0, 3, 'Wren'], ['mage', 0, 5, 'Sola'],
      ['cleric', 1, 6, 'Mira'], ['scout', 2, 2, 'Fenn'],
    ],
    enemies: [
      ['raider', 9, 3, 'Raider'], ['raider', 10, 5, 'Raider'], ['crossbow', 11, 2, 'Crossbow'],
      ['lancer', 9, 6, 'Lancer'], ['hexer', 11, 6, 'Hexer'], ['brute', 10, 4, 'Brute'],
    ],
  },
  {
    name: 'Map 2 - The Sunken Road',
    objective: 'Ambush on the road. Hills and forest decide this one.',
    rows: [
      'FF..H....FF.',
      'F...RRRR...H',
      '..M.R..F.K..',
      '.H..R..M....',
      '....RRRRR.F.',
      '.F..R...H...',
      '..K.R.M..F..',
      '....R....H..',
      '.H..RRR..FF.',
    ],
    players: [
      ['knight', 1, 7, 'Bram'], ['archer', 0, 8, 'Wren'], ['mage', 1, 8, 'Sola'],
      ['cleric', 0, 6, 'Mira'], ['scout', 2, 6, 'Fenn'],
    ],
    enemies: [
      ['lancer', 8, 1, 'Lancer'], ['crossbow', 11, 0, 'Crossbow'], ['hexer', 9, 3, 'Hexer'],
      ['raider', 7, 4, 'Raider'], ['raider', 10, 5, 'Raider'], ['brute', 9, 7, 'Brute'],
      ['crossbow', 11, 8, 'Crossbow'],
    ],
  },
  {
    name: 'Map 3 - Ashen Keep',
    objective: 'Fell Warlord Vex and his guard. The forts heal whoever holds them.',
    rows: [
      '.FF..MM..FF.',
      'F....KK....H',
      '..H......H..',
      '.M.F....F.M.',
      '....RRRR....',
      '.H..R..R..H.',
      '..F.R..R.F..',
      '.K..RRRR..K.',
      '....H..H....',
    ],
    players: [
      ['knight', 5, 8, 'Bram'], ['archer', 3, 8, 'Wren'], ['mage', 8, 8, 'Sola'],
      ['cleric', 6, 8, 'Mira'], ['scout', 4, 7, 'Fenn'],
    ],
    enemies: [
      ['warlord', 5, 1, 'Vex'], ['brute', 4, 2, 'Brute'], ['brute', 7, 2, 'Brute'],
      ['hexer', 3, 1, 'Hexer'], ['crossbow', 8, 1, 'Crossbow'], ['lancer', 2, 4, 'Lancer'],
      ['lancer', 9, 4, 'Lancer'], ['raider', 5, 3, 'Raider'],
    ],
  },
];
