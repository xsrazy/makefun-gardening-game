// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what
// is there. The game moves between four screens: title, play, paused and year-end.
//
// ?seed=N fixes the weather and weeds. ?shot=start|play|water|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createSound } from './sound.js';
import { EVENT_ERROR, EVENT_HARVEST, EVENT_PLANT, EVENT_SEASON, EVENT_SELL, EVENT_WATER, EVENT_WEED, createWorld } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

// Debug handle for play-testing: the harness and the screenshots read the live state.
window.__petal = { world, seed };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, -1);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each event.
  function announce(message) {
    status.textContent = message;
  }

  function playEvent(type) {
    if (type === EVENT_PLANT) sound.plant();
    else if (type === EVENT_WATER) sound.water();
    else if (type === EVENT_HARVEST) sound.harvest();
    else if (type === EVENT_SELL) sound.coin();
    else if (type === EVENT_SEASON) sound.season();
    else if (type === EVENT_ERROR) sound.error();
    else if (type === EVENT_WEED) sound.weed();
  }

  function drainEvents() {
    for (const type of world.drainEvents()) playEvent(type);
    if (world.state.log.length > 0) announce(world.state.log[0]);
  }

  function startGame() {
    sound.unlock();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant a seed, water it, and harvest when it shines gold.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.earned > best) {
      best = world.state.earned;
      saveBest(best);
    }
    if (world.state.won) sound.win();
    announce(world.state.won
      ? `A bountiful year! You earned ${world.state.earned} coins. Best ${best}.`
      : `The year ends. You earned ${world.state.earned} coins. Best ${best}.`);
  }

  const input = createInput(canvas, world, {
    screen: () => screen,
    onStart: () => {
      sound.unlock();
      startGame();
    },
    onRestart: () => {
      sound.unlock();
      startGame();
    },
    onTogglePause: () => {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    },
    onToggleMute: () => {
      const muted = sound.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    },
    onSound: (name) => {
      if (name === 'click') sound.click();
    },
  });

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    if (screen === SCREEN_PLAY) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        world.update(STEP);
        accumulator -= STEP;
      }
      drainEvents();
      if (world.state.over) endGame();
    }
    renderer.draw(world.state, screen, best, input.hoverPlot);
  }

  announce('Petal and Spade. Plant, water, harvest through four seasons. Press Enter to play.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
