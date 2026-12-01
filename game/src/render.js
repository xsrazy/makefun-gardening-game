// Every pixel of Petal & Spade: the garden, the gardener with the watering can,
// the crops at five stages of growth, the season calendar, the seed and harvest
// inventories, and the title / pause / year-end screens. Pure canvas, no images.

import { CROPS, CROP_BY_ID, DAYS_PER_SEASON, FIELD, FONT, GOAL_EARNED, LAYOUT, PALETTE, SEASONS, TOOLS, YEAR_DAYS } from './config.js';
import { isReady, plotRect, seasonForDay, stageOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = '') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

/** Word-wrap `s` into lines that fit `maxW`, drawn from (x, y) downward. Returns lines used. */
function wrapText(ctx, s, x, y, maxW, size, color, lineH) {
  ctx.font = `${size}px ${FONT}`;
  const words = s.split(' ');
  let line = '';
  let used = 0;
  for (const word of words) {
    const trial = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(trial).width > maxW && line !== '') {
      text(ctx, line, x, y + used * lineH, size, color);
      used += 1;
      line = word;
    } else {
      line = trial;
    }
  }
  if (line !== '') {
    text(ctx, line, x, y + used * lineH, size, color);
    used += 1;
  }
  return used;
}

/** Shorten `s` with an ellipsis so it fits `maxW` at `size`. */
function fitText(ctx, s, maxW, size) {
  ctx.font = `${size}px ${FONT}`;
  if (ctx.measureText(s).width <= maxW) return s;
  let cut = s;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxW) cut = cut.slice(0, -1);
  return `${cut}…`;
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function seasonIcon(ctx, id, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  if (id === 'spring') {
    ctx.fillStyle = '#f48fb1';
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * s * 0.45, Math.sin(a) * s * 0.45, s * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffcf3f';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'summer') {
    ctx.strokeStyle = '#ffb300';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55);
      ctx.lineTo(Math.cos(a) * s * 0.95, Math.sin(a) * s * 0.95);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffcf3f';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'autumn') {
    ctx.fillStyle = '#e65100';
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.5, s * 0.8, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8d4000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.5);
    ctx.lineTo(s * 0.5, s * 0.9);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#bfe8ff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(-Math.cos(a) * s * 0.9, -Math.sin(a) * s * 0.9);
      ctx.lineTo(Math.cos(a) * s * 0.9, Math.sin(a) * s * 0.9);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCrop(ctx, crop, stage, cx, baseY, t, ready) {
  const sway = Math.sin(t * 1.6 + cx * 0.05) * 2;
  ctx.save();
  ctx.translate(cx + sway, baseY);
  if (stage === 0) {
    ctx.fillStyle = '#5d4030';
    for (const [dx, dy] of [[-14, -2], [0, -6], [14, -2]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 1) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -16);
    ctx.stroke();
    leaf(ctx, 0, -14, 14, -0.7, crop.leaf);
    leaf(ctx, 0, -14, 14, 0.7, crop.leaf);
  } else if (stage === 2) {
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i - 2) * 0.45;
      leaf(ctx, 0, -6, 26, a, crop.leaf);
    }
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -22);
    ctx.stroke();
  } else if (stage === 3) {
    for (let i = 0; i < 6; i += 1) {
      const a = -Math.PI / 2 + (i - 2.5) * 0.4;
      leaf(ctx, 0, -8, 32, a, crop.leaf);
    }
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-16, -26], [10, -32], [0, -18]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Mature: each crop fruits in its own shape.
    if (crop.id === 'lettuce') {
      ctx.fillStyle = crop.leaf;
      for (const [dx, dy, r] of [[-12, -12, 14], [10, -14, 15], [0, -26, 16]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(0, -26, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.id === 'carrot') {
      for (let i = 0; i < 5; i += 1) {
        const a = -Math.PI / 2 + (i - 2) * 0.4;
        leaf(ctx, 0, -14, 34, a, crop.leaf);
      }
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.moveTo(-10, -8);
      ctx.lineTo(10, -8);
      ctx.lineTo(0, 4);
      ctx.closePath();
      ctx.fill();
    } else if (crop.id === 'strawberry') {
      for (let i = 0; i < 6; i += 1) {
        const a = -Math.PI / 2 + (i - 2.5) * 0.42;
        leaf(ctx, 0, -8, 30, a, crop.leaf);
      }
      ctx.fillStyle = crop.fruit;
      for (const [dx, dy] of [[-18, -14], [14, -20], [0, -8], [-6, -26]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd9de';
        ctx.beginPath();
        ctx.arc(dx - 2, dy - 2, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = crop.fruit;
      }
    } else if (crop.id === 'tomato') {
      ctx.strokeStyle = '#4a7c2f';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(6, -30, -4, -52);
      ctx.stroke();
      for (let i = 0; i < 4; i += 1) leaf(ctx, -2, -30 - i * 6, 18, -0.9 + i * 0.5, crop.leaf);
      ctx.fillStyle = crop.fruit;
      for (const [dx, dy] of [[-16, -34], [12, -44], [4, -24]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath();
        ctx.arc(dx - 3, dy - 3, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = crop.fruit;
      }
    } else if (crop.id === 'pumpkin') {
      for (let i = 0; i < 5; i += 1) leaf(ctx, 0, -6, 26, -Math.PI / 2 + (i - 2) * 0.5, crop.leaf);
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(0, -14, 24, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c85a00';
      ctx.lineWidth = 2;
      for (const dx of [-10, 0, 10]) {
        ctx.beginPath();
        ctx.ellipse(dx, -14, 4, 17, 0, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#4a7c2f';
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.quadraticCurveTo(4, -38, 10, -36);
      ctx.stroke();
    } else {
      // Winter kale: tall curly dark leaves.
      ctx.strokeStyle = crop.leaf;
      ctx.lineWidth = 3;
      for (let i = 0; i < 5; i += 1) {
        const a = -Math.PI / 2 + (i - 2) * 0.35;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(Math.cos(a) * 16, -26, Math.cos(a) * 26, -44 - (i % 2) * 6);
        ctx.stroke();
      }
      ctx.fillStyle = crop.fruit;
      for (const [dx, dy] of [[-14, -40], [12, -46], [0, -50]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  if (ready) {
    const pulse = 0.6 + 0.4 * Math.sin(t * 4);
    ctx.strokeStyle = `rgba(255, 207, 63, ${pulse})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -24, 34 + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(255, 207, 63, ${pulse})`;
    for (const [dx, dy] of [[-26, -46], [24, -52]]) {
      ctx.beginPath();
      ctx.moveTo(dx, dy - 5);
      ctx.lineTo(dx + 2, dy);
      ctx.lineTo(dx + 5, dy - 1);
      ctx.lineTo(dx + 1, dy + 2);
      ctx.lineTo(dx + 3, dy + 6);
      ctx.lineTo(dx - 1, dy + 3);
      ctx.lineTo(dx - 4, dy + 5);
      ctx.lineTo(dx - 3, dy + 1);
      ctx.lineTo(dx - 6, dy);
      ctx.lineTo(dx - 2, dy - 2);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawWeed(ctx, cx, baseY, t) {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.strokeStyle = '#6d7c5a';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 5; i += 1) {
    const a = -Math.PI / 2 + (i - 2) * 0.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 18, -26 - (i % 2) * 6);
    ctx.stroke();
  }
  ctx.fillStyle = '#e8e8e8';
  ctx.beginPath();
  ctx.arc(0, -30, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGardener(ctx, g, tool, t) {
  const bob = g.walking ? Math.sin(t * 12) * 2 : Math.sin(t * 2) * 0.8;
  ctx.save();
  ctx.translate(g.x, g.y + bob * 0.4);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const f = g.face;
  // Legs (overalls).
  ctx.fillStyle = '#3a6ea5';
  ctx.fillRect(-9, -26, 8, 26);
  ctx.fillRect(1, -26, 8, 26);
  // Body (shirt).
  ctx.fillStyle = '#5da83c';
  rr(ctx, -13, -48, 26, 24, 6);
  ctx.fill();
  // Overalls straps.
  ctx.fillStyle = '#3a6ea5';
  ctx.fillRect(-9, -48, 4, 14);
  ctx.fillRect(5, -48, 4, 14);
  // Head.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -58, 11, 0, Math.PI * 2);
  ctx.fill();
  // Straw hat.
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath();
  ctx.ellipse(0, -64, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -66, 10, Math.PI, 0);
  ctx.fill();
  // Arm + tool in hand.
  const armX = 12 * f;
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(6 * f, -42);
  ctx.lineTo(armX + 6 * f, -34);
  ctx.stroke();
  if (tool === 'can') {
    const tilt = g.watering > 0 ? -0.5 : -0.12;
    ctx.save();
    ctx.translate(armX + 10 * f, -32);
    ctx.rotate(tilt * f);
    // Can body.
    ctx.fillStyle = '#7d8a96';
    rr(ctx, -12, -10, 24, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#5d6b76';
    ctx.fillRect(-12, -10, 24, 4);
    // Spout.
    ctx.strokeStyle = '#7d8a96';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(10 * f, -4);
    ctx.lineTo(22 * f, -12);
    ctx.stroke();
    // Rose head.
    ctx.fillStyle = '#5d6b76';
    ctx.beginPath();
    ctx.arc(23 * f, -13, 4, 0, Math.PI * 2);
    ctx.fill();
    // Handle.
    ctx.strokeStyle = '#5d6b76';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-4, -12, 8, Math.PI * 0.9, Math.PI * 1.9);
    ctx.stroke();
    ctx.restore();
    // Droplets while watering.
    if (g.watering > 0) {
      ctx.fillStyle = '#7ec8f7';
      for (let i = 0; i < 6; i += 1) {
        const dy = ((t * 260 + i * 22) % 60);
        ctx.beginPath();
        ctx.arc(armX + 10 * f + 24 * f + (i % 3) * 5 * f, -44 + dy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (tool === 'trowel') {
    ctx.save();
    ctx.translate(armX + 8 * f, -30);
    ctx.rotate(0.5 * f);
    ctx.fillStyle = '#8d6e63';
    ctx.fillRect(-2, -8, 4, 12);
    ctx.fillStyle = '#b0bec5';
    ctx.beginPath();
    ctx.moveTo(-5, 4);
    ctx.lineTo(5, 4);
    ctx.lineTo(0, 16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    // Harvest hand carries a small basket.
    ctx.fillStyle = '#a4713b';
    ctx.beginPath();
    ctx.ellipse(armX + 12 * f, -24, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(armX + 12 * f, -26, 8, Math.PI, 0);
    ctx.stroke();
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function drawTopBar(state, best) {
    const season = seasonForDay(state.day);
    ctx.fillStyle = 'rgba(16, 24, 18, 0.88)';
    ctx.fillRect(0, 0, FIELD.width, LAYOUT.topH);
    text(ctx, 'Petal & Spade', 16, 26, 24, PALETTE.text, 'left', '700');
    text(ctx, 'Plant. Water. Harvest.', 16, 46, 12, PALETTE.muted);
    // Season calendar: four chips with day dots.
    let cx = 400;
    for (let s = 0; s < SEASONS.length; s += 1) {
      const se = SEASONS[s];
      const current = s === seasonForDay(state.day) && state.day <= YEAR_DAYS ? true : s === Math.min(SEASONS.length - 1, Math.floor((state.day - 1) / DAYS_PER_SEASON));
      const x0 = cx;
      if (current) {
        rr(ctx, x0 - 6, 6, 116, 44, 8);
        ctx.fillStyle = 'rgba(255, 207, 63, 0.22)';
        ctx.fill();
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      seasonIcon(ctx, se.id, x0 + 12, 28, 11);
      text(ctx, se.name, x0 + 26, 24, 13, current ? PALETTE.text : PALETTE.muted, 'left', current ? '700' : '');
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const dayNo = s * DAYS_PER_SEASON + d + 1;
        const done = dayNo < state.day;
        const today = dayNo === state.day;
        ctx.fillStyle = today ? PALETTE.gold : done ? se.accent : 'rgba(255,255,255,0.25)';
        ctx.beginPath();
        ctx.arc(x0 + 30 + d * 11, 40, today ? 4.5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      cx += 122;
    }
    // Coins and day.
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(912, 22, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6d00';
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('C', 912, 26);
    text(ctx, `${state.coins}`, 928, 27, 18, PALETTE.text, 'left', '700');
    text(ctx, `Day ${Math.min(state.day, YEAR_DAYS)}/${YEAR_DAYS} · ${season.name}`, 928, 46, 12, PALETTE.muted);
    // Mute / pause buttons.
    for (const [btn, label] of [[LAYOUT.pauseBtn, 'II'], [LAYOUT.muteBtn, 'M']]) {
      rr(ctx, btn.x, btn.y, btn.w, btn.h, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fill();
      text(ctx, label, btn.x + btn.w / 2, btn.y + 20, 13, PALETTE.text, 'center', '700');
    }
  }

  function drawLeftPanel(state) {
    panel(ctx, 0, 64, LAYOUT.leftW, 576);
    text(ctx, 'SEEDS', 16, 88, 13, PALETTE.gold, 'left', '700');
    text(ctx, 'click to select · B buys', 16, 104, 10, PALETTE.muted);
    CROPS.forEach((crop, i) => {
      const y = LAYOUT.seedRowsY + i * LAYOUT.seedRowH;
      const selected = state.selectedSeed === crop.id;
      rr(ctx, 12, y, 184, LAYOUT.seedRowH - 6, 8);
      ctx.fillStyle = selected ? 'rgba(255, 207, 63, 0.22)' : 'rgba(255,255,255,0.06)';
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.fillStyle = crop.leaf;
      ctx.beginPath();
      ctx.arc(30, y + 26, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(30, y + 26, 4.5, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, crop.name, 46, y + 22, 13, PALETTE.text, 'left', '700');
      text(ctx, `${i + 1} · ${crop.seedCost} coins`, 46, y + 40, 11, PALETTE.muted);
      text(ctx, `x${state.seeds[crop.id]}`, 188, y + 30, 15, state.seeds[crop.id] > 0 ? PALETTE.text : PALETTE.danger, 'right', '700');
    });
    text(ctx, 'HARVEST', 16, LAYOUT.harvestY + 16, 13, PALETTE.gold, 'left', '700');
    text(ctx, 'basket · sell with S', 16, LAYOUT.harvestY + 32, 10, PALETTE.muted);
    CROPS.forEach((crop, i) => {
      const y = LAYOUT.harvestY + 40 + i * LAYOUT.basketRowH;
      const n = state.basket[crop.id];
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(24, y + 4, 5, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, crop.name, 36, y + 8, 12, n > 0 ? PALETTE.text : PALETTE.muted);
      text(ctx, `x${n} · ${crop.sell}c each`, 188, y + 8, 12, n > 0 ? PALETTE.gold : PALETTE.muted, 'right');
    });
    rr(ctx, LAYOUT.sellBtn.x, LAYOUT.sellBtn.y, LAYOUT.sellBtn.w, LAYOUT.sellBtn.h, 8);
    ctx.fillStyle = '#2e7d32';
    ctx.fill();
    text(ctx, 'Sell all  (S)', LAYOUT.sellBtn.x + LAYOUT.sellBtn.w / 2, LAYOUT.sellBtn.y + 21, 13, '#ffffff', 'center', '700');
  }

  function drawRightPanel(state) {
    const x = LAYOUT.rightX;
    panel(ctx, x, 64, 208, 576);
    const season = seasonForDay(state.day);
    text(ctx, 'TODAY', x + 16, 88, 13, PALETTE.gold, 'left', '700');
    text(ctx, `Day ${Math.min(state.day, YEAR_DAYS)} of ${YEAR_DAYS}`, x + 16, 110, 14, PALETTE.text, 'left', '700');
    text(ctx, `${season.name} · ${state.weather === 'sunny' ? 'Sunny' : state.weather === 'rainy' ? 'Rainy' : 'Cloudy'}`, x + 16, 130, 12, PALETTE.muted);
    // Day progress.
    rr(ctx, x + 16, 140, 176, 8, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fill();
    rr(ctx, x + 16, 140, 176 * Math.min(1, state.dayT / 12), 8, 4);
    ctx.fillStyle = PALETTE.gold;
    ctx.fill();
    text(ctx, state.weather === 'rainy' ? 'Rain waters everything!' : 'Water crops before the day ends.', x + 16, 164, 11, PALETTE.muted);

    const sel = CROP_BY_ID[state.selectedSeed];
    text(ctx, 'SELECTED', x + 16, 196, 13, PALETTE.gold, 'left', '700');
    text(ctx, sel.name, x + 16, 218, 15, PALETTE.text, 'left', '700');
    wrapText(ctx, sel.blurb, x + 16, 236, 176, 11, PALETTE.muted, 14);
    text(ctx, `Grows in ${sel.days} watered days`, x + 16, 268, 11, PALETTE.muted);
    text(ctx, `${sel.seedCost}c seed · sells ${sel.sell}c`, x + 16, 284, 11, PALETTE.muted);
    text(ctx, `Loves: ${sel.seasons.map((s) => s[0].toUpperCase() + s.slice(1)).join(', ')}`, x + 16, 300, 11, PALETTE.muted);

    text(ctx, 'GOAL', x + 16, 318, 13, PALETTE.gold, 'left', '700');
    text(ctx, `Earn ${GOAL_EARNED} coins by Day ${YEAR_DAYS}`, x + 16, 338, 11, PALETTE.muted);
    rr(ctx, x + 16, 346, 176, 10, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fill();
    rr(ctx, x + 16, 346, 176 * Math.min(1, state.earned / GOAL_EARNED), 10, 5);
    ctx.fillStyle = state.earned >= GOAL_EARNED ? PALETTE.good : PALETTE.gold;
    ctx.fill();
    text(ctx, `${state.earned} / ${GOAL_EARNED} coins earned`, x + 16, 374, 12, PALETTE.text, 'left', '700');
    text(ctx, `Harvested: ${state.harvested} · Planted: ${state.plantedCount}`, x + 16, 392, 11, PALETTE.muted);

    text(ctx, 'HOW TO PLAY', x + 16, 424, 13, PALETTE.gold, 'left', '700');
    const lines = [
      '1-6 pick a seed, click a plot.',
      'C water can · H harvest · T trowel.',
      'Watered crops grow at day end.',
      'Off-season crops grow half speed;',
      'in winter only kale grows.',
      'N next day · P pause · M mute.',
    ];
    lines.forEach((line, i) => text(ctx, line, x + 16, 444 + i * 17, 11, PALETTE.muted));

    if (state.log.length > 0) {
      text(ctx, 'GARDEN LOG', x + 16, 566, 13, PALETTE.gold, 'left', '700');
      state.log.forEach((line, i) => {
        text(ctx, fitText(ctx, line, 176, 11), x + 16, 586 + i * 17, 11, i === 0 ? PALETTE.text : PALETTE.muted);
      });
    }
  }

  function drawBottomBar(state, hoverPlot) {
    // Dark HUD strip so the hint and buttons read over the pale sky.
    ctx.fillStyle = 'rgba(16, 24, 18, 0.88)';
    ctx.fillRect(0, LAYOUT.bottomY, FIELD.width, FIELD.height - LAYOUT.bottomY);
    // Toolbelt.
    TOOLS.forEach((tool, i) => {
      const b = LAYOUT.toolBtns[i];
      const selected = state.tool === tool.id;
      rr(ctx, b.x, b.y, b.w, b.h, 10);
      ctx.fillStyle = selected ? 'rgba(255, 207, 63, 0.25)' : 'rgba(20, 30, 22, 0.82)';
      ctx.fill();
      ctx.strokeStyle = selected ? PALETTE.gold : PALETTE.panelEdge;
      ctx.lineWidth = selected ? 2 : 1;
      ctx.stroke();
      text(ctx, tool.name, b.x + b.w / 2, b.y + 24, 13, PALETTE.text, 'center', '700');
      text(ctx, `key ${tool.key}`, b.x + b.w / 2, b.y + 42, 11, PALETTE.muted, 'center');
    });
    // Next day.
    const nb = LAYOUT.nextDayBtn;
    rr(ctx, nb.x, nb.y, nb.w, nb.h, 10);
    ctx.fillStyle = '#2e5d8a';
    ctx.fill();
    text(ctx, 'Next day  (N)', nb.x + nb.w / 2, nb.y + 24, 14, '#ffffff', 'center', '700');
    text(ctx, `Day ${Math.min(state.day, YEAR_DAYS)} of ${YEAR_DAYS}`, nb.x + nb.w / 2, nb.y + 42, 11, '#cfe3f5', 'center');
    // Hint / hovered plot, wrapped to the space left of the toolbelt.
    let hint = 'Click a seed, then a plot to plant. Water it, harvest it, sell it.';
    if (hoverPlot >= 0) {
      const plot = state.plots[hoverPlot];
      if (plot.weed) hint = 'A weed! Equip the trowel (T) and click it.';
      else if (plot.crop) {
        const crop = CROP_BY_ID[plot.crop];
        hint = isReady(plot, crop)
          ? `${crop.name} is ripe! Harvest it with the hand (H).`
          : `${crop.name} · stage ${stageOf(plot, crop) + 1}/5 · ${plot.watered ? 'watered' : 'thirsty, water it (C)'}`;
      } else hint = 'Empty plot. Plant a seed here.';
    }
    wrapText(ctx, hint, 224, 672, 320, 13, PALETTE.text, 18);
  }

  function drawGarden(state, hoverPlot, t) {
    const season = seasonForDay(state.day);
    // Grass.
    ctx.fillStyle = season.grass;
    ctx.fillRect(208, 56, 864, 588);
    ctx.fillStyle = season.grassDark;
    for (let i = 0; i < 40; i += 1) {
      const gx = 220 + ((i * 197) % 840);
      const gy = 70 + ((i * 131) % 560);
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + 4, gy - 7);
      ctx.lineTo(gx + 8, gy);
      ctx.closePath();
      ctx.fill();
    }
    // Winter snow dust.
    if (season.id === 'winter') {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 24; i += 1) {
        ctx.beginPath();
        ctx.arc(230 + ((i * 263) % 830), 80 + ((i * 173) % 540), 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Beds and plots.
    const g = LAYOUT.garden;
    for (let bed = 0; bed < g.beds; bed += 1) {
      const by = g.y + bed * (g.bedH + g.bedGap);
      rr(ctx, g.x, by, g.bedW, g.bedH, 12);
      ctx.fillStyle = PALETTE.bed;
      ctx.fill();
      ctx.strokeStyle = PALETTE.bedEdge;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    for (let i = 0; i < state.plots.length; i += 1) {
      const plot = state.plots[i];
      const r = plotRect(i);
      rr(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fillStyle = plot.watered ? PALETTE.plotWet : PALETTE.plotDry;
      ctx.fill();
      ctx.strokeStyle = PALETTE.plotEdge;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (!plot.watered && !plot.crop) {
        // Dry cracks.
        ctx.strokeStyle = 'rgba(0,0,0,0.18)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(r.x + 30, r.y + 40);
        ctx.lineTo(r.x + 55, r.y + 60);
        ctx.lineTo(r.x + 48, r.y + 88);
        ctx.moveTo(r.x + 100, r.y + 30);
        ctx.lineTo(r.x + 118, r.y + 55);
        ctx.stroke();
      }
      if (plot.weed) drawWeed(ctx, r.x + r.w / 2, r.y + r.h - 18, t);
      else if (plot.crop) {
        const crop = CROP_BY_ID[plot.crop];
        drawCrop(ctx, crop, stageOf(plot, crop), r.x + r.w / 2, r.y + r.h - 16, t, isReady(plot, crop));
        if (plot.watered) {
          ctx.fillStyle = 'rgba(126, 200, 247, 0.5)';
          for (const [dx, dy] of [[-30, -8], [24, -4], [0, -12]]) {
            ctx.beginPath();
            ctx.arc(r.x + r.w / 2 + dx, r.y + r.h - 8 + dy, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      if (hoverPlot === i) {
        rr(ctx, r.x, r.y, r.w, r.h, 8);
        ctx.strokeStyle = 'rgba(255, 207, 63, 0.9)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }
    // Butterflies in the warm seasons.
    if (season.id !== 'winter') {
      for (let b = 0; b < 2; b += 1) {
        const bx = 300 + ((t * (24 + b * 9) + b * 420) % 760);
        const by = 110 + 60 * Math.sin(t * 0.9 + b * 2.4) + b * 130;
        const flap = Math.sin(t * 14 + b) * 0.5;
        ctx.fillStyle = b === 0 ? '#ffb3d9' : '#b3d9ff';
        ctx.beginPath();
        ctx.ellipse(bx - 5, by + flap * 4, 6, 4, -0.5, 0, Math.PI * 2);
        ctx.ellipse(bx + 5, by - flap * 4, 6, 4, 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Rain.
    if (state.weather === 'rainy') {
      ctx.strokeStyle = 'rgba(174, 214, 241, 0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 60; i += 1) {
        const rx = 220 + ((i * 137 + t * 90) % 840);
        const ry = 60 + ((i * 211 + t * 420) % 580);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 6, ry + 16);
        ctx.stroke();
      }
    }
    // Particles.
    for (const p of state.particles) {
      const a = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.type === 'drop' ? `rgba(126, 200, 247, ${a})`
        : p.type === 'spark' ? `rgba(255, 207, 63, ${a})` : `rgba(139, 226, 139, ${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.type === 'spark' ? 3 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // The gardener.
    drawGardener(ctx, state.gardener, state.tool, t);
  }

  function overlay(title, lines, foot, accent) {
    ctx.fillStyle = 'rgba(10, 16, 12, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(ctx, 340, 150, 600, 420);
    text(ctx, title, 640, 220, 44, accent || PALETTE.text, 'center', '800');
    let y = 258;
    for (const line of lines) {
      text(ctx, line, 640, y, 16, PALETTE.text, 'center');
      y += 26;
    }
    text(ctx, foot, 640, 545, 15, PALETTE.gold, 'center', '700');
  }

  function draw(state, screen, best, hoverPlot) {
    const t = state.elapsed;
    const season = seasonForDay(state.day);
    // Sky.
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, season.skyTop);
    sky.addColorStop(1, season.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun.
    ctx.fillStyle = 'rgba(255, 236, 160, 0.9)';
    ctx.beginPath();
    ctx.arc(1120, 92, 26, 0, Math.PI * 2);
    ctx.fill();

    drawGarden(state, hoverPlot, t);
    drawTopBar(state, best);
    drawLeftPanel(state);
    drawRightPanel(state);
    drawBottomBar(state, hoverPlot);

    if (screen === SCREEN_TITLE) {
      overlay('Petal & Spade', [
        'Plant. Water. Harvest. Four seasons, one little plot.',
        '',
        'Pick a seed (1-6), click a plot to plant it, water it with',
        'your can (C) and harvest when it shines gold. Sell the crop',
        'to earn coins. Reach 600 before the year ends on Day 28.',
        '',
        'Rain waters for free. Weeds steal plots. In winter, only',
        'kale still grows. Every season paints the garden anew.',
        '',
        `Best earnings so far: ${best} coins`,
      ], 'Click or press Enter to play', PALETTE.gold);
    } else if (screen === SCREEN_PAUSED) {
      overlay('Paused', ['The garden waits. Your crops will not grow while paused.'], 'Press P or click to resume');
    } else if (screen === SCREEN_OVER) {
      const won = state.won;
      overlay(won ? 'A Bountiful Year!' : 'The Year Ends', [
        won
          ? `You earned ${state.earned} coins, past the ${GOAL_EARNED}-coin goal!`
          : `You earned ${state.earned} of ${GOAL_EARNED} coins. The soil remembers; try again.`,
        '',
        `Harvested: ${state.harvested} crops · Planted: ${state.plantedCount} seeds · Sold: ${state.soldCount}`,
        `Coins in hand: ${state.coins}`,
        '',
        `Best earnings so far: ${best} coins`,
      ], 'Click or press Enter to play again', won ? PALETTE.good : PALETTE.text);
    }
  }

  return { draw };
}
