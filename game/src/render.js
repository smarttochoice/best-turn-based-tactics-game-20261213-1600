// Emberfall Tactics - canvas rendering: board, terrain, unit silhouettes,
// range overlays, turn-order rail, forecast panel, combat log, overlays.
'use strict';
window.EF = window.EF || {};

EF.tileCenter = function (x, y) {
  return { cx: EF.BOARD_X + x * EF.TILE + EF.TILE / 2, cy: EF.BOARD_Y + y * EF.TILE + EF.TILE / 2 };
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
EF.rr = rr;

function drawTerrainTile(ctx, state, x, y, t) {
  const px = EF.BOARD_X + x * EF.TILE, py = EF.BOARD_Y + y * EF.TILE;
  const ch = state.rows[y][x];
  const terr = EF.TERRAIN[ch];
  ctx.fillStyle = (x + y) % 2 ? terr.color : terr.dark;
  if (ch === '.' || ch === 'R') ctx.fillStyle = (x + y) % 2 ? terr.color : terr.dark;
  ctx.fillRect(px, py, EF.TILE, EF.TILE);
  const seed = (x * 31 + y * 17) % 5;
  ctx.save();
  if (ch === 'F') {
    for (const [ox, oy, s] of [[18, 22, 15], [42, 18, 12], [30, 42, 16], [48, 44, 11]]) {
      ctx.fillStyle = '#274d22';
      ctx.beginPath(); ctx.moveTo(px + ox, py + oy - s); ctx.lineTo(px + ox - s * 0.7, py + oy + s * 0.6);
      ctx.lineTo(px + ox + s * 0.7, py + oy + s * 0.6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a3d24'; ctx.fillRect(px + ox - 2, py + oy + s * 0.5, 4, 7);
    }
  } else if (ch === 'H') {
    ctx.strokeStyle = 'rgba(90,70,35,.55)'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(px + 32, py + 40, 10 + i * 9, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    }
    ctx.fillStyle = '#8a713f'; ctx.beginPath();
    ctx.moveTo(px + 32, py + 14); ctx.lineTo(px + 24, py + 28); ctx.lineTo(px + 40, py + 28); ctx.closePath(); ctx.fill();
  } else if (ch === '~') {
    ctx.strokeStyle = 'rgba(220,240,255,.7)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const wy = py + 16 + i * 16 + ((t / 600 + seed) % 2);
      ctx.beginPath();
      ctx.moveTo(px + 8, wy); ctx.quadraticCurveTo(px + 20, wy - 6, px + 32, wy);
      ctx.quadraticCurveTo(px + 44, wy + 6, px + 56, wy); ctx.stroke();
    }
  } else if (ch === '=') {
    ctx.fillStyle = '#7d5433'; ctx.fillRect(px, py + 6, EF.TILE, EF.TILE - 12);
    ctx.fillStyle = '#a97a4c';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 3 + i * 16, py + 9, 12, EF.TILE - 18);
    ctx.fillStyle = '#5f3f24'; ctx.fillRect(px, py + 4, EF.TILE, 5); ctx.fillRect(px, py + EF.TILE - 9, EF.TILE, 5);
  } else if (ch === 'K') {
    ctx.fillStyle = '#a7aabd'; ctx.fillRect(px + 8, py + 14, 48, 42);
    ctx.fillStyle = '#c3c7d6';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 8 + i * 13, py + 6, 9, 12);
    ctx.fillStyle = '#4a4d63'; ctx.fillRect(px + 26, py + 34, 12, 22);
    ctx.fillStyle = '#e8b64c'; ctx.beginPath(); ctx.arc(px + 32, py + 26, 4, 0, 7); ctx.fill();
  } else if (ch === 'R') {
    ctx.fillStyle = 'rgba(120,95,55,.35)';
    ctx.beginPath(); ctx.ellipse(px + 20 + seed * 5, py + 22, 7, 4, 0.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(px + 42, py + 44, 8, 4, -0.3, 0, 7); ctx.fill();
  } else if (ch === 'M') {
    ctx.fillStyle = '#857768';
    ctx.beginPath(); ctx.moveTo(px + 32, py + 6); ctx.lineTo(px + 8, py + 56); ctx.lineTo(px + 56, py + 56); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e4da';
    ctx.beginPath(); ctx.moveTo(px + 32, py + 6); ctx.lineTo(px + 24, py + 22); ctx.lineTo(px + 40, py + 22); ctx.closePath(); ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(60,90,40,.5)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const gx = px + 14 + ((seed * 13 + i * 19) % 36), gy = py + 44 - i * 8;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 8); ctx.moveTo(gx + 4, gy); ctx.lineTo(gx + 7, gy - 9); ctx.stroke();
    }
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(20,26,18,.28)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, EF.TILE - 1, EF.TILE - 1);
}

// Distinct silhouette per class, drawn with simple vector shapes.
function drawUnitFigure(ctx, unit, cx, cy, t) {
  const c = unit.stats.color, trim = unit.stats.trim;
  const bob = Math.sin(t / 420 + unit.id * 1.7) * 1.6;
  cy += bob;
  const s = unit.stats.boss ? 1.18 : unit.cls === 'brute' ? 1.12 : 1;
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,.30)';
  ctx.beginPath(); ctx.ellipse(0, 24, 18, 6, 0, 0, 7); ctx.fill();
  // body cloak / torso
  ctx.fillStyle = c;
  ctx.beginPath();
  ctx.moveTo(-13, 24); ctx.quadraticCurveTo(-15, -2, -8, -12);
  ctx.lineTo(8, -12); ctx.quadraticCurveTo(15, -2, 13, 24); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 2; ctx.stroke();
  // head
  ctx.fillStyle = '#f0c8a0';
  ctx.beginPath(); ctx.arc(0, -19, 8.5, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#20242e';
  ctx.beginPath(); ctx.arc(-3, -19, 1.4, 0, 7); ctx.arc(3, -19, 1.4, 0, 7); ctx.fill();

  ctx.lineWidth = 3; ctx.lineCap = 'round';
  switch (unit.cls) {
    case 'knight': // helm plume + big shield + sword
      ctx.strokeStyle = '#d7e6ff'; ctx.beginPath(); ctx.moveTo(0, -28); ctx.quadraticCurveTo(8, -34, 13, -28); ctx.stroke();
      ctx.fillStyle = '#cfd9e8'; ctx.beginPath(); ctx.arc(0, -21, 9, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#3a63a0'; rr(ctx, -19, -8, 15, 26, 4); ctx.fill();
      ctx.strokeStyle = '#e8eef8'; ctx.lineWidth = 2; rr(ctx, -19, -8, 15, 26, 4); ctx.stroke();
      ctx.fillStyle = '#e8b64c'; ctx.beginPath(); ctx.arc(-11.5, 4, 3.4, 0, 7); ctx.fill();
      ctx.strokeStyle = '#e8eef8'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(13, 8); ctx.lineTo(23, -14); ctx.stroke();
      break;
    case 'archer': // hood + bow
      ctx.fillStyle = '#3d7a42'; ctx.beginPath(); ctx.arc(0, -20, 10.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(15, 0, 17, -Math.PI / 2.4, Math.PI / 2.4); ctx.stroke();
      ctx.strokeStyle = '#f2ead2'; ctx.lineWidth = 1.4;
      const bx = 15 + 17 * Math.cos(Math.PI / 2.4), by = 17 * Math.sin(Math.PI / 2.4);
      ctx.beginPath(); ctx.moveTo(bx, -by); ctx.lineTo(bx, by); ctx.stroke();
      ctx.strokeStyle = '#e8eef8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(24, 0); ctx.stroke();
      break;
    case 'mage': // tall hat + staff orb
      ctx.fillStyle = '#6d3f96';
      ctx.beginPath(); ctx.moveTo(0, -46); ctx.lineTo(-12, -24); ctx.lineTo(12, -24); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e8b64c'; ctx.beginPath(); ctx.arc(0, -34, 2.6, 0, 7); ctx.fill();
      ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(16, 22); ctx.lineTo(16, -22); ctx.stroke();
      ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.arc(16, -27, 6, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(16, -27, 3, 0, 7); ctx.fill();
      break;
    case 'cleric': // halo ring + cross staff
      ctx.strokeStyle = '#ffe9a3'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(0, -32, 9, 3.4, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = '#c9a23a'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(15, 22); ctx.lineTo(15, -20); ctx.moveTo(8, -13); ctx.lineTo(22, -13); ctx.stroke();
      ctx.fillStyle = '#fff6d8'; ctx.fillRect(-3, -6, 6, 16); ctx.fillRect(-7, -1, 14, 5);
      break;
    case 'scout': // hood + twin daggers
      ctx.fillStyle = '#2a857c'; ctx.beginPath(); ctx.arc(0, -20, 10.5, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
      ctx.strokeStyle = '#e8eef8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-12, 6); ctx.lineTo(-22, -4); ctx.moveTo(12, 6); ctx.lineTo(22, -4); ctx.stroke();
      ctx.strokeStyle = trim; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-8, 2); ctx.lineTo(8, 12); ctx.stroke();
      break;
    case 'raider': // horned cap + axe
      ctx.strokeStyle = '#e8dcc8'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(-8, -26); ctx.quadraticCurveTo(-16, -30, -15, -20);
      ctx.moveTo(8, -26); ctx.quadraticCurveTo(16, -30, 15, -20); ctx.stroke();
      ctx.strokeStyle = '#7a5230'; ctx.beginPath(); ctx.moveTo(14, 16); ctx.lineTo(18, -14); ctx.stroke();
      ctx.fillStyle = '#c8ccd4'; ctx.beginPath();
      ctx.moveTo(18, -16); ctx.quadraticCurveTo(30, -12, 28, 0); ctx.quadraticCurveTo(22, -4, 18, -2); ctx.closePath(); ctx.fill();
      break;
    case 'crossbow':
      ctx.fillStyle = '#6e4a26'; ctx.beginPath(); ctx.arc(0, -21, 9.5, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#5a3d24'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(2, 2); ctx.lineTo(20, 2); ctx.stroke();
      ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(20, -10); ctx.lineTo(20, 14); ctx.stroke();
      ctx.strokeStyle = '#f2ead2'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(20, -10); ctx.lineTo(8, 2); ctx.lineTo(20, 14); ctx.stroke();
      break;
    case 'hexer': // pointed hood + green orb
      ctx.fillStyle = '#4c2a5e';
      ctx.beginPath(); ctx.moveTo(2, -42); ctx.lineTo(-11, -22); ctx.lineTo(11, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7ee08a'; ctx.beginPath(); ctx.arc(16, -8, 6, 0, 7); ctx.fill();
      ctx.fillStyle = '#d8ffd8'; ctx.beginPath(); ctx.arc(16, -8, 2.6, 0, 7); ctx.fill();
      break;
    case 'brute': // broad shoulders + club
      ctx.fillStyle = c; rr(ctx, -20, -14, 40, 16, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#6e4a26'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(16, 10); ctx.lineTo(26, -14); ctx.stroke();
      ctx.fillStyle = '#8a6a42'; ctx.beginPath(); ctx.arc(27, -17, 7, 0, 7); ctx.fill();
      break;
    case 'lancer': // crest + long lance
      ctx.strokeStyle = '#ffd2e2'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, -28); ctx.quadraticCurveTo(-4, -38, -12, -34); ctx.stroke();
      ctx.strokeStyle = '#c8ccd4'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(10, 20); ctx.lineTo(24, -30); ctx.stroke();
      ctx.fillStyle = '#e8eef8'; ctx.beginPath();
      ctx.moveTo(24, -36); ctx.lineTo(20, -26); ctx.lineTo(28, -26); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#a83a5e'; ctx.beginPath();
      ctx.moveTo(22, -24); ctx.lineTo(30, -18); ctx.lineTo(21, -16); ctx.closePath(); ctx.fill();
      break;
    case 'warlord': // crown + cape + greatsword
      ctx.fillStyle = '#3a1620';
      ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(-22, 26); ctx.lineTo(-8, 24); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(14, -8); ctx.lineTo(22, 26); ctx.lineTo(8, 24); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8b64c';
      ctx.beginPath(); ctx.moveTo(-9, -26); ctx.lineTo(-9, -34); ctx.lineTo(-4, -29); ctx.lineTo(0, -36);
      ctx.lineTo(4, -29); ctx.lineTo(9, -34); ctx.lineTo(9, -26); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e8eef8'; ctx.lineWidth = 4.4;
      ctx.beginPath(); ctx.moveTo(14, 12); ctx.lineTo(26, -20); ctx.stroke();
      ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(9, 6); ctx.lineTo(19, 12); ctx.stroke();
      break;
    default:
      ctx.fillStyle = trim; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(unit.stats.glyph, 0, 8);
  }
  ctx.restore();
}

function drawUnit(ctx, state, unit, t) {
  const cx = unit.px, cy = unit.py;
  const active = state.activeId === unit.id && state.phase !== 'over';
  // side ring: blue allies, red enemies; active unit gets a pulsing gold ring
  ctx.beginPath(); ctx.ellipse(cx, cy + 25, 21, 8, 0, 0, 7);
  ctx.fillStyle = unit.side === 'player' ? 'rgba(70,140,255,.85)' : 'rgba(230,70,55,.85)';
  ctx.fill();
  if (active) {
    ctx.beginPath(); ctx.ellipse(cx, cy + 25, 26 + Math.sin(t / 180) * 2.5, 10, 0, 0, 7);
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.moveTo(cx - 8, cy - 58 + Math.sin(t / 200) * 3);
    ctx.lineTo(cx + 8, cy - 58 + Math.sin(t / 200) * 3); ctx.lineTo(cx, cy - 47 + Math.sin(t / 200) * 3);
    ctx.closePath(); ctx.fill();
  }
  if (unit.shielded > 0) {
    ctx.beginPath(); ctx.arc(cx, cy - 2, 27, 0, 7);
    ctx.strokeStyle = 'rgba(140,200,255,.9)'; ctx.lineWidth = 3; ctx.stroke();
  }
  drawUnitFigure(ctx, unit, cx, cy, t);
  if (unit.marked > 0) {
    ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy - 16, 12, 0, 7); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 17, cy - 16); ctx.lineTo(cx - 8, cy - 16);
    ctx.moveTo(cx + 8, cy - 16); ctx.lineTo(cx + 17, cy - 16);
    ctx.moveTo(cx, cy - 33); ctx.lineTo(cx, cy - 24);
    ctx.stroke();
  }
  // HP bar with numbers
  const w = 46, frac = Math.max(0, unit.hp / unit.maxhp);
  ctx.fillStyle = 'rgba(10,12,16,.78)'; rr(ctx, cx - w / 2 - 2, cy + 29, w + 4, 13, 4); ctx.fill();
  ctx.fillStyle = frac > 0.5 ? '#57c84d' : frac > 0.25 ? '#e8b64c' : '#e04a3a';
  if (frac > 0) { rr(ctx, cx - w / 2, cy + 31, w * frac, 9, 3); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(unit.hp + '/' + unit.maxhp, cx, cy + 39.5);
  if (unit.stats.boss) {
    ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 12px Verdana, sans-serif';
    ctx.fillText('★ BOSS', cx, cy - 62);
  }
}

function panelBox(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(24,28,40,.94)'; rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(232,182,76,.55)'; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 12); ctx.stroke();
  if (title) {
    ctx.fillStyle = '#e8b64c'; ctx.font = 'bold 15px Verdana, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(title, x + 14, y + 22);
  }
}

function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
  const words = String(text).split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      ctx.fillText(line.trim(), x, y + lines * lineH); lines++;
      if (lines >= maxLines) return lines;
      line = '';
    }
    line += word + ' ';
  }
  if (line.trim() && lines < maxLines) { ctx.fillText(line.trim(), x, y + lines * lineH); lines++; }
  return lines;
}

EF.render = function (ctx, state, t) {
  const W = 1280, H = 720;
  state.buttons = [];
  // backdrop
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#1d2436'); grad.addColorStop(1, '#12161f');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);

  // header
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('EMBERFALL TACTICS', 24, 42);
  ctx.fillStyle = '#cdd6ea'; ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.fillText(state.mapName + '   ·   Round ' + state.round + '   ·   Score ' + state.score, 24, 68);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9fb2d8'; ctx.font = '14px Verdana, sans-serif';
  ctx.fillText(state.objective, 1256, 34);
  ctx.fillStyle = state.bannerColor || '#ffd94d'; ctx.font = 'bold 19px Verdana, sans-serif';
  ctx.fillText(state.banner, 1256, 62);

  // board frame + terrain
  ctx.fillStyle = '#0d1017'; rr(ctx, EF.BOARD_X - 8, EF.BOARD_Y - 8, EF.COLS * EF.TILE + 16, EF.ROWS * EF.TILE + 16, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(232,182,76,.6)'; ctx.lineWidth = 2;
  rr(ctx, EF.BOARD_X - 8, EF.BOARD_Y - 8, EF.COLS * EF.TILE + 16, EF.ROWS * EF.TILE + 16, 12); ctx.stroke();
  for (let y = 0; y < EF.ROWS; y++) for (let x = 0; x < EF.COLS; x++) drawTerrainTile(ctx, state, x, y, t);

  const active = state.units.find(u => u.id === state.activeId);
  // move overlay (translucent blue diamonds keep terrain readable)
  if (state.reach && state.phase === 'select' && active && active.side === 'player') {
    for (const node of state.reach.values()) {
      if (node.x === active.x && node.y === active.y) continue;
      const { cx, cy } = EF.tileCenter(node.x, node.y);
      ctx.fillStyle = 'rgba(80,160,255,.34)';
      ctx.beginPath(); ctx.moveTo(cx, cy - 24); ctx.lineTo(cx + 24, cy); ctx.lineTo(cx, cy + 24); ctx.lineTo(cx - 24, cy);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(160,210,255,.85)'; ctx.lineWidth = 1.6; ctx.stroke();
    }
  }
  // attack / ability target overlay (red corner brackets, board stays visible)
  if (state.targetTiles && (state.phase === 'target' || state.phase === 'ability')) {
    for (const tile of state.targetTiles) {
      const px = EF.BOARD_X + tile.x * EF.TILE, py = EF.BOARD_Y + tile.y * EF.TILE;
      ctx.fillStyle = state.phase === 'ability' ? 'rgba(255,170,60,.20)' : 'rgba(255,70,55,.20)';
      ctx.fillRect(px + 3, py + 3, EF.TILE - 6, EF.TILE - 6);
      ctx.strokeStyle = state.phase === 'ability' ? '#ffb03c' : '#ff5a4d'; ctx.lineWidth = 3.4;
      const L = 15;
      for (const [sx, sy, dx, dy] of [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]]) {
        const ox = px + 4 + sx * (EF.TILE - 8), oy = py + 4 + sy * (EF.TILE - 8);
        ctx.beginPath(); ctx.moveTo(ox + dx * L, oy); ctx.lineTo(ox, oy); ctx.lineTo(ox, oy + dy * L); ctx.stroke();
      }
    }
  }
  // path preview
  if (state.pathPreview && state.pathPreview.length > 1) {
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.setLineDash([2, 9]);
    ctx.beginPath();
    state.pathPreview.forEach((p, i) => {
      const { cx, cy } = EF.tileCenter(p.x, p.y);
      if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
    });
    ctx.stroke(); ctx.setLineDash([]);
    const last = state.pathPreview[state.pathPreview.length - 1];
    const c = EF.tileCenter(last.x, last.y);
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(c.cx, c.cy, 17, 0, 7); ctx.stroke();
  }
  // hover / keyboard cursor
  if (state.cursor && state.phase !== 'over') {
    const px = EF.BOARD_X + state.cursor.x * EF.TILE, py = EF.BOARD_Y + state.cursor.y * EF.TILE;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    rr(ctx, px + 2, py + 2, EF.TILE - 4, EF.TILE - 4, 6); ctx.stroke();
  }
  // units sorted by row for overlap sanity
  const living = state.units.filter(u => u.hp > 0).sort((a, b) => a.py - b.py);
  for (const u of living) drawUnit(ctx, state, u, t);

  // projectiles
  for (const p of state.projectiles) {
    ctx.strokeStyle = p.color; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05); ctx.lineTo(p.x, p.y); ctx.stroke();
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, 7); ctx.fill();
  }
  // floating combat text
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1300);
    ctx.font = 'bold ' + f.size + 'px Verdana, sans-serif';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.75)';
    ctx.strokeText(f.text, f.x, f.y - f.age * 0.045);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y - f.age * 0.045);
    ctx.globalAlpha = 1;
  }

  drawSidePanel(ctx, state, active, t);

  if (state.screen === 'title') drawTitle(ctx, state, t);
  if (state.showHelp) drawHelp(ctx);
  if (state.screen === 'over') drawGameOver(ctx, state);
};

function drawSidePanel(ctx, state, active, t) {
  const x = EF.PANEL_X, w = 440;
  // ---- turn order rail
  panelBox(ctx, x, 84, w, 132, 'TURN ORDER  (initiative by SPD)');
  const order = state.queueIds.map(id => state.units.find(u => u.id === id)).filter(u => u && u.hp > 0);
  order.slice(0, 12).forEach((u, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const cx = x + 12 + col * 106, cy = 116 + row * 34;
    const isActive = u.id === state.activeId;
    const done = state.actedIds.has(u.id);
    ctx.fillStyle = isActive ? '#5a4a14' : done ? 'rgba(60,66,84,.55)' : u.side === 'player' ? '#24365c' : '#5c2a28';
    rr(ctx, cx, cy, 100, 30, 7); ctx.fill();
    ctx.strokeStyle = isActive ? '#ffd94d' : 'rgba(255,255,255,.25)'; ctx.lineWidth = isActive ? 2.6 : 1.2;
    rr(ctx, cx, cy, 100, 30, 7); ctx.stroke();
    ctx.fillStyle = u.stats.color; ctx.beginPath(); ctx.arc(cx + 14, cy + 15, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(u.stats.glyph, cx + 14, cy + 18.5);
    ctx.textAlign = 'left'; ctx.font = 'bold 12.5px Verdana, sans-serif';
    ctx.fillStyle = done ? '#8b94a8' : '#f2f5fc';
    ctx.fillText(u.name, cx + 26, cy + 13);
    ctx.font = '10.5px Verdana, sans-serif'; ctx.fillStyle = '#aebad2';
    ctx.fillText(u.stats.label + ' · ' + u.hp + 'hp', cx + 26, cy + 25.5);
  });

  // ---- forecast / unit card
  panelBox(ctx, x, 226, w, 196, state.forecast ? 'DAMAGE FORECAST' : 'UNIT');
  ctx.textAlign = 'left';
  if (state.forecast) {
    const f = state.forecast;
    ctx.fillStyle = '#f2f5fc'; ctx.font = 'bold 19px Verdana, sans-serif';
    ctx.fillText(f.attacker.name + ' (' + f.attacker.stats.label + ')  →  ' + f.defender.name + ' (' + f.defender.stats.label + ')', x + 14, 262);
    ctx.font = 'bold 21px Verdana, sans-serif'; ctx.fillStyle = '#ffd94d';
    ctx.fillText(f.atk.hit + '% to hit · ' + f.atk.dmg + ' damage' + (f.atk.kills ? ' · LETHAL!' : ''), x + 14, 292);
    ctx.font = '15px Verdana, sans-serif'; ctx.fillStyle = '#cdd6ea';
    ctx.fillText(f.defender.name + ' HP ' + f.defender.hp + ' → ' + f.defenderHpAfter +
      (f.counter ? '   ·   Counter ' + f.counter.hit + '% for ' + f.counter.dmg +
        ' (' + f.attacker.name + ' ' + f.attacker.hp + ' → ' + f.attackerHpAfter + ')'
        : '   ·   No counterattack'), x + 14, 318);
    ctx.font = '13.5px Verdana, sans-serif'; ctx.fillStyle = '#9fb2d8';
    let ly = 342;
    for (const reason of f.atk.reasons.slice(0, 4)) { ctx.fillText('• ' + reason, x + 14, ly); ly += 19; }
    ctx.fillStyle = '#7ee08a'; ctx.font = 'bold 14px Verdana, sans-serif';
    ctx.fillText('Click target to strike · Esc to cancel', x + 14, 410);
  } else {
    const shown = state.inspectUnit || active;
    if (shown) {
      ctx.fillStyle = shown.stats.color; ctx.beginPath(); ctx.arc(x + 34, 268, 17, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 16px Verdana, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(shown.stats.glyph, x + 34, 274);
      ctx.textAlign = 'left'; ctx.fillStyle = '#f2f5fc'; ctx.font = 'bold 20px Verdana, sans-serif';
      ctx.fillText(shown.name + ' — ' + shown.stats.label + (shown.side === 'enemy' ? ' (enemy)' : ''), x + 60, 276);
      ctx.font = '15.5px Verdana, sans-serif'; ctx.fillStyle = '#cdd6ea';
      const r = EF.rangeOf(state, shown);
      ctx.fillText('HP ' + shown.hp + '/' + shown.maxhp + '   ATK ' + shown.stats.atk + '   DEF ' + shown.stats.def +
        '   MOVE ' + shown.stats.move + '   RANGE ' + r[0] + '-' + r[1] + '   SPD ' + shown.stats.spd, x + 14, 306);
      const terr = EF.terrainAt(state, shown.x, shown.y);
      ctx.fillStyle = '#9fb2d8'; ctx.font = '14px Verdana, sans-serif';
      wrapText(ctx, 'Standing on ' + terr.name + ': ' + terr.note, x + 14, 330, w - 28, 18, 2);
      if (shown.side === 'player') {
        const ab = EF.ABILITIES[shown.stats.ability];
        ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 15px Verdana, sans-serif';
        ctx.fillText('Ability: ' + ab.label + (shown.cd > 0 ? '  (cooldown ' + shown.cd + ')' : '  (ready)'), x + 14, 358);
        ctx.fillStyle = '#cdd6ea'; ctx.font = '13.5px Verdana, sans-serif';
        wrapText(ctx, ab.desc, x + 14, 380, w - 28, 18, 2);
      } else if (shown.marked > 0 || shown.shielded > 0) {
        ctx.fillStyle = '#ff8fa3'; ctx.font = 'bold 14px Verdana, sans-serif';
        ctx.fillText(shown.marked > 0 ? 'MARKED: +20 hit / +3 dmg taken' : 'Shielded by Shield Wall', x + 14, 358);
      }
      ctx.fillStyle = '#8b94a8'; ctx.font = '13px Verdana, sans-serif';
      ctx.fillText(state.hint, x + 14, 410);
    }
  }

  // ---- action buttons
  const by = 432;
  const buttons = state.actionButtons();
  const bw = (w - 12 * (buttons.length - 1)) / Math.max(1, buttons.length);
  buttons.forEach((b, i) => {
    const bx = x + i * (bw + 12);
    ctx.fillStyle = b.enabled ? (b.primary ? '#7a5c14' : '#2c3a5c') : 'rgba(50,56,72,.7)';
    rr(ctx, bx, by, bw, 46, 9); ctx.fill();
    ctx.strokeStyle = b.enabled ? '#e8b64c' : 'rgba(255,255,255,.18)'; ctx.lineWidth = 2;
    rr(ctx, bx, by, bw, 46, 9); ctx.stroke();
    ctx.fillStyle = b.enabled ? '#fff' : '#77809a';
    ctx.font = 'bold 15px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(b.label, bx + bw / 2, by + 29);
    state.buttons.push({ id: b.id, x: bx, y: by, w: bw, h: 46, enabled: b.enabled });
  });

  // ---- combat log
  panelBox(ctx, x, 490, w, 182, 'COMBAT LOG');
  ctx.textAlign = 'left'; ctx.font = '13.5px Verdana, sans-serif';
  state.log.slice(-8).forEach((entry, i) => {
    ctx.fillStyle = entry.color || '#cdd6ea';
    const text = entry.text.length > 58 ? entry.text.slice(0, 57) + '…' : entry.text;
    ctx.fillText(text, x + 14, 532 + i * 17.5);
  });
  ctx.fillStyle = '#77809a'; ctx.font = '12.5px Verdana, sans-serif';
  ctx.fillText('Arrows/WASD cursor · Enter confirm · Tab next · Space wait · H help · M mute' +
    (EF.audio.isMuted() ? ' (muted)' : ''), x + 14, 694);
}

function drawTitle(ctx, state, t) {
  ctx.fillStyle = 'rgba(10,13,20,.82)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 76px Georgia, serif';
  ctx.fillText('EMBERFALL', 640, 210);
  ctx.fillStyle = '#f2f5fc'; ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('T A C T I C S', 640, 268);
  ctx.fillStyle = '#cdd6ea'; ctx.font = '19px Verdana, sans-serif';
  ctx.fillText('Five heroes. Three maps. Initiative decides who strikes first —', 640, 322);
  ctx.fillText('terrain, marks, shields and ember decide who walks away.', 640, 350);
  ctx.font = '16px Verdana, sans-serif'; ctx.fillStyle = '#9fb2d8';
  ctx.fillText('Knight · Archer · Mage · Cleric · Scout   vs   Raiders, Hexers, Brutes and Warlord Vex', 640, 398);
  const pulse = 0.75 + Math.sin(t / 300) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#7a5c14'; rr(ctx, 490, 440, 300, 62, 12); ctx.fill();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3; rr(ctx, 490, 440, 300, 62, 12); ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff'; ctx.font = 'bold 26px Verdana, sans-serif';
  ctx.fillText('▶  START CAMPAIGN', 640, 480);
  state.buttons.push({ id: 'start', x: 490, y: 440, w: 300, h: 62, enabled: true });
  ctx.fillStyle = '#77809a'; ctx.font = '15px Verdana, sans-serif';
  ctx.fillText('Click or press Enter · H for help · keyboard + mouse', 640, 545);
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(10,13,20,.90)'; ctx.fillRect(0, 0, 1280, 720);
  panelBox(ctx, 290, 70, 700, 580, 'HOW TO PLAY');
  ctx.textAlign = 'left'; ctx.fillStyle = '#e6ecf8'; ctx.font = '16.5px Verdana, sans-serif';
  const lines = [
    'Units act in initiative order (SPD) — allies and enemies interleaved.',
    'On your unit: click a blue tile to move (path preview shows the route),',
    'then Attack, use its Ability, or Wait. Hover an enemy for the forecast:',
    'hit %, damage, counterattack and every terrain reason, before you commit.',
    '',
    'Terrain: Forest +20 avoid · Hill +1 ranged range/+2 dmg · Fort +25 avoid,',
    '+2 DEF, heals 4/round · River blocks, bridges cross · Road grants +1 move.',
    '',
    'Combos: Archer Mark (+20 hit, +3 dmg) feeds Scout Pierce and Mage Nova.',
    'Knight Shield Wall covers adjacent allies. Cleric Mend resets a holder.',
    'Abilities have cooldowns. The enemy AI hunts your Cleric, finishes the',
    'wounded, takes cover and refuses suicidal counters — plan around it.',
    '',
    'Keys: Arrows/WASD cursor · Enter confirm · Tab next unit · Space wait',
    'Esc cancel · 1 ability · H help · M mute. Win all 3 maps for the campaign.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 330, 140 + i * 27));
  ctx.fillStyle = '#ffd94d'; ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.fillText('Press H or Esc to close', 330, 615);
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = state.victory ? 'rgba(20,34,16,.78)' : 'rgba(40,14,14,.82)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.victory ? '#a8e063' : '#ff7a6b';
  ctx.font = 'bold 68px Georgia, serif';
  ctx.fillText(state.victory ? 'VICTORY!' : 'DEFEAT', 640, 240);
  ctx.fillStyle = '#f2f5fc'; ctx.font = '22px Verdana, sans-serif';
  ctx.fillText(state.overText, 640, 292);
  ctx.font = 'bold 26px Verdana, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText('Score ' + state.score + '   ·   Maps cleared ' + state.mapsCleared + '/3' +
    '   ·   Enemies felled ' + state.kills, 640, 345);
  ctx.fillStyle = '#7a5c14'; rr(ctx, 500, 400, 280, 60, 12); ctx.fill();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3; rr(ctx, 500, 400, 280, 60, 12); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.fillText(state.victory && state.mapsCleared < 3 ? '▶  NEXT MAP' : '↻  PLAY AGAIN', 640, 439);
  state.buttons.push({ id: 'next', x: 500, y: 400, w: 280, h: 60, enabled: true });
  ctx.fillStyle = '#9fb2d8'; ctx.font = '15px Verdana, sans-serif';
  ctx.fillText('Press Enter to continue', 640, 505);
}
