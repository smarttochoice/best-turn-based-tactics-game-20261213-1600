// Emberfall Tactics - enemy AI: scores every reachable tile and target,
// weighing damage, kills, terrain cover, counterattack risk and focus fire.
'use strict';
window.EF = window.EF || {};

// Returns {path, target|null} for one enemy activation.
EF.planEnemyActivation = function (state, unit) {
  const reach = EF.reachableTiles(state, unit);
  const players = state.units.filter(u => u.side === 'player' && u.hp > 0);
  let best = null;

  for (const node of reach.values()) {
    const probe = Object.assign({}, unit, { x: node.x, y: node.y });
    const terr = EF.terrainAt(state, node.x, node.y);
    // Standing value: cover, fort healing, not overextending alone.
    let standScore = terr.avoid * 0.12 + terr.def * 1.5;
    if (state.rows[node.y][node.x] === 'K' && unit.hp < unit.maxhp) standScore += 6;
    const nearestPlayer = Math.min(...players.map(p => EF.manhattan(probe, p)));
    standScore -= nearestPlayer * 0.55; // advance toward the fight

    // Exposure: how many players could hit this tile next round.
    let exposure = 0;
    for (const p of players) {
      const pr = EF.rangeOf(state, p);
      const d = EF.manhattan(probe, p);
      if (d <= pr[1] + p.stats.move) exposure += Math.max(0, p.stats.atk - unit.stats.def) * 0.35;
    }
    standScore -= exposure * (unit.hp < unit.maxhp * 0.4 ? 0.9 : 0.45);

    let bestShot = null;
    for (const target of players) {
      if (!EF.inRange(state, probe, target)) continue;
      const f = EF.combatForecast(state, probe, target, {});
      let score = (f.atk.hit / 100) * f.atk.dmg * 2.2;
      if (f.atk.kills) score += 40;                       // finish kills
      if (target.stats.label === 'Cleric') score += 7;    // hunt the healer
      if (target.stats.label === 'Mage') score += 5;
      score += (1 - target.hp / target.maxhp) * 8;         // focus wounded
      if (f.counter) score -= (f.counter.hit / 100) * f.counter.dmg * 1.1;
      if (f.counter && f.counter.kills) score -= 30;       // do not suicide
      if (!bestShot || score > bestShot.score) bestShot = { target, score };
    }

    const total = standScore + (bestShot ? bestShot.score : 0);
    if (!best || total > best.total) {
      best = { total, node, target: bestShot ? bestShot.target : null };
    }
  }
  const path = EF.pathTo(reach, best.node.x, best.node.y);
  return { path, target: best.target };
};
