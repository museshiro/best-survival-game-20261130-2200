// EMBERFALL VALE — tuning constants. One clear job: every number the world,
// the player and the day-night cycle share, so balancing is one file.
export const TILE = 32;
export const WORLD_W = 64;
export const WORLD_H = 64;
export const WORLD_PX_W = WORLD_W * TILE;
export const WORLD_PX_H = WORLD_H * TILE;

export const STEP = 1 / 60;
export const DAY_SECONDS = 120; // one in-game day lasts 120 real seconds
export const DAY_START_HOUR = 8; // the cartographer wakes at 08:00 on day 1
export const NIGHT_START_HOUR = 20; // dark from 20:00
export const NIGHT_END_HOUR = 6; // dawn at 06:00
export const WIN_DAY = 5; // survive 5 full days: dawn of day 6 is the win

export const PLAYER_SPEED = 150;
export const PLAYER_SPRINT = 215;
export const PLAYER_RADIUS = 12;
export const GATHER_RANGE = 46;
export const GATHER_TIME = 0.55; // seconds of channelling per gather
export const ATTACK_RANGE = 58;
export const ATTACK_ARC = 1.15; // radians either side of the facing angle
export const ATTACK_COOLDOWN = 0.45;
export const SPEAR_DAMAGE = 16;
export const FIST_DAMAGE = 5;

export const WOLF_HP = 30;
export const WOLF_SPEED = 118;
export const WOLF_DAMAGE = 9;
export const WOLF_ATTACK_COOLDOWN = 1.0;
export const WOLF_SPAWN_INTERVAL = 18; // seconds between night spawns
export const MAX_WOLVES = 7;

export const CAMPFIRE_LIGHT = 250;
export const CAMPFIRE_WARMTH_RANGE = 260;
export const LANTERN_LIGHT = 110;
export const TENT_SLEEP_HOUR = 6;

export const RECIPES = {
  campfire: { name: 'Campfire', key: '1', cost: { wood: 5, stone: 3 }, desc: 'Light, warmth, cook berries' },
  tent: { name: 'Tent', key: '2', cost: { wood: 6, fiber: 4 }, desc: 'Sleep: skip the night, +30 HP' },
  fence: { name: 'Wooden Fence', key: '3', cost: { wood: 3 }, desc: 'Blocks wolves' },
  spear: { name: 'Spear', key: '4', cost: { wood: 2, stone: 1 }, desc: 'Weapon: 16 dmg' },
};

export const SLOT_ORDER = ['wood', 'stone', 'fiber', 'berry', 'mushroom', 'cooked', 'spear', 'carried'];
export const ITEM_NAMES = {
  wood: 'Wood', stone: 'Stone', fiber: 'Fiber', berry: 'Berries',
  mushroom: 'Mushroom', cooked: 'Cooked Berries', spear: 'Spear', carried: 'Carried',
};
export const EAT_VALUES = { berry: 14, mushroom: 10, cooked: 30 };
export const COOK_HEAL = 5;

export const HUNGER_DRAIN_PER_SECOND = 100 / 240; // empty stomach in ~4 minutes
export const STAMINA_DRAIN_PER_SECOND = 26; // sprinting
export const STAMINA_REGEN_PER_SECOND = 16;
export const WARMTH_NIGHT_DRAIN = 100 / 150; // freezing in ~2.5 min of open night
export const WARMTH_DAY_REGEN = 12;
export const COLD_DAMAGE_PER_SECOND = 2.5;
export const STARVE_DAMAGE_PER_SECOND = 2;
export const HEALTH_REGEN_PER_SECOND = 1.2; // only while well fed
