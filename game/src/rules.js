// Emberfall Tactics - pure rules: grid math, pathfinding, combat forecast.
'use strict';
window.EF = window.EF || {};

EF.inBounds = function (x, y) { return x >= 0 && y >= 0 && x < EF.COLS && y < EF.ROWS; };
EF.manhattan = function (a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); };
EF.key = function (x, y) { return x + ',' + y; };

EF.terrainAt = function (state, x, y) {
  if (!EF.inBounds(x, y)) return EF.TERRAIN['M'];
  return EF.TERRAIN[state.rows[y][x]] || EF.TERRAIN['.'];
};
EF.unitAt = function (state, x, y) {
  return state.units.find(u => u.hp > 0 && u.x === x && u.y === y) || null;
};

// Effective attack range: hills extend ranged weapons by one tile.
EF.rangeOf = function (state, unit) {
  const base = unit.stats.range;
  const onHill = state.rows[unit.y][unit.x] === 'H';
  const bonus = (onHill && base[1] >= 2) ? 1 : 0;
  return [base[0], base[1] + bonus];
};
EF.inRange = function (state, attacker, target, rangeOverride) {
  const r = rangeOverride || EF.rangeOf(state, attacker);
  const d = EF.manhattan(attacker, target);
  return d >= r[0] && d <= r[1];
};

// Dijkstra over terrain costs. Enemy-occupied tiles block; allies can be
// passed through but not stopped on. Returns Map key -> {x,y,cost,prev}.
EF.reachableTiles = function (state, unit) {
  const budget = unit.stats.move + (unit.roadBonus ? 1 : 0);
  const dist = new Map();
  const start = EF.key(unit.x, unit.y);
  dist.set(start, { x: unit.x, y: unit.y, cost: 0, prev: null });
  const queue = [dist.get(start)];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!EF.inBounds(nx, ny)) continue;
      const terr = EF.terrainAt(state, nx, ny);
      if (terr.cost >= 99) continue;
      const occupant = EF.unitAt(state, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = cur.cost + terr.cost;
      if (cost > budget) continue;
      const k = EF.key(nx, ny);
      if (!dist.has(k) || cost < dist.get(k).cost) {
        const node = { x: nx, y: ny, cost, prev: cur };
        dist.set(k, node);
        queue.push(node);
      }
    }
  }
  // Cannot stop on an occupied tile (own start tile excepted).
  for (const [k, node] of [...dist]) {
    const occ = EF.unitAt(state, node.x, node.y);
    if (occ && occ !== unit) dist.delete(k);
  }
  return dist;
};

EF.pathTo = function (reach, x, y) {
  let node = reach.get(EF.key(x, y));
  if (!node) return null;
  const path = [];
  while (node) { path.unshift({ x: node.x, y: node.y }); node = node.prev; }
  return path;
};

// Tiles a unit could attack from its current position (for overlays).
EF.attackTilesFrom = function (state, unit, fromX, fromY) {
  const probe = { x: fromX, y: fromY, stats: unit.stats };
  const r = EF.rangeOf(state, probe);
  const tiles = [];
  for (let y = 0; y < EF.ROWS; y++) for (let x = 0; x < EF.COLS; x++) {
    const d = Math.abs(x - fromX) + Math.abs(y - fromY);
    if (d >= r[0] && d <= r[1]) tiles.push({ x, y });
  }
  return tiles;
};

// One strike's numbers, with every modifier named so the forecast panel can
// tell the player WHY. opts: {pierce:boolean, magic:boolean, flat:number}
EF.strikeForecast = function (state, attacker, defender, opts) {
  opts = opts || {};
  const reasons = [];
  const defTerr = EF.terrainAt(state, defender.x, defender.y);
  const atkTerrCh = state.rows[attacker.y][attacker.x];
  let hit = attacker.stats.hit;
  let dmg = opts.flat != null ? opts.flat : attacker.stats.atk;
  if (defender.marked > 0 && attacker.side === 'player') {
    hit += 20; dmg += 3; reasons.push('Marked prey +20 hit, +3 dmg');
  }
  if (atkTerrCh === 'H' && attacker.stats.range[1] >= 2 && !opts.magic) {
    dmg += 2; reasons.push('Hill high ground +2 dmg');
  }
  if (!opts.pierce && !opts.magic) {
    if (defTerr.avoid) { hit -= defTerr.avoid; reasons.push(defTerr.name + ' cover -' + defTerr.avoid + ' hit'); }
    if (defTerr.def) { dmg -= defTerr.def; reasons.push(defTerr.name + ' -' + defTerr.def + ' dmg'); }
  } else if (opts.pierce) {
    reasons.push('Piercing: terrain cover ignored');
  }
  if (defender.shielded > 0 && !opts.magic) {
    hit -= 15; dmg -= 4; reasons.push('Shield Wall -15 hit, -4 dmg');
  }
  if (!opts.magic) {
    const defPts = opts.pierce ? Math.max(0, defender.stats.def - 3) : defender.stats.def;
    dmg -= defPts;
    reasons.push('DEF ' + defPts + ' absorbs');
  } else {
    reasons.push('Magic ignores DEF');
  }
  hit = Math.max(5, Math.min(100, hit));
  dmg = Math.max(1, dmg);
  return { hit, dmg, reasons, kills: dmg >= defender.hp };
};

// Full exchange preview: attack plus the counterattack, if any.
EF.combatForecast = function (state, attacker, defender, opts) {
  const atk = EF.strikeForecast(state, attacker, defender, opts);
  let counter = null;
  const defenderCanReply = !atk.kills && EF.inRange(state, defender, attacker);
  if (defenderCanReply) counter = EF.strikeForecast(state, defender, attacker, {});
  return { attacker, defender, atk, counter,
           defenderHpAfter: Math.max(0, defender.hp - atk.dmg),
           attackerHpAfter: counter ? Math.max(0, attacker.hp - counter.dmg) : attacker.hp };
};

// Deterministic seeded RNG so a map plays the same for every tester.
EF.makeRng = function (seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};
