// Emberfall Tactics - static balance data: terrain, unit classes, abilities.
'use strict';
window.EF = window.EF || {};

EF.TILE = 64;
EF.COLS = 12;
EF.ROWS = 9;
EF.BOARD_X = 24;
EF.BOARD_Y = 96;
EF.PANEL_X = 816;

// Terrain legend used by map strings in maps.js.
// cost: movement points to enter (99 = impassable). avoid: hit% penalty for
// attackers shooting into it. def: flat damage reduction for the occupant.
EF.TERRAIN = {
  '.': { name: 'Plains',  cost: 1,  avoid: 0,  def: 0, color: '#7fa653', dark: '#6d9145', note: 'Open ground.' },
  'F': { name: 'Forest',  cost: 2,  avoid: 20, def: 1, color: '#3e6b34', dark: '#33592b', note: '+20 avoid, +1 DEF. Costs 2 move.' },
  'H': { name: 'Hill',    cost: 2,  avoid: 15, def: 1, color: '#b09a5e', dark: '#9a8550', note: '+15 avoid, +1 DEF, ranged +1 range & +2 dmg. Costs 2 move.' },
  '~': { name: 'River',   cost: 99, avoid: 0,  def: 0, color: '#3a6ea8', dark: '#2f5c8c', note: 'Impassable. Cross at a bridge.' },
  '=': { name: 'Bridge',  cost: 1,  avoid: 0,  def: 0, color: '#9a6b42', dark: '#835a36', note: 'A narrow crossing. No cover.' },
  'K': { name: 'Fort',    cost: 2,  avoid: 25, def: 2, color: '#8d8fa3', dark: '#76798c', note: '+25 avoid, +2 DEF, heals 4 HP each round.' },
  'R': { name: 'Road',    cost: 1,  avoid: 0,  def: 0, color: '#c2a878', dark: '#ac9464', note: 'Fast, exposed. Ending a move here grants +1 move next round.' },
  'M': { name: 'Crags',   cost: 99, avoid: 0,  def: 0, color: '#6e6259', dark: '#5b5149', note: 'Impassable rock.' },
};

// Player classes: five distinct silhouettes, ranges and jobs.
EF.PLAYER_CLASSES = {
  knight: { label: 'Knight', glyph: 'K', hp: 32, atk: 12, def: 5, move: 4, range: [1, 1], spd: 5, hit: 90,
            color: '#4f83cc', trim: '#d7e6ff', ability: 'shieldwall',
            blurb: 'Armored anchor. Holds bridges and forts.' },
  archer: { label: 'Archer', glyph: 'A', hp: 21, atk: 11, def: 2, move: 5, range: [2, 3], spd: 8, hit: 88,
            color: '#58a05c', trim: '#e2f4d8', ability: 'mark',
            blurb: 'Long bow. Marks prey for the whole line.' },
  mage:   { label: 'Mage',   glyph: 'M', hp: 19, atk: 14, def: 1, move: 4, range: [1, 2], spd: 6, hit: 85,
            color: '#9a5fc0', trim: '#f0dcff', ability: 'nova',
            blurb: 'Ember magic. Burns clustered enemies.' },
  cleric: { label: 'Cleric', glyph: 'C', hp: 22, atk: 7,  def: 3, move: 4, range: [1, 2], spd: 7, hit: 85,
            color: '#e0c35a', trim: '#fff6d8', ability: 'mend',
            blurb: 'Field healer. Keeps the line standing.' },
  scout:  { label: 'Scout',  glyph: 'S', hp: 22, atk: 9,  def: 2, move: 6, range: [1, 2], spd: 10, hit: 92,
            color: '#3fb3a9', trim: '#d8fff8', ability: 'pierce',
            blurb: 'Fast skirmisher. Ignores terrain cover.' },
};

// Enemy classes: six kinds, the last is each map's boss.
EF.ENEMY_CLASSES = {
  raider:   { label: 'Raider',   glyph: 'r', hp: 20, atk: 10, def: 2, move: 5, range: [1, 1], spd: 7, hit: 85, color: '#c0554a', trim: '#ffd9d2' },
  crossbow: { label: 'Crossbow', glyph: 'x', hp: 18, atk: 10, def: 1, move: 4, range: [2, 3], spd: 6, hit: 86, color: '#b07a3f', trim: '#ffe8c8' },
  hexer:    { label: 'Hexer',    glyph: 'h', hp: 17, atk: 12, def: 1, move: 4, range: [1, 2], spd: 6, hit: 84, color: '#7a4a8c', trim: '#ecd8ff' },
  brute:    { label: 'Brute',    glyph: 'b', hp: 32, atk: 13, def: 4, move: 3, range: [1, 1], spd: 3, hit: 82, color: '#8c3a34', trim: '#ffc9c2' },
  lancer:   { label: 'Lancer',   glyph: 'l', hp: 24, atk: 11, def: 3, move: 6, range: [1, 1], spd: 9, hit: 88, color: '#a83a5e', trim: '#ffd2e2' },
  warlord:  { label: 'Warlord',  glyph: 'W', hp: 44, atk: 14, def: 5, move: 4, range: [1, 2], spd: 7, hit: 90, color: '#5e2430', trim: '#ffb3a3', boss: true },
};

// Abilities combine: Mark feeds Pierce/Nova, Shield Wall covers the Cleric,
// Mend resets a Knight holding a fort. Cooldowns tick at round start.
EF.ABILITIES = {
  shieldwall: { label: 'Shield Wall', key: '1', cooldown: 3, target: 'self',
    desc: 'Self + adjacent allies: +4 DEF, +15 avoid until next round.' },
  mark:       { label: 'Mark Prey',   key: '1', cooldown: 2, target: 'enemy', range: [1, 4],
    desc: 'Marked enemy: attackers +20 hit, +3 damage, for 2 rounds.' },
  nova:       { label: 'Ember Nova',  key: '1', cooldown: 3, target: 'tile', range: [1, 3],
    desc: 'Blast a tile and its neighbours for 9 magic damage (ignores DEF).' },
  mend:       { label: 'Mend',        key: '1', cooldown: 2, target: 'ally', range: [0, 3],
    desc: 'Restore 12 HP to an ally in range 3.' },
  pierce:     { label: 'Piercing Shot', key: '1', cooldown: 2, target: 'enemy', range: [1, 3],
    desc: 'A shot that ignores terrain avoid/DEF and 3 points of DEF.' },
};
