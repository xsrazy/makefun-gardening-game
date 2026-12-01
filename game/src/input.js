// Mouse and keyboard: every click and key is translated into one world action.
// Layout rects come from config.js, the same ones render.js draws, so a button
// is clickable exactly where it is painted.

import { CROPS, LAYOUT, TOOLS } from './config.js';
import { plotAt } from './world.js';

export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';

function toLogical(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * 1280,
    y: ((clientY - rect.top) / rect.height) * 720,
  };
}

function inside(p, r) {
  return p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;
}

export function createInput(canvas, world, hooks) {
  const state = world.state;
  let hoverPlot = -1;

  function seedRowRect(i) {
    return { x: 12, y: LAYOUT.seedRowsY + i * LAYOUT.seedRowH, w: 184, h: LAYOUT.seedRowH - 6 };
  }

  function click(p) {
    const screen = hooks.screen();
    if (screen === 'title') {
      hooks.onStart();
      return;
    }
    if (screen === 'over') {
      hooks.onRestart();
      return;
    }
    if (screen !== 'play') return;

    // Top-right buttons.
    if (inside(p, LAYOUT.muteBtn)) {
      hooks.onToggleMute();
      return;
    }
    if (inside(p, LAYOUT.pauseBtn)) {
      hooks.onTogglePause();
      return;
    }
    // Seed packets: select; the B key (or the packet's buy corner) buys.
    for (let i = 0; i < CROPS.length; i += 1) {
      if (inside(p, seedRowRect(i))) {
        state.selectedSeed = CROPS[i].id;
        hooks.onSound('click');
        return;
      }
    }
    // Sell button.
    if (inside(p, LAYOUT.sellBtn)) {
      world.sellAll();
      return;
    }
    // Toolbelt.
    for (let i = 0; i < TOOLS.length; i += 1) {
      if (inside(p, LAYOUT.toolBtns[i])) {
        state.tool = TOOLS[i].id;
        hooks.onSound('click');
        return;
      }
    }
    // Next day.
    if (inside(p, LAYOUT.nextDayBtn)) {
      world.advanceDay();
      hooks.onSound('click');
      return;
    }
    // A garden plot: the gardener walks over and works it.
    const plot = plotAt(p.x, p.y);
    if (plot >= 0) {
      world.actOn(plot);
      return;
    }
    // Clicking open ground just walks the gardener there.
    if (p.x > LAYOUT.garden.x - 20 && p.x < LAYOUT.garden.x + LAYOUT.garden.bedW + 20
      && p.y > LAYOUT.garden.y - 10 && p.y < LAYOUT.garden.y + 4 * LAYOUT.garden.bedH + 3 * LAYOUT.garden.bedGap + 20) {
      state.gardener.tx = p.x;
      state.gardener.ty = p.y;
      state.gardener.action = null;
    }
  }

  function keyDown(event) {
    const screen = hooks.screen();
    const k = event.key.toLowerCase();
    if (k === 'enter' || k === ' ') {
      if (screen === 'title') {
        hooks.onStart();
        event.preventDefault();
        return;
      }
      if (screen === 'over') {
        hooks.onRestart();
        event.preventDefault();
        return;
      }
      if (k === ' ') {
        // Space uses the current tool on the hovered plot.
        if (hoverPlot >= 0 && screen === 'play') world.actOn(hoverPlot);
        event.preventDefault();
        return;
      }
    }
    if (screen !== 'play') return;
    if (k >= '1' && k <= '6') {
      const crop = CROPS[Number(k) - 1];
      if (crop) {
        state.selectedSeed = crop.id;
        hooks.onSound('click');
      }
      return;
    }
    if (k === 'c') { state.tool = 'can'; hooks.onSound('click'); return; }
    if (k === 'h') { state.tool = 'hand'; hooks.onSound('click'); return; }
    if (k === 't') { state.tool = 'trowel'; hooks.onSound('click'); return; }
    if (k === 'b') { world.buySeed(state.selectedSeed); return; }
    if (k === 's') { world.sellAll(); return; }
    if (k === 'n') { world.advanceDay(); hooks.onSound('click'); return; }
    if (k === 'p' || k === 'escape') { hooks.onTogglePause(); return; }
    if (k === 'm') { hooks.onToggleMute(); return; }
    // Walk the gardener with the arrow keys (W/A/D also move; S sells).
    const g = state.gardener;
    const step = 46;
    let moved = true;
    if (k === 'arrowup' || k === 'w') g.ty = Math.max(90, g.ty - step);
    else if (k === 'arrowdown') g.ty = Math.min(700, g.ty + step);
    else if (k === 'arrowleft' || k === 'a') g.tx = Math.max(240, g.tx - step);
    else if (k === 'arrowright' || k === 'd') g.tx = Math.min(1050, g.tx + step);
    else moved = false;
    if (moved) {
      g.action = null;
      event.preventDefault();
    }
  }

  function mouseMove(event) {
    const p = toLogical(canvas, event.clientX, event.clientY);
    hoverPlot = plotAt(p.x, p.y);
  }

  canvas.addEventListener('click', (event) => {
    click(toLogical(canvas, event.clientX, event.clientY));
  });
  canvas.addEventListener('mousemove', mouseMove);
  window.addEventListener('keydown', keyDown);

  return {
    get hoverPlot() {
      return hoverPlot;
    },
  };
}
