// The screenshot scenes behind ?shot=start|play|water|end. Each one plays the real
// rules forward from a fresh world for a fixed script of moves, so the frame is
// what a real game looks like and the same seed always gives the same frame:
// beds with crops at several stages of growth, the watering can in the
// gardener's hand, the seed and harvest inventories, and the season calendar.

import { CROP_BY_ID } from './config.js';
import { plotRect } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Plant a crop and fast-forward it to `days` of growth, as if it had been tended. */
function plantGrown(world, index, cropId, days) {
  const state = world.state;
  state.selectedSeed = cropId;
  if (state.seeds[cropId] <= 0) state.seeds[cropId] = 3;
  if (!world.doPlant(index)) return;
  state.plots[index].days = days;
  state.plots[index].watered = true;
}

function waterAll(world) {
  for (let i = 0; i < world.state.plots.length; i += 1) {
    const plot = world.state.plots[i];
    if (plot.crop && !plot.watered) world.doWater(i);
  }
}

function harvestReady(world) {
  for (let i = 0; i < world.state.plots.length; i += 1) {
    const plot = world.state.plots[i];
    if (!plot.crop) continue;
    const crop = CROP_BY_ID[plot.crop];
    if (plot.days >= crop.days) world.doHarvest(i);
  }
}

function clearWeeds(world) {
  for (let i = 0; i < world.state.plots.length; i += 1) {
    if (world.state.plots[i].weed) world.doClearWeed(i);
  }
}

/** Play one full day the way a careful gardener would: weed, plant, water, harvest, sell. */
function tendDay(world, cropIds) {
  const state = world.state;
  clearWeeds(world);
  harvestReady(world);
  let ci = 0;
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (plot.crop || plot.weed) continue;
    const cropId = cropIds[ci % cropIds.length];
    ci += 1;
    const crop = CROP_BY_ID[cropId];
    if (state.seeds[cropId] <= 0) {
      if (state.coins < crop.seedCost) continue;
      world.buySeed(cropId);
    }
    state.selectedSeed = cropId;
    world.doPlant(i);
  }
  waterAll(world);
  world.sellAll();
  world.advanceDay();
}

function freePlot(world, index) {
  const plot = world.state.plots[index];
  if (plot.crop) {
    plot.days = 99;
    world.doHarvest(index);
  }
  if (plot.weed) world.doClearWeed(index);
}

function clearParticles(world) {
  // Staged scenes never run update(), so bursts from the scripted play would
  // hang frozen in the air. Only the burst a scene adds last stays visible.
  world.state.particles.length = 0;
}

/** Push a planted plot toward maturity so the frame shows every growth stage. */
function growPlot(world, index, fraction) {
  const plot = world.state.plots[index];
  if (!plot.crop) return;
  plot.days = CROP_BY_ID[plot.crop].days * fraction;
  plot.watered = true;
}

function placeGardener(world, plotIndex, tool) {
  const r = plotRect(plotIndex);
  const g = world.state.gardener;
  g.x = r.x + r.w / 2 + 60;
  g.y = r.y + r.h + 14;
  g.tx = g.x;
  g.ty = g.y;
  g.face = -1;
  world.state.tool = tool;
}

function seasonCrops(day) {
  if (day <= 7) return ['lettuce', 'carrot', 'lettuce', 'carrot'];
  if (day <= 14) return ['strawberry', 'tomato', 'strawberry', 'lettuce'];
  if (day <= 21) return ['pumpkin', 'carrot', 'pumpkin', 'lettuce'];
  return ['kale', 'kale', 'carrot', 'lettuce'];
}

export function stageShot(name, world) {
  const state = world.state;
  if (name === 'start') {
    // A young spring garden behind the title card.
    state.day = 3;
    plantGrown(world, 0, 'lettuce', 1.6);
    plantGrown(world, 1, 'carrot', 1.2);
    plantGrown(world, 2, 'lettuce', 0.4);
    plantGrown(world, 5, 'carrot', 2.4);
    plantGrown(world, 6, 'lettuce', 2.0);
    plantGrown(world, 11, 'carrot', 0.8);
    placeGardener(world, 1, 'can');
    clearParticles(world);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'water') {
    // Mid-summer, mid-watering: the can is tilted, droplets in the air.
    while (state.day < 10) tendDay(world, seasonCrops(state.day));
    harvestReady(world);
    growPlot(world, 0, 1.0);
    growPlot(world, 5, 0.85);
    growPlot(world, 12, 0.85);
    growPlot(world, 17, 0.6);
    freePlot(world, 7);
    plantGrown(world, 7, 'tomato', 2.5);
    placeGardener(world, 7, 'can');
    state.gardener.watering = 0.6;
    clearParticles(world);
    const r = plotRect(7);
    world.burst(r.x + r.w / 2, r.y + r.h / 2 - 10, 'drop', 14);
    state.plots[7].watered = true;
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    // A whole year, tended day by day, to the year-end summary.
    while (!state.over) tendDay(world, seasonCrops(state.day));
    clearParticles(world);
    return { screen: SCREEN_OVER, best: Math.max(0, state.earned) };
  }
  // play: a busy summer garden, crops at every stage, basket filling up.
  while (state.day < 10) tendDay(world, seasonCrops(state.day));
  harvestReady(world);
  world.sellAll();
  growPlot(world, 0, 1.0);
  growPlot(world, 5, 0.85);
  growPlot(world, 12, 0.85);
  growPlot(world, 17, 0.6);
  growPlot(world, 19, 0.85);
  freePlot(world, 3);
  freePlot(world, 8);
  plantGrown(world, 3, 'tomato', 1.0);
  plantGrown(world, 8, 'strawberry', 2.6);
  placeGardener(world, 8, 'can');
  state.gardener.watering = 0.45;
  clearParticles(world);
  const r = plotRect(8);
  world.burst(r.x + r.w / 2, r.y + r.h / 2 - 10, 'drop', 10);
  return { screen: SCREEN_PLAY, best: 0 };
}
