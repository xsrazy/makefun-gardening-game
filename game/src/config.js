// Petal & Spade — every tuning number, colour and layout rect in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
//
// Naming face-off (8 candidates, judged head to head; only the winner ships):
//   1. Petal & Spade ........ flower + tool, short, says what the game is -> WINNER
//   2. Sprout Hollow ......... cosy, but "Hollow" already in a rival entry's title
//   3. Dewdrop Acres ......... pretty, but "Acres" collides with a rival "Sunny Acres"
//   4. The Four-Season Plot . descriptive, flat, forgettable
//   5. Sunpatch Garden ....... collides with a rival "Sunpatch Farm"
//   6. Rootbound ............. moody, sounds like a puzzle game, not a garden
//   7. Trowel & Thyme ........ cute pun, but the herb joke confuses the tool list
//   8. The Wandering Watering Can ... charming, far too long for a title bar
// Tagline face-off (5 candidates): "Plant. Water. Harvest. Four seasons, one
// little plot." wins over "A tiny garden, a patient gardener, and a year of
// weather." / "Grow something beautiful before winter comes." / "Every seed is
// a promise." / "Your hands, the soil, and the turning year." — it is the only
// one that teaches the loop and the seasons in one breath.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Real seconds in one in-game day. */
export const DAY_SECONDS = 12;

/** Days in a season; a year is four seasons, 28 days. */
export const DAYS_PER_SEASON = 7;
export const YEAR_DAYS = 28;

/** Coins the player starts with, and coins of harvest sales needed to win the year. */
export const START_COINS = 50;
export const GOAL_EARNED = 600;

export const SEASONS = [
  { id: 'spring', name: 'Spring', skyTop: '#aee3f5', skyBot: '#e8f7d9', grass: '#7ec850', grassDark: '#5da83c', soil: '#7a5230', accent: '#f48fb1' },
  { id: 'summer', name: 'Summer', skyTop: '#7ec8f7', skyBot: '#dff3c0', grass: '#62b844', grassDark: '#489636', soil: '#8a5a33', accent: '#ffb300' },
  { id: 'autumn', name: 'Autumn', skyTop: '#f7c98a', skyBot: '#f2e3c0', grass: '#c98f3d', grassDark: '#a5712c', soil: '#6e4a2c', accent: '#e65100' },
  { id: 'winter', name: 'Winter', skyTop: '#b9cfe0', skyBot: '#eef3f6', grass: '#cfe0d8', grassDark: '#a9c4b4', soil: '#5d4a38', accent: '#4fc3f7' },
];

export const WEATHERS = {
  sunny: { name: 'Sunny', rain: false },
  cloudy: { name: 'Cloudy', rain: false },
  rainy: { name: 'Rainy', rain: true },
};

/** Crops: days to mature, seed price, sale price, and the seasons they love. */
export const CROPS = [
  { id: 'lettuce', name: 'Lettuce', days: 2, seedCost: 4, sell: 6, seasons: ['spring', 'summer'], leaf: '#7bc043', fruit: '#a5d66d', blurb: 'Fast and forgiving. Loves spring.' },
  { id: 'carrot', name: 'Carrot', days: 3, seedCost: 5, sell: 9, seasons: ['spring', 'autumn'], leaf: '#4e9a3d', fruit: '#f58220', blurb: 'Sweet roots. Best in spring and autumn.' },
  { id: 'strawberry', name: 'Strawberry', days: 4, seedCost: 10, sell: 16, seasons: ['summer'], leaf: '#3d8b37', fruit: '#e63946', blurb: 'Summer berries, worth the wait.' },
  { id: 'tomato', name: 'Tomato', days: 4, seedCost: 10, sell: 18, seasons: ['summer'], leaf: '#2f7d32', fruit: '#d62828', blurb: 'Sun-hungry vines, heavy with fruit.' },
  { id: 'pumpkin', name: 'Pumpkin', days: 5, seedCost: 12, sell: 26, seasons: ['autumn'], leaf: '#3e7d32', fruit: '#ef7d00', blurb: 'The autumn prize. Slow, but grand.' },
  { id: 'kale', name: 'Winter Kale', days: 3, seedCost: 6, sell: 11, seasons: ['winter'], leaf: '#2e6b34', fruit: '#7fb069', blurb: 'The only crop that laughs at frost.' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const TOOLS = [
  { id: 'can', name: 'Watering Can', key: 'C', blurb: 'Click a planted plot to water it. Crops only grow on watered days.' },
  { id: 'hand', name: 'Harvest Hand', key: 'H', blurb: 'Click a ripe crop to pick it into your basket.' },
  { id: 'trowel', name: 'Trowel', key: 'T', blurb: 'Click a weed to pull it out and free the plot.' },
];

export const GARDENER = { speed: 540, radius: 26 };

/** Shared layout: the renderer draws these rects, input.js hit-tests them. */
export const LAYOUT = {
  topH: 56,
  leftW: 208,
  rightX: 1072,
  garden: { x: 232, y: 76, bedW: 816, bedH: 128, bedGap: 14, plotW: 152, plotGap: 12, plotsPerBed: 5, beds: 4 },
  bottomY: 644,
  seedRowsY: 96,
  seedRowH: 58,
  harvestY: 456,
  basketRowH: 20,
  sellBtn: { x: 16, y: 604, w: 176, h: 32 },
  toolBtns: [
    { x: 560, y: 652, w: 100, h: 56 },
    { x: 668, y: 652, w: 100, h: 56 },
    { x: 776, y: 652, w: 100, h: 56 },
  ],
  nextDayBtn: { x: 1096, y: 652, w: 168, h: 56 },
  muteBtn: { x: 1232, y: 10, w: 30, h: 30 },
  pauseBtn: { x: 1196, y: 10, w: 30, h: 30 },
};

export const PALETTE = {
  panel: 'rgba(20, 30, 22, 0.82)',
  panelEdge: 'rgba(255, 255, 255, 0.16)',
  text: '#f4f1e6',
  muted: '#c9c4ae',
  gold: '#ffcf3f',
  danger: '#ff6b5e',
  good: '#8be28b',
  bed: '#5d4128',
  bedEdge: '#4a331e',
  plotDry: '#9c6b43',
  plotWet: '#6b4426',
  plotEdge: '#54341c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best earnings are kept between visits (this browser only). */
export const BEST_KEY = 'petal-and-spade.best';
