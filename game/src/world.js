// The garden itself: plots, crops, water, weeds, weather, seasons, coins and the
// gardener who walks to do the work. Pure rules, no drawing: render.js paints
// whatever this state holds, so the screenshot scenes can drive it directly.

import { CROPS, CROP_BY_ID, DAY_SECONDS, DAYS_PER_SEASON, GOAL_EARNED, LAYOUT, SEASONS, START_COINS, WEATHERS, YEAR_DAYS } from './config.js';

export const EVENT_PLANT = 'plant';
export const EVENT_WATER = 'water';
export const EVENT_HARVEST = 'harvest';
export const EVENT_SELL = 'sell';
export const EVENT_ERROR = 'error';
export const EVENT_SEASON = 'season';
export const EVENT_WEED = 'weed';
export const EVENT_DAY = 'day';

export const PLOT_COUNT = LAYOUT.garden.beds * LAYOUT.garden.plotsPerBed;

export function seasonIndexForDay(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function seasonForDay(day) {
  return SEASONS[seasonIndexForDay(day)];
}

export function plotRect(index) {
  const g = LAYOUT.garden;
  const bed = Math.floor(index / g.plotsPerBed);
  const col = index % g.plotsPerBed;
  return {
    x: g.x + 8 + col * (g.plotW + g.plotGap),
    y: g.y + bed * (g.bedH + g.bedGap),
    w: g.plotW,
    h: g.bedH,
  };
}

export function plotAt(x, y) {
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    const r = plotRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

export function growthRate(crop, seasonId) {
  if (crop.seasons.includes(seasonId)) return 1;
  if (seasonId === 'winter') return 0;
  return 0.5;
}

export function stageOf(plot, crop) {
  if (!crop) return -1;
  return Math.min(4, Math.floor((plot.days / crop.days) * 5));
}

export function isReady(plot, crop) {
  return !!crop && plot.days >= crop.days;
}

export function createWorld(rng) {
  const state = {
    day: 1,
    dayT: 0,
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    plantedCount: 0,
    soldCount: 0,
    weather: 'sunny',
    plots: [],
    seeds: { lettuce: 4, carrot: 3, strawberry: 2, tomato: 2, pumpkin: 1, kale: 2 },
    basket: { lettuce: 0, carrot: 0, strawberry: 0, tomato: 0, pumpkin: 0, kale: 0 },
    gardener: { x: 640, y: 700, tx: 640, ty: 700, face: 1, walking: false, watering: 0, action: null },
    tool: 'hand',
    selectedSeed: 'lettuce',
    particles: [],
    log: [],
    over: false,
    won: false,
    elapsed: 0,
  };
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    state.plots.push({ crop: null, days: 0, watered: false, weed: false });
  }

  const events = [];
  function emit(type, message) {
    events.push(type);
    if (message) {
      state.log.unshift(message);
      if (state.log.length > 3) state.log.length = 3;
    }
  }
  function drainEvents() {
    return events.splice(0, events.length);
  }

  function season() {
    return seasonForDay(state.day);
  }

  function rollWeather() {
    const r = rng.next();
    state.weather = r < 0.6 ? 'sunny' : r < 0.85 ? 'rainy' : 'cloudy';
    if (WEATHERS[state.weather].rain) {
      for (const plot of state.plots) plot.watered = true;
    }
  }

  function spawnWeeds() {
    let spawned = 0;
    for (const plot of state.plots) {
      if (spawned >= 3) break;
      if (!plot.crop && !plot.weed && rng.chance(0.12)) {
        plot.weed = true;
        spawned += 1;
      }
    }
    if (spawned > 0) emit(EVENT_DAY, `Weeds sprouted on ${spawned} empty plot${spawned > 1 ? 's' : ''}. Grab the trowel!`);
  }

  function advanceDay() {
    if (state.over) return;
    const seasonId = season().id;
    const rainy = WEATHERS[state.weather].rain;
    for (const plot of state.plots) {
      if (!plot.crop) continue;
      const crop = CROP_BY_ID[plot.crop];
      if (plot.watered || rainy) {
        plot.days += growthRate(crop, seasonId);
      }
      plot.watered = false;
    }
    state.day += 1;
    state.dayT = 0;
    if (state.day > YEAR_DAYS) {
      state.over = true;
      state.won = state.earned >= GOAL_EARNED;
      emit(state.won ? EVENT_SELL : EVENT_DAY, state.won
        ? `Year complete! You earned ${state.earned} coins. The garden thrives!`
        : `Year complete. You earned ${state.earned} of ${GOAL_EARNED} coins. Try again!`);
      return;
    }
    const next = season();
    if (next.id !== seasonId) {
      emit(EVENT_SEASON, `${next.name} arrives. The garden changes colour.`);
    }
    rollWeather();
    if (state.weather === 'rainy') emit(EVENT_DAY, 'Rain today! Every plot is watered for free.');
    spawnWeeds();
  }

  function burst(x, y, type, n) {
    for (let i = 0; i < n; i += 1) {
      state.particles.push({
        type,
        x: x + (rng.next() - 0.5) * 40,
        y: y + (rng.next() - 0.5) * 16,
        vx: (rng.next() - 0.5) * 40,
        vy: type === 'drop' ? 160 + rng.next() * 120 : -30 - rng.next() * 60,
        life: 0.7 + rng.next() * 0.4,
        max: 1.1,
      });
    }
  }

  function doPlant(index) {
    const plot = state.plots[index];
    const crop = CROP_BY_ID[state.selectedSeed];
    if (plot.crop || plot.weed) {
      emit(EVENT_ERROR, 'That plot is taken. Clear it first.');
      return false;
    }
    if (state.seeds[crop.id] <= 0) {
      emit(EVENT_ERROR, `No ${crop.name} seeds left. Buy more with B.`);
      return false;
    }
    state.seeds[crop.id] -= 1;
    plot.crop = crop.id;
    plot.days = 0;
    plot.watered = false;
    state.plantedCount += 1;
    const r = plotRect(index);
    burst(r.x + r.w / 2, r.y + r.h / 2, 'leaf', 8);
    emit(EVENT_PLANT, `Planted ${crop.name}. Water it today so it grows.`);
    return true;
  }

  function doWater(index) {
    const plot = state.plots[index];
    if (!plot.crop) {
      emit(EVENT_ERROR, 'Nothing planted here to water.');
      return false;
    }
    if (plot.watered) {
      emit(EVENT_ERROR, 'Already watered today.');
      return false;
    }
    plot.watered = true;
    const r = plotRect(index);
    burst(r.x + r.w / 2, r.y + r.h / 2 - 10, 'drop', 14);
    emit(EVENT_WATER, 'Watered! It will grow when the day ends.');
    return true;
  }

  function doHarvest(index) {
    const plot = state.plots[index];
    const crop = plot.crop ? CROP_BY_ID[plot.crop] : null;
    if (!crop) {
      emit(EVENT_ERROR, 'Nothing to harvest here.');
      return false;
    }
    if (!isReady(plot, crop)) {
      emit(EVENT_ERROR, `${crop.name} is not ripe yet. Keep watering it.`);
      return false;
    }
    state.basket[crop.id] += 1;
    state.harvested += 1;
    plot.crop = null;
    plot.days = 0;
    plot.watered = false;
    const r = plotRect(index);
    burst(r.x + r.w / 2, r.y + r.h / 2, 'spark', 10);
    emit(EVENT_HARVEST, `Harvested a ${crop.name}! Sell it from your basket.`);
    return true;
  }

  function doClearWeed(index) {
    const plot = state.plots[index];
    if (!plot.weed) {
      emit(EVENT_ERROR, 'No weed here.');
      return false;
    }
    plot.weed = false;
    const r = plotRect(index);
    burst(r.x + r.w / 2, r.y + r.h / 2, 'leaf', 6);
    emit(EVENT_WEED, 'Weed pulled. The plot is free again.');
    return true;
  }

  /** The gardener walks to a plot, then the queued action runs on arrival. */
  function actOn(index) {
    const r = plotRect(index);
    const g = state.gardener;
    g.tx = r.x + r.w / 2;
    g.ty = r.y + r.h + 14;
    g.action = { index, tool: state.tool };
  }

  function perform(action) {
    if (action.tool === 'can') {
      const ok = doWater(action.index);
      if (ok) state.gardener.watering = 0.6;
    } else if (action.tool === 'hand') {
      const plot = state.plots[action.index];
      if (plot.crop) doHarvest(action.index);
      else if (plot.weed) emit(EVENT_ERROR, 'A weed blocks this plot. Use the trowel.');
      else doPlant(action.index);
    } else if (action.tool === 'trowel') {
      doClearWeed(action.index);
    }
  }

  function buySeed(id) {
    const crop = CROP_BY_ID[id];
    if (state.coins < crop.seedCost) {
      emit(EVENT_ERROR, `Not enough coins for ${crop.name} seeds (${crop.seedCost}).`);
      return false;
    }
    state.coins -= crop.seedCost;
    state.seeds[id] += 1;
    emit(EVENT_PLANT, `Bought a ${crop.name} seed for ${crop.seedCost} coins.`);
    return true;
  }

  function sellAll() {
    let total = 0;
    let count = 0;
    for (const crop of CROPS) {
      const n = state.basket[crop.id];
      if (n > 0) {
        total += n * crop.sell;
        count += n;
        state.basket[crop.id] = 0;
      }
    }
    if (count === 0) {
      emit(EVENT_ERROR, 'Your basket is empty. Harvest something first.');
      return false;
    }
    state.coins += total;
    state.earned += total;
    state.soldCount += count;
    emit(EVENT_SELL, `Sold ${count} harvest${count > 1 ? 's' : ''} for ${total} coins! (${state.earned}/${GOAL_EARNED} to the goal)`);
    return true;
  }

  function update(dt) {
    state.elapsed += dt;
    const g = state.gardener;
    if (g.watering > 0) g.watering -= dt;
    // Walk toward the target; run the queued action on arrival.
    const dx = g.tx - g.x;
    const dy = g.ty - g.y;
    const dist = Math.hypot(dx, dy);
    const speed = 540;
    if (dist > 4) {
      const step = Math.min(dist, speed * dt);
      g.x += (dx / dist) * step;
      g.y += (dy / dist) * step;
      g.face = dx >= 0 ? 1 : -1;
      g.walking = true;
    } else {
      g.walking = false;
      if (g.action) {
        const action = g.action;
        g.action = null;
        perform(action);
      }
    }
    // Day clock.
    if (!state.over) {
      state.dayT += dt;
      if (state.dayT >= DAY_SECONDS) advanceDay();
    }
    // Particles.
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.type === 'drop') p.vy += 300 * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
  }

  function reset() {
    const fresh = createWorld(rng);
    Object.assign(state, fresh.state);
    events.length = 0;
  }

  return {
    state,
    season,
    advanceDay,
    actOn,
    doPlant,
    doWater,
    doHarvest,
    doClearWeed,
    buySeed,
    sellAll,
    update,
    reset,
    drainEvents,
    burst,
  };
}
