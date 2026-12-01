// Screenshot scenes for EMBERFALL VALE (?shot=day|night|craft|win). Each scene
// plays the real rules forward from a fresh world with a small autopilot — walk
// to the nearest resource, gather it, craft and place buildings — so every
// frame is what a short real game looks like, and the same seed gives the
// same frame.
import { STEP, DAY_SECONDS, GATHER_RANGE, WIN_DAY } from './config.js';
import { createWorld, EVENT_HOWL } from './world.js';

/** A minimal input object the autopilot drives one fixed step at a time. */
function stubInput() {
  const held = new Set();
  const pressed = new Set();
  return {
    held, pressed,
    isHeld(a) { return held.has(a); },
    wasPressed(a) { return pressed.has(a); },
    moveVector() {
      let x = 0; let y = 0;
      if (held.has('left')) x -= 1;
      if (held.has('right')) x += 1;
      if (held.has('up')) y -= 1;
      if (held.has('down')) y += 1;
      if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
      return { x, y };
    },
    clear() { held.clear(); pressed.clear(); },
  };
}

/** Steer toward the nearest gatherable node; hold E when close enough to gather. */
function autopilotGather(world, input) {
  const p = world.state.player;
  const node = world.nearestNode(p.x, p.y, 900);
  input.clear();
  if (!node) return;
  const dx = node.x - p.x; const dy = node.y - p.y;
  const d = Math.hypot(dx, dy);
  if (d < GATHER_RANGE - 6) {
    input.held.add('interact');
    return;
  }
  if (Math.abs(dx) > Math.abs(dy)) input.held.add(dx > 0 ? 'right' : 'left');
  else input.held.add(dy > 0 ? 'down' : 'up');
}

/** Press Q, then a recipe key, then E to place a carried building. */
function craftAndPlace(world, input, recipeKey) {
  input.clear();
  input.pressed.add('build');
  world.step(STEP, input);
  input.clear();
  input.pressed.add(`slot${recipeKey}`);
  world.step(STEP, input);
  input.clear();
  input.pressed.add('interact');
  world.step(STEP, input);
  input.clear();
}

function runSteps(world, input, seconds, drive) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.state.screen !== 'play') break;
    if (drive) drive(world, input);
    world.step(STEP, input);
  }
}

function gatherFor(world, seconds) {
  const input = stubInput();
  runSteps(world, input, seconds, autopilotGather);
}

/**
 * Stage the named scene on a fresh world and return the world ready to draw.
 * The caller sets the screen to play; win stages the real win screen.
 */
export function stageShot(name, seed) {
  const world = createWorld(seed);
  const s = world.state;
  s.screen = 'play';
  // Pin the weather per shot: the day shot stays sunny, the craft shot
  // shows a rain squall. (Scheduled rain is disabled while staging so no
  // squall can start mid-autopilot and change the frame.)
  s.rain.nextIn = 1e9;
  s.rain.active = false;

  if (name === 'night') {
    gatherFor(world, 45);
    // Build and light a campfire before dark.
    craftAndPlace(world, stubInput(), 1);
    s.hour = 22.2;
    // Two wolves close in on the firelight.
    s.wolves.push(
      { x: s.player.x + 150, y: s.player.y - 90, hp: 30, attackCooldown: 0, phase: 1, flash: 0 },
      { x: s.player.x - 170, y: s.player.y + 70, hp: 30, attackCooldown: 0, phase: 3, flash: 0 },
    );
    const input = stubInput();
    runSteps(world, input, 8, (w, inp) => {
      inp.clear();
      const wolf = w.state.wolves[0];
      if (wolf) {
        const dx = wolf.x - w.state.player.x; const dy = wolf.y - w.state.player.y;
        if (Math.hypot(dx, dy) < 70) inp.pressed.add('attack');
      }
    });
    return world;
  }

  if (name === 'craft') {
    gatherFor(world, 90);
    const input = stubInput();
    // Frame the shot in open ground at the map centre, so the camera is free
    // to sit the buildings beside the build menu instead of under it.
    s.player.x = 1024; s.player.y = 1024;
    // Each building lands in a different direction from the player, so the
    // campfire, tent and fence do not stack on one tile.
    s.player.facing = 0;
    craftAndPlace(world, input, 1); // campfire, east
    s.player.facing = -Math.PI / 2;
    craftAndPlace(world, input, 2); // tent, north
    s.player.facing = Math.PI;
    craftAndPlace(world, input, 3); // fence, west
    craftAndPlace(world, input, 4); // spear (goes to inventory, no placement)
    s.hour = 15.5;
    s.buildOpen = true;
    // A rain squall rolls over the crafting scene: streaks, a dimmed sky
    // and the rain pill in the HUD, with the build menu still open.
    s.rain.active = true;
    s.rain.dur = 999;
    // Step back so the campfire, tent and fence sit beside the build menu, not under it.
    s.player.x -= 330;
    s.player.facing = 0;
    return world;
  }

  if (name === 'win') {
    gatherFor(world, 30);
    const input = stubInput();
    craftAndPlace(world, input, 1);
    craftAndPlace(world, input, 2);
    s.day = WIN_DAY;
    s.hour = 23.4;
    s.player.health = 92; s.player.hunger = 78; s.player.warmth = 100;
    // Step past midnight: the real win rule fires at dawn of day 6.
    runSteps(world, stubInput(), 40, null);
    return world;
  }

  // day (default): a bright morning of gathering.
  s.hour = 9.2;
  gatherFor(world, 26);
  return world;
}
