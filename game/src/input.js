// Emberfall Tactics - keyboard + mouse input, canvas scaling, main loop.
'use strict';
window.EF = window.EF || {};

EF.boot = function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const state = EF.createGame();
  window.EMBERFALL = state.debug;

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }
  function tileAt(px, py) {
    const x = Math.floor((px - EF.BOARD_X) / EF.TILE);
    const y = Math.floor((py - EF.BOARD_Y) / EF.TILE);
    return EF.inBounds(x, y) ? { x, y } : null;
  }
  function buttonAt(px, py) {
    return state.buttons.find(b => b.enabled && px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h);
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toGameCoords(event);
    const tile = tileAt(p.x, p.y);
    if (tile) state.hoverTile(tile.x, tile.y);
    canvas.style.cursor = buttonAt(p.x, p.y) || tile ? 'pointer' : 'default';
  });
  canvas.addEventListener('click', (event) => {
    const p = toGameCoords(event);
    const button = buttonAt(p.x, p.y);
    if (button) { state.pressButton(button.id); return; }
    const tile = tileAt(p.x, p.y);
    if (tile) state.clickTile(tile.x, tile.y);
  });

  window.addEventListener('keydown', (event) => {
    const k = event.key.toLowerCase();
    const moves = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
                    arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
    if (moves[k]) {
      event.preventDefault();
      const nx = Math.max(0, Math.min(EF.COLS - 1, state.cursor.x + moves[k][0]));
      const ny = Math.max(0, Math.min(EF.ROWS - 1, state.cursor.y + moves[k][1]));
      state.hoverTile(nx, ny);
    } else if (k === 'enter') { event.preventDefault(); state.confirmCursor(); }
    else if (k === 'tab') { event.preventDefault(); state.cycleInspect(); }
    else if (k === ' ') { event.preventDefault(); state.pressButton('wait'); }
    else if (k === 'escape') state.cancel();
    else if (k === '1') state.pressButton('ability');
    else if (k === '2') state.pressButton('attack');
    else if (k === 'h') state.showHelp = !state.showHelp;
    else if (k === 'm') EF.audio.toggleMute();
  });

  let last = performance.now();
  function frame(now) {
    const dt = now - last; last = now;
    for (const f of state.floaters) f.age += dt;
    state.floaters = state.floaters.filter(f => f.age < 1300);
    EF.render(ctx, state, now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
};
