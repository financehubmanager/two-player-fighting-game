// Tuning and frame data for EMBER CLASH. Every number a fighter or a move
// needs lives here, so balance is one table edit away from the fight.
export const STEP = 1 / 60;
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const FLOOR_Y = 612;
export const ARENA_LEFT = 60;
export const ARENA_RIGHT = 1220;
export const GRAVITY = 2600;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const INPUT_BUFFER_FRAMES = 6;
export const MAX_HEALTH = 100;

/** Damage multiplier by hit number inside one combo. */
export const COMBO_SCALE = [1, 1, 0.8, 0.6, 0.5, 0.4];

/** Frames of both fighters frozen when a blow lands. */
export const HITSTOP_LIGHT = 3;
export const HITSTOP_HEAVY = 5;

/**
 * A move: how many frames before it can hit (startup), how long it can hit
 * (active), how long the fighter is committed after it (recovery), how far
 * its hitbox reaches from the fighter's front, and what it does on hit.
 * Damage is the base; the combo table scales it.
 */
export const MOVES = {
  jab: {
    startup: 4, active: 3, recovery: 8, reach: 84,
    damage: 5, hitstun: 12, blockstun: 8, knockback: 130, hitstop: HITSTOP_LIGHT,
    height: 26, lift: 0,
  },
  kick: {
    startup: 9, active: 4, recovery: 16, reach: 124,
    damage: 11, hitstun: 17, blockstun: 11, knockback: 240, hitstop: HITSTOP_HEAVY,
    height: 30, lift: 0,
  },
  airKick: {
    startup: 2, active: 6, recovery: 10, reach: 96,
    damage: 9, hitstun: 15, blockstun: 10, knockback: 200, hitstop: HITSTOP_HEAVY,
    height: 30, lift: 0,
  },
  bolt: {
    startup: 12, active: 1, recovery: 18, reach: 0,
    damage: 0, hitstun: 0, blockstun: 0, knockback: 0, hitstop: 0,
    height: 0, lift: 0,
  },
};

/** The ember bolt projectile: speed, damage, and how it behaves on block. */
export const BOLT = {
  speed: 560, damage: 8, chip: 1, radius: 14,
  hitstun: 14, blockstun: 10, knockback: 180,
};

/** Blocking a blow still hurts a little. */
export const CHIP_DAMAGE = 1;

/** How long a combo stays alive after its last hit, in frames. */
export const COMBO_WINDOW = 75;

/** Frames the KO slow-motion lasts before the round banner settles. */
export const KO_SLOW_FRAMES = 42;
/** Frames a round-end banner stays before the next round (or the match end). */
export const ROUND_END_FRAMES = 150;
/** Frames the ROUND / FIGHT intro banner shows before blows can land. */
export const INTRO_FRAMES = 96;

export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Fox',
    color: '#ff7a2f',
    dark: '#c33d12',
    accent: '#ffd166',
    // Slim and quick: lower damage, faster feet, faster bolt.
    walkSpeed: 345,
    jumpSpeed: 1010,
    width: 56,
    height: 148,
    jabDamage: 5,
    kickDamage: 10,
    boltCooldown: 78,
    boltColor: '#ffb347',
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'the Stone Ox',
    color: '#2fa8a0',
    dark: '#17635d',
    accent: '#ffe9a8',
    // Big and heavy: slower feet, harder hits, slower bolt.
    walkSpeed: 262,
    jumpSpeed: 920,
    width: 76,
    height: 178,
    jabDamage: 6,
    kickDamage: 13,
    boltCooldown: 118,
    boltColor: '#7fe7dc',
  },
};

export const BEST_KEY = 'ember-clash-best';
