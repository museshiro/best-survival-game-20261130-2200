// The world of EMBERFALL VALE: terrain generation, the player, resources,
// buildings, wolves, the day-night clock and every survival rule. One job:
// the simulation. Drawing lives in render.js, staging in shots.js.
import {
  TILE, WORLD_W, WORLD_H, WORLD_PX_W, WORLD_PX_H, STEP, DAY_SECONDS,
  DAY_START_HOUR, NIGHT_START_HOUR, NIGHT_END_HOUR, WIN_DAY,
  PLAYER_SPEED, PLAYER_SPRINT, PLAYER_RADIUS, GATHER_RANGE, GATHER_TIME,
  ATTACK_RANGE, ATTACK_ARC, ATTACK_COOLDOWN, SPEAR_DAMAGE, FIST_DAMAGE,
  WOLF_HP, WOLF_SPEED, WOLF_DAMAGE, WOLF_ATTACK_COOLDOWN, WOLF_SPAWN_INTERVAL,
  MAX_WOLVES, CAMPFIRE_WARMTH_RANGE, TENT_SLEEP_HOUR, RECIPES, EAT_VALUES, COOK_HEAL,
  HUNGER_DRAIN_PER_SECOND, STAMINA_DRAIN_PER_SECOND, STAMINA_REGEN_PER_SECOND,
  WARMTH_NIGHT_DRAIN, WARMTH_DAY_REGEN, COLD_DAMAGE_PER_SECOND,
  STARVE_DAMAGE_PER_SECOND, HEALTH_REGEN_PER_SECOND,
} from './config.js';
import { createRandom, valueNoise, hash2 } from './random.js';

// Event flags the step returns so main.js can play sounds without knowing rules.
export const EVENT_NONE = 0;
export const EVENT_PICKUP = 1;
export const EVENT_CHOP = 2;
export const EVENT_CRAFT = 4;
export const EVENT_PLACE = 8;
export const EVENT_HIT = 16;
export const EVENT_HURT = 32;
export const EVENT_EAT = 64;
export const EVENT_HOWL = 128;
export const EVENT_SLEEP = 256;
export const EVENT_WIN = 512;
export const EVENT_LOSE = 1024;
export const EVENT_DENIED = 2048;

// Terrain ids.
export const T_GRASS = 0; export const T_ASH = 1; export const T_WATER = 2;
export const T_LAVA = 3; export const T_ROCKGROUND = 4;
// Node kinds.
export const N_TREE = 'tree'; export const N_ROCK = 'rock'; export const N_BUSH = 'bush';
export const N_MUSHROOM = 'mushroom'; export const N_FIBER = 'fiber';
// Building kinds.
export const B_CAMPFIRE = 'campfire'; export const B_TENT = 'tent'; export const B_FENCE = 'fence';

const NODE_YIELD = { tree: 'wood', rock: 'stone', bush: 'berry', mushroom: 'mushroom', fiber: 'fiber' };
const NODE_AMOUNT = { tree: 3, rock: 3, bush: 2, mushroom: 2, fiber: 2 };

export function createWorld(seed) {
  const rng = createRandom(seed);
  // The volcano smoulders in the north-east corner; ash and lava radiate from it.
  const volcano = { x: (WORLD_W - 7) * TILE, y: 6 * TILE };
  const terrain = new Uint8Array(WORLD_W * WORLD_H);
  for (let ty = 0; ty < WORLD_H; ty += 1) {
    for (let tx = 0; tx < WORLD_W; tx += 1) {
      const cx = (tx + 0.5) * TILE; const cy = (ty + 0.5) * TILE;
      const dx = cx - volcano.x; const dy = cy - volcano.y;
      const distVolcano = Math.sqrt(dx * dx + dy * dy) / TILE;
      const wet = valueNoise(tx * 0.09, ty * 0.09, seed + 11);
      const rough = valueNoise(tx * 0.16 + 40, ty * 0.16 + 40, seed + 23);
      let t = T_GRASS;
      if (distVolcano < 13 && rough > 0.42) t = T_ASH;
      if (distVolcano < 6 && valueNoise(tx * 0.3, ty * 0.3, seed + 31) > 0.62) t = T_LAVA;
      if (wet > 0.66 && distVolcano > 9) t = T_WATER;
      if (t === T_GRASS && rough > 0.78) t = T_ROCKGROUND;
      terrain[ty * WORLD_W + tx] = t;
    }
  }

  const nodes = [];
  function scatter(kind, count, ok) {
    let placed = 0; let guard = 0;
    while (placed < count && guard < count * 40) {
      guard += 1;
      const x = rng.range(2 * TILE, WORLD_PX_W - 2 * TILE);
      const y = rng.range(2 * TILE, WORLD_PX_H - 2 * TILE);
      const t = terrainAt(x, y);
      if (!ok(t)) continue;
      nodes.push({ kind, x, y, amount: NODE_AMOUNT[kind], max: NODE_AMOUNT[kind], phase: rng.next() * 6.28 });
      placed += 1;
    }
  }
  function terrainAt(x, y) {
    const tx = Math.max(0, Math.min(WORLD_W - 1, Math.floor(x / TILE)));
    const ty = Math.max(0, Math.min(WORLD_H - 1, Math.floor(y / TILE)));
    return terrain[ty * WORLD_W + tx];
  }
  scatter(N_TREE, 95, (t) => t === T_GRASS);
  scatter(N_ROCK, 42, (t) => t === T_GRASS || t === T_ROCKGROUND || t === T_ASH);
  scatter(N_BUSH, 34, (t) => t === T_GRASS);
  scatter(N_MUSHROOM, 26, (t) => t === T_GRASS || t === T_ASH);
  scatter(N_FIBER, 38, (t) => t === T_GRASS);

  const state = {
    seed,
    day: 1,
    hour: DAY_START_HOUR, // 0..24, advances DAY_SECONDS per day
    elapsed: 0,
    player: {
      x: WORLD_PX_W / 2, y: WORLD_PX_H / 2 + 120,
      facing: -Math.PI / 2, moving: false, sprinting: false,
      health: 100, hunger: 100, stamina: 100, warmth: 100,
      selected: 0, // index into SLOT_ORDER
      attackCooldown: 0, swing: 0, hurtFlash: 0, gatherProgress: 0, gatherTarget: null,
    },
    inv: { wood: 0, stone: 0, fiber: 0, berry: 0, mushroom: 0, cooked: 0, spear: 0 },
    carried: null, // recipe id waiting to be placed, or null
    buildings: [],
    wolves: [],
    particles: [],
    messages: [],
    gathered: 0, wolvesDefeated: 0, crafted: 0,
    spawnTimer: WOLF_SPAWN_INTERVAL,
    screen: 'title', // title | play | paused | win | lose
    buildOpen: false, mapOpen: false,
    embers: [],
    // Weather: short rain squalls. nextIn is fixed (not rng) so the first
    // squall never lands before the staged day screenshot (26 s of play).
    rain: { active: false, nextIn: 45, dur: 0 },
  };
  // Drifting embers from the volcano, purely decorative.
  for (let i = 0; i < 40; i += 1) {
    state.embers.push({
      x: rng.range(0, WORLD_PX_W), y: rng.range(0, WORLD_PX_H),
      s: rng.range(6, 20), drift: rng.range(0.4, 1.4), phase: rng.next() * 6.28,
    });
  }
  // Static ground decor — wildflowers, flowering shrubs, boulders, grass
  // tufts, fallen leaves and dirt patches. Purely visual: no collision, no
  // gathering. Generated AFTER nodes and embers so their layout is untouched.
  const FLOWER_COLORS = ['#e86aa0', '#ffd76a', '#c99df5', '#ff8c5a', '#f5f0ff'];
  const decor = [];
  function scatterDecor(kind, count, ok) {
    let placed = 0; let guard = 0;
    while (placed < count && guard < count * 40) {
      guard += 1;
      const x = rng.range(2 * TILE, WORLD_PX_W - 2 * TILE);
      const y = rng.range(2 * TILE, WORLD_PX_H - 2 * TILE);
      if (!ok(terrainAt(x, y))) continue;
      const d = { kind, x, y, phase: rng.next() * 6.28, variant: rng.next() };
      if (kind === 'flower') d.color = FLOWER_COLORS[Math.floor(rng.next() * FLOWER_COLORS.length)];
      if (kind === 'boulder') d.size = rng.range(15, 26);
      decor.push(d);
      placed += 1;
    }
  }
  scatterDecor('flower', 70, (t) => t === T_GRASS);
  scatterDecor('shrub', 22, (t) => t === T_GRASS);
  scatterDecor('boulder', 12, (t) => t === T_GRASS || t === T_ROCKGROUND || t === T_ASH);
  scatterDecor('tuft', 130, (t) => t === T_GRASS);
  scatterDecor('leaves', 60, (t) => t === T_GRASS || t === T_ASH);
  scatterDecor('dirt', 40, (t) => t === T_GRASS);

  function tileAt(x, y) { return terrainAt(x, y); }
  function isSolidTile(t) { return t === T_WATER; }
  function distToVolcano(x, y) {
    const dx = x - volcano.x; const dy = y - volcano.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function isNight() { return state.hour >= NIGHT_START_HOUR || state.hour < NIGHT_END_HOUR; }
  function darkness() {
    if (state.hour >= NIGHT_START_HOUR) return Math.min(1, (state.hour - NIGHT_START_HOUR) / 2);
    if (state.hour < NIGHT_END_HOUR) return Math.min(1, (NIGHT_END_HOUR - state.hour) / 2 + 0.35);
    if (state.hour < 8) return Math.max(0, 1 - (state.hour - NIGHT_END_HOUR) / 2);
    return 0;
  }
  function nearestBuilding(kind, x, y, range) {
    let best = null; let bestD = range;
    for (const b of state.buildings) {
      if (kind && b.kind !== kind) continue;
      const d = Math.hypot(b.x - x, b.y - y);
      if (d < bestD) { bestD = d; best = b; }
    }
    return best;
  }
  function nearestNode(x, y, range) {
    let best = null; let bestD = range;
    for (const n of nodes) {
      if (n.amount <= 0) continue;
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < bestD) { bestD = d; best = n; }
    }
    return best;
  }
  function addMessage(text) {
    state.messages.push({ text, t: 4 });
    if (state.messages.length > 4) state.messages.shift();
  }
  function burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const a = rng.next() * Math.PI * 2; const s = rng.range(30, 120);
      state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5, max: 0.5, color, size: rng.range(2, 4) });
    }
  }
  function tryMove(entity, dx, dy, radius) {
    const nx = entity.x + dx; const ny = entity.y + dy;
    if (nx < TILE || nx > WORLD_PX_W - TILE || ny < TILE || ny > WORLD_PX_H - TILE) return false;
    if (isSolidTile(tileAt(nx, ny))) return false;
    for (const n of nodes) {
      if ((n.kind === N_TREE || n.kind === N_ROCK) && n.amount > 0) {
        if (Math.hypot(n.x - nx, n.y - ny) < radius + 13) return false;
      }
    }
    for (const b of state.buildings) {
      if (b.kind === B_FENCE) {
        if (Math.abs(b.x - nx) < radius + 14 && Math.abs(b.y - ny) < radius + 14) return false;
      }
      if ((b.kind === B_TENT || b.kind === B_CAMPFIRE) && Math.hypot(b.x - nx, b.y - ny) < radius + 16) return false;
    }
    entity.x = nx; entity.y = ny;
    return true;
  }

  function gather(dt) {
    const p = state.player;
    const node = nearestNode(p.x, p.y, GATHER_RANGE);
    if (!node) { p.gatherProgress = 0; p.gatherTarget = null; return EVENT_NONE; }
    if (p.gatherTarget !== node) { p.gatherTarget = node; p.gatherProgress = 0; }
    p.gatherProgress += dt;
    if (p.gatherProgress >= GATHER_TIME) {
      p.gatherProgress = 0;
      node.amount -= 1;
      const item = NODE_YIELD[node.kind];
      state.inv[item] += 1;
      state.gathered += 1;
      burst(node.x, node.y, '#ffd76a', 6);
      return node.kind === N_TREE || node.kind === N_ROCK ? EVENT_CHOP : EVENT_PICKUP;
    }
    return EVENT_NONE;
  }

  function craft(recipeId) {
    const recipe = RECIPES[recipeId];
    if (!recipe) return EVENT_DENIED;
    for (const [item, need] of Object.entries(recipe.cost)) {
      if ((state.inv[item] || 0) < need) {
        addMessage(`Need ${need} ${ITEM_NAMES[item]} — you have ${state.inv[item] || 0}.`);
        return EVENT_DENIED;
      }
    }
    for (const [item, need] of Object.entries(recipe.cost)) state.inv[item] -= need;
    state.crafted += 1;
    if (recipeId === 'spear') {
      state.inv.spear += 1;
      addMessage('Spear crafted! Press Space to attack.');
      return EVENT_CRAFT;
    }
    state.carried = recipeId;
    addMessage(`${recipe.name} ready to carry — press E to place it.`);
    return EVENT_CRAFT;
  }

  function placeCarried() {
    const p = state.player;
    if (!state.carried) return EVENT_NONE;
    const kind = state.carried === 'campfire' ? B_CAMPFIRE : state.carried === 'tent' ? B_TENT : B_FENCE;
    const px = p.x + Math.cos(p.facing) * 34;
    const py = p.y + Math.sin(p.facing) * 34;
    if (isSolidTile(tileAt(px, py))) { addMessage('Cannot build here.'); return EVENT_DENIED; }
    state.buildings.push({ kind, x: px, y: py, phase: rng.next() * 6.28, fuel: 1 });
    state.carried = null;
    burst(px, py, '#ffb347', 10);
    addMessage(kind === B_CAMPFIRE ? 'Campfire lit — warm and bright.' : kind === B_TENT ? 'Tent pitched. Sleep here at night.' : 'Wooden fence raised.');
    return EVENT_PLACE;
  }

  function attack() {
    const p = state.player;
    if (p.attackCooldown > 0) return EVENT_NONE;
    p.attackCooldown = ATTACK_COOLDOWN;
    p.swing = 0.22;
    const damage = state.inv.spear > 0 ? SPEAR_DAMAGE : FIST_DAMAGE;
    let hitAny = false;
    for (const w of state.wolves) {
      const d = Math.hypot(w.x - p.x, w.y - p.y);
      if (d > ATTACK_RANGE + 14) continue;
      const ang = Math.atan2(w.y - p.y, w.x - p.x);
      let diff = Math.abs(ang - p.facing);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff > ATTACK_ARC) continue;
      w.hp -= damage;
      w.x += Math.cos(ang) * 18; w.y += Math.sin(ang) * 18;
      burst(w.x, w.y, '#ff5a4e', 8);
      hitAny = true;
    }
    return hitAny ? EVENT_HIT : EVENT_NONE;
  }

  function eatSelected() {
    const p = state.player;
    const slot = ['wood', 'stone', 'fiber', 'berry', 'mushroom', 'cooked', 'spear', 'carried'][p.selected];
    if (!EAT_VALUES[slot]) { addMessage('This slot is not edible. Pick berries, mushrooms, or cooked berries.'); return EVENT_DENIED; }
    if (state.inv[slot] <= 0) { addMessage('Slot is empty.'); return EVENT_DENIED; }
    state.inv[slot] -= 1;
    state.player.hunger = Math.min(100, state.player.hunger + EAT_VALUES[slot]);
    if (slot === 'cooked') state.player.health = Math.min(100, state.player.health + COOK_HEAL);
    return EVENT_EAT;
  }

  function cookAtFire() {
    const fire = nearestBuilding(B_CAMPFIRE, state.player.x, state.player.y, 70);
    if (!fire) return EVENT_NONE;
    if (state.inv.berry <= 0) { addMessage('No raw berries to cook.'); return EVENT_DENIED; }
    state.inv.berry -= 1;
    state.inv.cooked += 1;
    burst(fire.x, fire.y - 10, '#ffb347', 8);
    return EVENT_EAT;
  }

  function sleepInTent() {
    const tent = nearestBuilding(B_TENT, state.player.x, state.player.y, 70);
    if (!tent) return EVENT_NONE;
    if (!isNight()) { addMessage('Sleep only at night — gather while it is light.'); return EVENT_DENIED; }
    state.hour = TENT_SLEEP_HOUR;
    state.day += 1;
    state.player.health = Math.min(100, state.player.health + 30);
    state.player.hunger = Math.max(0, state.player.hunger - 20);
    state.player.warmth = 100;
    state.wolves = [];
    state.player.stamina = 100;
    for (const n of nodes) if (n.amount < n.max && rng.next() < 0.5) n.amount += 1;
    addMessage(`Day ${state.day} — a new dawn in Emberfall Vale.`);
    return EVENT_SLEEP;
  }

  function spawnWolf() {
    const p = state.player;
    const angle = rng.next() * Math.PI * 2;
    const r = rng.range(320, 480);
    const x = Math.max(TILE * 2, Math.min(WORLD_PX_W - TILE * 2, p.x + Math.cos(angle) * r));
    const y = Math.max(TILE * 2, Math.min(WORLD_PX_H - TILE * 2, p.y + Math.sin(angle) * r));
    state.wolves.push({ x, y, hp: WOLF_HP, attackCooldown: 0, phase: rng.next() * 6.28, flash: 0 });
  }

  function step(dt, input) {
    const p = state.player;
    let events = EVENT_NONE;
    state.elapsed += dt;

    // Clock: 24 hours per DAY_SECONDS.
    const prevHour = state.hour;
    state.hour += (dt / DAY_SECONDS) * 24;
    if (state.hour >= 24) {
      state.hour -= 24;
      state.day += 1;
      for (const n of nodes) if (n.amount < n.max && rng.next() < 0.4) n.amount += 1;
      if (state.day > WIN_DAY) {
        state.screen = 'win';
        return EVENT_WIN;
      }
      addMessage(`Day ${state.day} — survive until day ${WIN_DAY + 1}.`);
    }
    // Weather: short rain squalls roll in through the day. Rain drowns
    // campfires — a lit fire loses fuel and goes out if the squall lasts.
    const rain = state.rain;
    if (!rain.active) {
      rain.nextIn -= dt;
      if (rain.nextIn <= 0) {
        rain.active = true;
        rain.dur = 14 + rng.next() * 10; // 14–24 s squall
        addMessage('A rain squall rolls in — campfires burn out faster.');
      }
    } else {
      rain.dur -= dt;
      for (const b of state.buildings) {
        if (b.kind === B_CAMPFIRE) b.fuel = Math.max(0, (b.fuel ?? 1) - dt / 45);
      }
      for (let i = state.buildings.length - 1; i >= 0; i -= 1) {
        const b = state.buildings[i];
        if (b.kind === B_CAMPFIRE && b.fuel <= 0) {
          burst(b.x, b.y, '#9fb6d8', 8);
          state.buildings.splice(i, 1);
          addMessage('The rain drowned your campfire!');
        }
      }
      if (rain.dur <= 0) {
        rain.active = false;
        rain.nextIn = 45 + rng.next() * 45;
        addMessage('The rain passes.');
      }
    }
    const nightFell = !isNight() && prevHour < NIGHT_START_HOUR && state.hour >= NIGHT_START_HOUR;
    if (nightFell && state.wolves.length === 0) events |= EVENT_HOWL;

    // Movement.
    const mv = input.moveVector();
    p.moving = mv.x !== 0 || mv.y !== 0;
    if (p.moving) {
      p.facing = Math.atan2(mv.y, mv.x);
      const sprint = input.isHeld('sprint') && p.stamina > 1;
      p.sprinting = sprint;
      const speed = (sprint ? PLAYER_SPRINT : PLAYER_SPEED) * dt;
      tryMove(p, mv.x * speed, 0, PLAYER_RADIUS);
      tryMove(p, 0, mv.y * speed, PLAYER_RADIUS);
      if (sprint) p.stamina = Math.max(0, p.stamina - STAMINA_DRAIN_PER_SECOND * dt);
      p.gatherProgress = 0; p.gatherTarget = null;
    } else {
      p.sprinting = false;
      p.stamina = Math.min(100, p.stamina + STAMINA_REGEN_PER_SECOND * dt);
    }
    if (p.attackCooldown > 0) p.attackCooldown -= dt;
    if (p.swing > 0) p.swing -= dt;
    if (p.hurtFlash > 0) p.hurtFlash -= dt;

    // Interact: gather, cook, sleep, or place a carried building.
    if (input.wasPressed('interact')) {
      if (state.carried) {
        events |= placeCarried();
      } else if (nearestBuilding(B_TENT, p.x, p.y, 70)) {
        events |= sleepInTent();
      } else if (nearestBuilding(B_CAMPFIRE, p.x, p.y, 70)) {
        events |= cookAtFire();
      }
    }
    if (input.isHeld('interact') && !state.carried) events |= gather(dt);
    if (input.wasPressed('attack')) events |= attack();
    if (input.wasPressed('use')) events |= eatSelected();

    // Build menu.
    if (input.wasPressed('build')) state.buildOpen = !state.buildOpen;
    // While it is open, keys 1-4 pick a recipe (they select
    // inventory slots when the menu is closed).
    if (state.buildOpen) {
      const recipes = ['campfire', 'tent', 'fence', 'spear'];
      for (let i = 0; i < recipes.length; i += 1) {
        if (input.wasPressed(`slot${i + 1}`)) {
          events |= craft(recipes[i]);
          state.buildOpen = false;
        }
      }
    }
    // Slot selection 1-8.
    for (let i = 0; i < 8; i += 1) {
      if (input.wasPressed(`slot${i + 1}`)) p.selected = i;
    }
    if (input.wasPressed('map')) state.mapOpen = !state.mapOpen;

    // Survival drains.
    p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN_PER_SECOND * dt);
    const nearFire = nearestBuilding(B_CAMPFIRE, p.x, p.y, CAMPFIRE_WARMTH_RANGE);
    const nearTent = nearestBuilding(B_TENT, p.x, p.y, 90);
    if (isNight() && !nearFire && !nearTent) {
      p.warmth = Math.max(0, p.warmth - WARMTH_NIGHT_DRAIN * dt);
    } else if (!isNight() || nearFire) {
      p.warmth = Math.min(100, p.warmth + WARMTH_DAY_REGEN * dt);
    }
    if (p.hunger <= 0) p.health -= STARVE_DAMAGE_PER_SECOND * dt;
    if (p.warmth <= 0) p.health -= COLD_DAMAGE_PER_SECOND * dt;
    if (p.hunger > 50 && p.warmth > 40 && p.health > 0 && p.health < 100) {
      p.health = Math.min(100, p.health + HEALTH_REGEN_PER_SECOND * dt);
    }
    // Lava burns.
    if (tileAt(p.x, p.y) === T_LAVA) p.health -= 12 * dt;

    // Wolves: spawn at night, hunt the player, die to the spear.
    if (isNight()) {
      state.spawnTimer -= dt;
      const cap = Math.min(MAX_WOLVES, 2 + state.day);
      if (state.spawnTimer <= 0 && state.wolves.length < cap) {
        state.spawnTimer = WOLF_SPAWN_INTERVAL;
        spawnWolf();
        events |= EVENT_HOWL;
      }
    }
    for (let i = state.wolves.length - 1; i >= 0; i -= 1) {
      const w = state.wolves[i];
      if (w.flash > 0) w.flash -= dt;
      if (w.hp <= 0) {
        state.wolves.splice(i, 1);
        state.wolvesDefeated += 1;
        burst(w.x, w.y, '#c9c9c9', 10);
        continue;
      }
      const d = Math.hypot(p.x - w.x, p.y - w.y);
      const ang = Math.atan2(p.y - w.y, p.x - w.x);
      if (d > 34) {
        const sp = WOLF_SPEED * dt;
        tryMove(w, Math.cos(ang) * sp, 0, 12);
        tryMove(w, 0, Math.sin(ang) * sp, 12);
      }
      if (w.attackCooldown > 0) w.attackCooldown -= dt;
      if (d < 36 && w.attackCooldown <= 0) {
        w.attackCooldown = WOLF_ATTACK_COOLDOWN;
        p.health -= WOLF_DAMAGE;
        p.hurtFlash = 0.35;
        events |= EVENT_HURT;
      }
      if (!isNight() && state.hour > 7) {
        // Wolves melt away at dawn.
        state.wolves.splice(i, 1);
      }
    }

    // Campfire flicker + warmth is handled by proximity above; particles decay.
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (const m of state.messages) m.t -= dt;
    state.messages = state.messages.filter((m) => m.t > 0);
    for (const e of state.embers) {
      e.y -= e.s * dt * 0.4; e.x += Math.sin(state.elapsed * e.drift + e.phase) * 0.3;
      if (e.y < -10) { e.y = WORLD_PX_H + 10; e.x = rng.range(0, WORLD_PX_W); }
    }

    if (p.health <= 0) {
      p.health = 0;
      state.screen = 'lose';
      return events | EVENT_LOSE;
    }
    return events;
  }

  return {
    state, nodes, terrain, volcano, decor,
    tileAt, isNight, darkness, nearestNode, nearestBuilding, distToVolcano,
    step, craft, placeCarried, attack, eatSelected, addMessage,
    score() {
      return (state.day - 1) * 100 + state.gathered * 2 + state.wolvesDefeated * 15 + state.crafted * 10;
    },
  };
}
