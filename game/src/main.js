// Boot and the one loop for EMBERFALL VALE: input is read every frame, the
// world advances in fixed 1/60 s steps, and the renderer paints what is there.
// The game moves between title, play, paused, win and lose screens.
//
// ?seed=N fixes the world. ?shot=day|night|craft|win (with &seed=N) stages that
// scene instead of running the loop, paints it and sets window.__shotReady.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_PICKUP, EVENT_CHOP, EVENT_CRAFT, EVENT_PLACE, EVENT_HIT, EVENT_HURT, EVENT_EAT, EVENT_HOWL, EVENT_SLEEP, EVENT_WIN, EVENT_LOSE, EVENT_DENIED } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const input = createInput();
const renderer = createRenderer(canvas);

let world = shot ? stageShot(shot, seed) : createWorld(seed);
let time = 0;
let last = performance.now();
// Debug/testing handle: lets a play-test read the live world without touching the game.
window.__emberfall = { get world() { return world; } };

function announce(text) { status.textContent = text; }

function playEvents(events) {
  if (events & EVENT_PICKUP) audio.pickup();
  if (events & EVENT_CHOP) audio.chop();
  if (events & EVENT_CRAFT) audio.craft();
  if (events & EVENT_PLACE) audio.place();
  if (events & EVENT_HIT) audio.hit();
  if (events & EVENT_HURT) audio.hurt();
  if (events & EVENT_EAT) audio.eat();
  if (events & EVENT_HOWL) audio.howl();
  if (events & EVENT_SLEEP) audio.sleep();
  if (events & EVENT_WIN) audio.win();
  if (events & EVENT_LOSE) audio.lose();
  if (events & EVENT_DENIED) audio.denied();
}

function frame(now) {
  const dt = Math.min(MAX_FRAME, (now - last) / 1000);
  last = now;
  time += dt;
  const s = world.state;

  if (shot) {
    renderer.draw(world, time);
    window.__shotReady = true;
    return;
  }

  audio.unlock();
  if (s.screen === 'title') {
    if (input.wasPressed('confirm')) {
      s.screen = 'play';
      announce('Emberfall Vale: survive 5 days.');
    }
  } else if (s.screen === 'play') {
    if (input.wasPressed('pause')) {
      s.screen = 'paused';
    } else {
      let acc = dt;
      while (acc > 0) {
        const stepDt = Math.min(STEP, acc);
        const events = world.step(stepDt, input);
        playEvents(events);
        acc -= stepDt;
      }
      const nearFire = world.nearestBuilding('campfire', s.player.x, s.player.y, 280);
      audio.setFireNear(!!nearFire);
    }
  } else if (s.screen === 'paused') {
    if (input.wasPressed('pause') || input.wasPressed('confirm')) s.screen = 'play';
  } else if (s.screen === 'win' || s.screen === 'lose') {
    if (input.wasPressed('confirm')) {
      world = createWorld(Math.floor(Math.random() * 4294967296));
      world.state.screen = 'play';
      announce('Emberfall Vale: survive 5 days.');
    }
  }

  renderer.draw(world, time);
  input.endFrame();
  requestAnimationFrame(frame);
}

if (shot) {
  // Paint the staged scene twice so the canvas is settled, then signal readiness.
  renderer.draw(world, 0.5);
  renderer.draw(world, 0.6);
  window.__shotReady = true;
} else {
  announce('Emberfall Vale: press Enter to start.');
  requestAnimationFrame(frame);
}
