// Emberfall Tactics - game state, turn flow, combat resolution, campaign.
'use strict';
window.EF = window.EF || {};

EF.createGame = function () {
  const state = {
    screen: 'title', phase: 'select', showHelp: false,
    mapIndex: 0, mapName: '', objective: '', rows: [], units: [],
    round: 1, queueIds: [], actedIds: new Set(), activeId: null,
    reach: null, targetTiles: null, pathPreview: null, cursor: { x: 1, y: 4 },
    forecast: null, inspectUnit: null, hint: '', banner: '', bannerColor: '#ffd94d',
    log: [], floaters: [], projectiles: [], buttons: [],
    score: 0, kills: 0, mapsCleared: 0, victory: false, overText: '',
    moved: false, busy: false, rng: EF.makeRng(20261213), nextId: 1,
  };

  function log(text, color) {
    state.log.push({ text, color });
    if (state.log.length > 40) state.log.shift();
  }
  function floater(unit, text, color, size) {
    state.floaters.push({ x: unit.px, y: unit.py - 44, text, color, size: size || 24, age: 0 });
  }
  function active() { return state.units.find(u => u.id === state.activeId) || null; }
  function living(side) { return state.units.filter(u => u.hp > 0 && (!side || u.side === side)); }

  function spawn(cls, x, y, name, side) {
    const stats = side === 'player' ? EF.PLAYER_CLASSES[cls] : EF.ENEMY_CLASSES[cls];
    const c = EF.tileCenter(x, y);
    return { id: state.nextId++, cls, side, name, stats, x, y, px: c.cx, py: c.cy,
             hp: stats.hp, maxhp: stats.hp, cd: 0, marked: 0, shielded: 0, roadBonus: false };
  }

  function startMap(index, keepScore) {
    const map = EF.MAPS[index];
    state.mapIndex = index;
    state.mapName = map.name;
    state.objective = map.objective;
    state.rows = map.rows;
    state.units = [];
    state.round = 1;
    state.rng = EF.makeRng(20261213 + index * 7919);
    for (const [cls, x, y, name] of map.players) state.units.push(spawn(cls, x, y, name, 'player'));
    for (const [cls, x, y, name] of map.enemies) state.units.push(spawn(cls, x, y, name, 'enemy'));
    if (!keepScore) { state.score = 0; state.kills = 0; state.mapsCleared = 0; }
    state.log = [];
    state.floaters = []; state.projectiles = [];
    state.screen = 'play';
    log(map.name + ' — ' + map.objective, '#ffd94d');
    beginRound();
  }

  function beginRound() {
    // upkeep: cooldowns, status durations, fort healing
    for (const u of living()) {
      if (u.cd > 0) u.cd--;
      if (u.marked > 0) u.marked--;
      if (u.shielded > 0) u.shielded--;
      if (state.rows[u.y][u.x] === 'K' && u.hp < u.maxhp && state.round > 1) {
        u.hp = Math.min(u.maxhp, u.hp + 4);
        floater(u, '+4 fort', '#7ee08a', 19);
      }
    }
    state.queueIds = living().sort((a, b) => b.stats.spd - a.stats.spd || a.id - b.id).map(u => u.id);
    state.actedIds = new Set();
    log('— Round ' + state.round + ' —', '#9fb2d8');
    nextActivation();
  }

  function nextActivation() {
    state.forecast = null; state.targetTiles = null; state.pathPreview = null;
    state.moved = false; state.busy = false;
    const nextId = state.queueIds.find(id => !state.actedIds.has(id) &&
      state.units.some(u => u.id === id && u.hp > 0));
    if (nextId == null) { state.round++; beginRound(); return; }
    state.activeId = nextId;
    const unit = active();
    state.inspectUnit = unit;
    state.cursor = { x: unit.x, y: unit.y };
    if (unit.side === 'player') {
      state.phase = 'select';
      state.reach = EF.reachableTiles(state, unit);
      state.banner = unit.name + ' to act';
      state.bannerColor = '#7ec3ff';
      state.hint = 'Blue tiles: move range. Click a tile, or Attack / Ability / Wait.';
      EF.audio.turn();
    } else {
      state.phase = 'enemy';
      state.reach = null;
      state.banner = 'Enemy: ' + unit.name + ' (' + unit.stats.label + ')';
      state.bannerColor = '#ff8a7a';
      state.hint = 'The enemy weighs cover, counters and your wounded…';
      setTimeout(() => runEnemy(unit), 480);
    }
    checkEnd();
  }

  function endActivation() {
    const unit = active();
    if (unit) {
      unit.roadBonus = state.rows[unit.y][unit.x] === 'R';
      state.actedIds.add(unit.id);
    }
    if (!checkEnd()) nextActivation();
  }

  function checkEnd() {
    if (state.screen !== 'play') return true;
    if (living('enemy').length === 0) {
      state.mapsCleared = state.mapIndex + 1;
      const hpBonus = living('player').reduce((s, u) => s + u.hp, 0);
      const clearBonus = 500 + hpBonus * 5 - state.round * 25;
      state.score += Math.max(200, clearBonus);
      state.victory = true;
      state.screen = 'over'; state.phase = 'over';
      state.overText = state.mapIndex === 2
        ? 'Warlord Vex has fallen. The Emberfall is free!'
        : state.mapName + ' cleared in ' + state.round + ' rounds (+' + Math.max(200, clearBonus) + ' pts).';
      log('Victory on ' + state.mapName + '!', '#a8e063');
      EF.audio.victory();
      return true;
    }
    if (living('player').length === 0) {
      state.victory = false;
      state.screen = 'over'; state.phase = 'over';
      state.overText = 'Your line has fallen on ' + state.mapName + '.';
      log('Defeat…', '#ff7a6b');
      EF.audio.defeat();
      return true;
    }
    return false;
  }

  // ---- movement animation along a path, then callback
  function animateMove(unit, path, done) {
    if (!path || path.length <= 1) { done(); return; }
    state.busy = true;
    EF.audio.move();
    let i = 1;
    const step = () => {
      if (i >= path.length) { state.busy = false; done(); return; }
      const target = EF.tileCenter(path[i].x, path[i].y);
      const sx = unit.px, sy = unit.py, t0 = performance.now();
      const tick = (now) => {
        const k = Math.min(1, (now - t0) / 130);
        unit.px = sx + (target.cx - sx) * k;
        unit.py = sy + (target.cy - sy) * k - Math.sin(k * Math.PI) * 7;
        if (k < 1) requestAnimationFrame(tick);
        else { unit.x = path[i].x; unit.y = path[i].y; i++; step(); }
      };
      requestAnimationFrame(tick);
    };
    step();
  }

  function moveActiveTo(x, y) {
    const unit = active();
    const path = EF.pathTo(state.reach, x, y);
    if (!path) return;
    state.pathPreview = null;
    animateMove(unit, path, () => {
      state.moved = true;
      state.reach = null;
      state.phase = 'select';
      state.hint = 'Moved. Now Attack, Ability, or Wait (Space).';
      log(unit.name + ' moves to ' + EF.terrainAt(state, x, y).name + '.', '#cdd6ea');
      refreshForecast();
    });
  }

  // ---- combat
  function resolveStrike(attacker, defender, opts, done) {
    const f = EF.strikeForecast(state, attacker, defender, opts);
    const ranged = EF.manhattan(attacker, defender) > 1;
    const land = () => {
      const roll = Math.floor(state.rng() * 100) + 1;
      if (roll <= f.hit) {
        defender.hp = Math.max(0, defender.hp - f.dmg);
        floater(defender, '-' + f.dmg, defender.side === 'player' ? '#ff7a6b' : '#ffd94d', 27);
        EF.audio.hit();
        log(attacker.name + ' hits ' + defender.name + ' for ' + f.dmg +
            ' (' + roll + ' ≤ ' + f.hit + '%)' + (defender.hp === 0 ? ' — felled!' : ''), '#f2f5fc');
        if (defender.hp === 0) {
          EF.audio.death();
          floater(defender, 'FELLED', '#ff4d6d', 22);
          if (defender.side === 'enemy') {
            state.kills++;
            state.score += defender.stats.boss ? 600 : 150;
          }
        }
      } else {
        floater(defender, 'MISS', '#cdd6ea', 23);
        EF.audio.miss();
        const why = f.reasons.find(r => r.includes('cover') || r.includes('Shield')) || 'the shot goes wide';
        log(attacker.name + ' misses ' + defender.name + ' (' + roll + ' > ' + f.hit + '%: ' + why + ').', '#9fb2d8');
      }
      setTimeout(done, 420);
    };
    EF.audio.swing();
    if (ranged) {
      const proj = { x: attacker.px, y: attacker.py - 18, color: attacker.side === 'player' ? '#ffd94d' : '#ff8a7a',
                     vx: 0, vy: 0 };
      state.projectiles.push(proj);
      const sx = proj.x, sy = proj.y, tx = defender.px, ty = defender.py - 14, t0 = performance.now();
      const tick = (now) => {
        const k = Math.min(1, (now - t0) / 260);
        proj.vx = (tx - sx) * 4; proj.vy = (ty - sy) * 4;
        proj.x = sx + (tx - sx) * k;
        proj.y = sy + (ty - sy) * k - Math.sin(k * Math.PI) * 26;
        if (k < 1) requestAnimationFrame(tick);
        else { state.projectiles = state.projectiles.filter(p => p !== proj); land(); }
      };
      requestAnimationFrame(tick);
    } else {
      const ox = attacker.px, oy = attacker.py;
      attacker.px += (defender.px - ox) * 0.35; attacker.py += (defender.py - oy) * 0.35;
      setTimeout(() => { attacker.px = ox; attacker.py = oy; land(); }, 170);
    }
  }

  function resolveAttack(attacker, defender, opts, done) {
    state.busy = true;
    resolveStrike(attacker, defender, opts, () => {
      if (defender.hp > 0 && attacker.hp > 0 && EF.inRange(state, defender, attacker) && !opts.noCounter) {
        log(defender.name + ' counterattacks!', '#ffb3a3');
        resolveStrike(defender, attacker, {}, () => { state.busy = false; done(); });
      } else { state.busy = false; done(); }
    });
  }

  // ---- player actions
  function enterTargetMode(kind) {
    const unit = active();
    if (!unit || unit.side !== 'player' || state.busy) return;
    if (kind === 'attack') {
      state.phase = 'target';
      state.targetTiles = EF.attackTilesFrom(state, unit, unit.x, unit.y)
        .filter(t => { const u = EF.unitAt(state, t.x, t.y); return u && u.side === 'enemy'; });
      state.hint = state.targetTiles.length ? 'Red brackets: targets in range. Hover for forecast, click to strike.'
                                             : 'No enemy in range ' + EF.rangeOf(state, unit).join('-') + '. Move closer or Wait.';
    } else {
      const ab = EF.ABILITIES[unit.stats.ability];
      if (unit.cd > 0) { state.hint = ab.label + ' is on cooldown (' + unit.cd + ' rounds).'; return; }
      if (ab.target === 'self') { useAbility(unit, unit); return; }
      state.phase = 'ability';
      const tiles = [];
      for (let y = 0; y < EF.ROWS; y++) for (let x = 0; x < EF.COLS; x++) {
        const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
        if (d < ab.range[0] || d > ab.range[1]) continue;
        const u = EF.unitAt(state, x, y);
        if (ab.target === 'enemy' && !(u && u.side === 'enemy')) continue;
        if (ab.target === 'ally' && !(u && u.side === 'player')) continue;
        tiles.push({ x, y });
      }
      state.targetTiles = tiles;
      state.hint = ab.label + ': ' + ab.desc;
    }
    EF.audio.select();
    refreshForecast();
  }

  function useAbility(unit, targetUnit, tile) {
    const ab = EF.ABILITIES[unit.stats.ability];
    unit.cd = ab.cooldown + 1; // +1 because upkeep ticks at round start
    state.targetTiles = null; state.forecast = null;
    if (unit.stats.ability === 'shieldwall') {
      const covered = living('player').filter(u => EF.manhattan(u, unit) <= 1);
      covered.forEach(u => { u.shielded = 2; floater(u, 'SHIELDED', '#8cc8ff', 19); });
      EF.audio.shield();
      log(unit.name + ' raises Shield Wall over ' + covered.map(u => u.name).join(', ') + '.', '#8cc8ff');
      endActivation();
    } else if (unit.stats.ability === 'mark') {
      targetUnit.marked = 3;
      floater(targetUnit, 'MARKED', '#ff4d6d', 22);
      EF.audio.mark();
      log(unit.name + ' marks ' + targetUnit.name + ': +20 hit, +3 dmg for the line.', '#ff8fa3');
      endActivation();
    } else if (unit.stats.ability === 'mend') {
      const healed = Math.min(12, targetUnit.maxhp - targetUnit.hp);
      targetUnit.hp += healed;
      floater(targetUnit, '+' + healed + ' HP', '#7ee08a', 24);
      EF.audio.heal();
      log(unit.name + ' mends ' + targetUnit.name + ' for ' + healed + ' HP.', '#7ee08a');
      endActivation();
    } else if (unit.stats.ability === 'pierce') {
      log(unit.name + ' looses a Piercing Shot at ' + targetUnit.name + '.', '#ffd94d');
      resolveAttack(unit, targetUnit, { pierce: true }, endActivation);
    } else if (unit.stats.ability === 'nova') {
      EF.audio.nova();
      const victims = living('enemy').filter(u => Math.abs(u.x - tile.x) + Math.abs(u.y - tile.y) <= 1);
      log(unit.name + ' calls Ember Nova on ' + EF.terrainAt(state, tile.x, tile.y).name +
          ' — ' + victims.length + ' caught in the blast!', '#ffb03c');
      victims.forEach(u => {
        u.hp = Math.max(0, u.hp - 9);
        floater(u, '-9', '#ffb03c', 26);
        if (u.hp === 0) { state.kills++; state.score += u.stats.boss ? 600 : 150; floater(u, 'FELLED', '#ff4d6d', 22); }
      });
      state.busy = true;
      setTimeout(() => { state.busy = false; endActivation(); }, 650);
    }
  }

  function runEnemy(unit) {
    if (state.screen !== 'play' || unit.hp <= 0) { if (state.screen === 'play') endActivation(); return; }
    const plan = EF.planEnemyActivation(state, unit);
    animateMove(unit, plan.path, () => {
      const dest = plan.path[plan.path.length - 1];
      if (dest.x !== unit.x || dest.y !== unit.y) { /* position set by animation */ }
      if (plan.target && plan.target.hp > 0 && EF.inRange(state, unit, plan.target)) {
        log(unit.name + ' (' + unit.stats.label + ') attacks ' + plan.target.name + '!', '#ffb3a3');
        resolveAttack(unit, plan.target, {}, endActivation);
      } else {
        log(unit.name + ' (' + unit.stats.label + ') advances to ' +
            EF.terrainAt(state, unit.x, unit.y).name + '.', '#9fb2d8');
        setTimeout(endActivation, 320);
      }
    });
  }

  function refreshForecast() {
    state.forecast = null;
    const unit = active();
    if (!unit || unit.side !== 'player') return;
    if (state.phase !== 'target' && state.phase !== 'ability' && state.phase !== 'select') return;
    const hovered = EF.unitAt(state, state.cursor.x, state.cursor.y);
    if (!hovered || hovered.side !== 'enemy') return;
    if (state.phase === 'ability') {
      if (unit.stats.ability === 'pierce' && EF.inRange(state, unit, hovered, EF.ABILITIES.pierce.range)) {
        state.forecast = EF.combatForecast(state, unit, hovered, { pierce: true });
      }
      return;
    }
    if (EF.inRange(state, unit, hovered)) state.forecast = EF.combatForecast(state, unit, hovered, {});
  }

  // ---- input-facing API (used by input.js)
  state.actionButtons = function () {
    const unit = active();
    const mine = unit && unit.side === 'player' && state.screen === 'play' && !state.busy;
    const ab = unit && unit.side === 'player' ? EF.ABILITIES[unit.stats.ability] : null;
    return [
      { id: 'attack', label: '⚔ Attack', enabled: !!mine, primary: state.phase === 'target' },
      { id: 'ability', label: ab ? '✦ ' + ab.label + (unit.cd > 0 ? ' (' + unit.cd + ')' : '') : '✦ Ability',
        enabled: !!mine && unit.cd === 0, primary: state.phase === 'ability' },
      { id: 'wait', label: '⏳ Wait', enabled: !!mine, primary: false },
    ];
  };

  state.pressButton = function (id) {
    EF.audio.unlock();
    if (id === 'start') { startMap(0, false); return; }
    if (id === 'next') {
      if (state.victory && state.mapIndex < 2) startMap(state.mapIndex + 1, true);
      else startMap(0, false);
      return;
    }
    const unit = active();
    if (!unit || unit.side !== 'player' || state.busy || state.screen !== 'play') return;
    if (id === 'attack') enterTargetMode('attack');
    else if (id === 'ability') enterTargetMode('ability');
    else if (id === 'wait') { log(unit.name + ' waits.', '#9fb2d8'); endActivation(); }
  };

  state.hoverTile = function (x, y) {
    if (!EF.inBounds(x, y)) return;
    state.cursor = { x, y };
    const unit = active();
    state.pathPreview = null;
    if (state.phase === 'select' && unit && unit.side === 'player' && state.reach && !state.busy) {
      if (state.reach.has(EF.key(x, y)) && !(x === unit.x && y === unit.y)) {
        state.pathPreview = EF.pathTo(state.reach, x, y);
      }
    }
    const hovered = EF.unitAt(state, x, y);
    if (hovered) state.inspectUnit = hovered;
    refreshForecast();
  };

  state.clickTile = function (x, y) {
    EF.audio.unlock();
    if (state.screen !== 'play' || state.busy || state.showHelp) return;
    const unit = active();
    if (!unit || unit.side !== 'player') return;
    const clicked = EF.unitAt(state, x, y);
    if (clicked) state.inspectUnit = clicked;
    state.cursor = { x, y };
    if (state.phase === 'target') {
      if (clicked && clicked.side === 'enemy' && EF.inRange(state, unit, clicked)) {
        state.targetTiles = null; state.forecast = null;
        resolveAttack(unit, clicked, {}, endActivation);
      } else { state.phase = 'select'; state.targetTiles = null; state.hint = 'Attack cancelled.'; }
      return;
    }
    if (state.phase === 'ability') {
      const ab = EF.ABILITIES[unit.stats.ability];
      const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
      const inAbRange = d >= ab.range[0] && d <= ab.range[1];
      if (inAbRange && ab.target === 'tile') { useAbility(unit, null, { x, y }); return; }
      if (inAbRange && ab.target === 'enemy' && clicked && clicked.side === 'enemy') { useAbility(unit, clicked); return; }
      if (inAbRange && ab.target === 'ally' && clicked && clicked.side === 'player') { useAbility(unit, clicked); return; }
      state.phase = 'select'; state.targetTiles = null; state.hint = ab.label + ' cancelled.';
      return;
    }
    // select phase: move if reachable and not yet moved
    if (!state.moved && state.reach && state.reach.has(EF.key(x, y)) && !(x === unit.x && y === unit.y)) {
      moveActiveTo(x, y);
    } else if (clicked && clicked.side === 'enemy' && EF.inRange(state, unit, clicked)) {
      enterTargetMode('attack');
      state.cursor = { x, y };
      refreshForecast();
    } else {
      EF.audio.select();
    }
  };

  state.cancel = function () {
    if (state.showHelp) { state.showHelp = false; return; }
    if (state.phase === 'target' || state.phase === 'ability') {
      state.phase = 'select'; state.targetTiles = null; state.forecast = null;
      state.hint = 'Cancelled. Attack, Ability, Wait — or move.';
    }
  };

  state.confirmCursor = function () {
    if (state.screen === 'title') { state.pressButton('start'); return; }
    if (state.screen === 'over') { state.pressButton('next'); return; }
    state.clickTile(state.cursor.x, state.cursor.y);
  };

  state.cycleInspect = function () {
    const list = living();
    const idx = list.findIndex(u => state.inspectUnit && u.id === state.inspectUnit.id);
    const next = list[(idx + 1) % list.length];
    state.inspectUnit = next;
    state.cursor = { x: next.x, y: next.y };
    refreshForecast();
  };

  // Staging hook for screenshots / automated playtests: drives the real game
  // state through the same functions a player uses.
  state.debug = {
    state, startMap, active,
    units: () => state.units,
    setCursor(x, y) { state.hoverTile(x, y); },
    click(x, y) { state.clickTile(x, y); },
    press(id) { state.pressButton(id); },
    snapshot() {
      return { screen: state.screen, phase: state.phase, round: state.round,
               active: active() ? active().name : null,
               players: living('player').length, enemies: living('enemy').length,
               score: state.score, mapsCleared: state.mapsCleared, busy: state.busy };
    },
  };

  // Pre-load map 1 behind the title so the title sits over a real board.
  startMap(0, false);
  state.screen = 'title';
  return state;
};
