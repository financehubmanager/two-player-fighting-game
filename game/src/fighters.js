// One fighter: its body, its state machine and the boxes the world tests.
// A fighter's feet sit at (x, y); x is the centre of its pushbox. Facing is
// 1 (right) or -1 (left) and always turns toward the opponent while the
// fighter is free to move.
import {
  ARENA_LEFT, ARENA_RIGHT, FLOOR_Y, MAX_HEALTH, MOVES,
} from './config.js';

export const STATE_IDLE = 'idle';
export const STATE_WALK = 'walk';
export const STATE_JUMP = 'jump';
export const STATE_ATTACK = 'attack';
export const STATE_BLOCK = 'block';
export const STATE_HIT = 'hit';
export const STATE_BLOCKSTUN = 'blockstun';
export const STATE_KO = 'ko';
export const STATE_WIN = 'win';

/** A fresh fighter standing at `x`, facing `facing`. */
export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    facing,
    onGround: true,
    hp: MAX_HEALTH,
    state: STATE_IDLE,
    stateT: 0,
    move: null,
    moveT: 0,
    moveHasHit: false,
    boltTimer: 0,
    roundsWon: 0,
    // Buffered attacks, each { action, frame } — see input.js.
    buffer: [],
    walkPhase: 0,
    blockHeld: false,
  };
}

/** Put a fighter back on its mark for a new round, keeping its round wins. */
export function resetFighter(fighter, x, facing) {
  const wins = fighter.roundsWon;
  const fresh = createFighter(fighter.def, x, facing);
  fresh.roundsWon = wins;
  Object.assign(fighter, fresh);
}

/** The fighter's body box, used for pushing and for being hit. */
export function hurtbox(fighter) {
  const { width, height } = fighter.def;
  const crouch = fighter.state === STATE_BLOCK ? 0.88 : 1;
  const h = height * crouch;
  return {
    x: fighter.x - width / 2,
    y: fighter.y - h,
    w: width,
    h,
  };
}

/**
 * The hitbox of the attack the fighter is throwing right now, or null when
 * the move is not in its active frames. The box sits at the fighter's front
 * edge and reaches `reach` pixels out, at chest height for a jab and at
 * waist height for a kick.
 */
export function attackBox(fighter) {
  if (fighter.state !== STATE_ATTACK || !fighter.move) return null;
  const move = MOVES[fighter.move];
  const activeStart = move.startup;
  const activeEnd = move.startup + move.active;
  if (fighter.moveT < activeStart || fighter.moveT >= activeEnd) return null;
  const front = fighter.x + fighter.facing * (fighter.def.width / 2);
  const reach = fighter.move === 'kick' || fighter.move === 'airKick' ? move.reach : move.reach;
  const top = fighter.move === 'jab' ? fighter.y - fighter.def.height * 0.72 : fighter.y - fighter.def.height * 0.55;
  return {
    x: fighter.facing > 0 ? front : front - reach,
    y: top - move.height / 2,
    w: reach,
    h: move.height,
  };
}

/** True when the fighter may start a new action this frame. */
export function canAct(fighter) {
  return fighter.state === STATE_IDLE
    || fighter.state === STATE_WALK
    || fighter.state === STATE_BLOCK
    || (fighter.state === STATE_JUMP && fighter.move === null);
}

/** True when the fighter is standing still enough to block. */
export function canBlock(fighter) {
  return fighter.onGround
    && (fighter.state === STATE_IDLE || fighter.state === STATE_WALK || fighter.state === STATE_BLOCK);
}

/** Keep a fighter inside the terrace. */
export function clampToArena(fighter) {
  const half = fighter.def.width / 2;
  fighter.x = Math.min(ARENA_RIGHT - half, Math.max(ARENA_LEFT + half, fighter.x));
}

/** Two boxes overlap. */
export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
