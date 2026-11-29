// The fight itself: fixed 1/60 s steps, no dice. Input goes in, a new world
// state comes out, and the renderer paints whatever is there. A round is
// best-of-three with a 60-second timer; the first fighter to two rounds wins.
import {
  ARENA_LEFT, ARENA_RIGHT, BOLT, CHIP_DAMAGE, COMBO_SCALE, COMBO_WINDOW,
  FIGHTERS, FLOOR_Y, GRAVITY, INPUT_BUFFER_FRAMES, INTRO_FRAMES, KO_SLOW_FRAMES,
  MAX_HEALTH, MOVES, ROUND_END_FRAMES, ROUND_SECONDS, ROUNDS_TO_WIN, STEP,
} from './config.js';
import {
  STATE_ATTACK, STATE_BLOCK, STATE_BLOCKSTUN, STATE_HIT, STATE_IDLE,
  STATE_JUMP, STATE_KO, STATE_WALK, STATE_WIN, attackBox, boxesOverlap,
  canAct, canBlock, clampToArena, createFighter, hurtbox, resetFighter,
} from './fighters.js';
import { createEffects, addShake, spawnBlockSpark, spawnDust, spawnHitSpark, spawnText, updateEffects } from './effects.js';
import { createRandom } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_ROUND = 8;
export const EVENT_BOLT = 16;
export const EVENT_JUMP = 32;
export const EVENT_MATCH = 64;

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

const START_X = [380, 900];

/** A fresh match: round 1, both fighters on their marks, timer full. */
export function createWorld(random) {
  const rng = random ?? createRandom(1);
  const state = {
    random: rng,
    effects: createEffects(rng),
    frame: 0,
    phase: PHASE_INTRO,
    phaseT: 0,
    round: 1,
    timer: ROUND_SECONDS * 60,
    fighters: [],
    projectiles: [],
    hitstop: 0,
    combo: { count: 0, timer: 0, by: -1 },
    roundWinner: -1,
    matchWinner: -1,
  };
  state.fighters = [
    createFighter(FIGHTERS.kira, START_X[0], 1),
    createFighter(FIGHTERS.bram, START_X[1], -1),
  ];
  // The world is its state, with step() attached: callers read
  // world.fighters and advance it with world.step([p1, p2]).
  state.step = (inputs) => stepWorld(state, inputs);
  return state;
}

/** The two fighters' starting marks, for a fresh round. */
export function startPositions() {
  return [...START_X];
}

function baseDamage(fighter, action) {
  if (action === 'jab') return fighter.def.jabDamage;
  if (action === 'kick') return fighter.def.kickDamage;
  return MOVES[action].damage;
}

function startAttack(world, fighter, action) {
  const def = fighter.def;
  if (action === 'bolt') {
    if (fighter.boltTimer > 0) return false;
    fighter.boltTimer = def.boltCooldown;
  }
  if (action === 'kick' && !fighter.onGround) action = 'airKick';
  fighter.state = STATE_ATTACK;
  fighter.stateT = 0;
  fighter.move = action;
  fighter.moveT = 0;
  fighter.moveHasHit = false;
  fighter.vx = 0;
  return true;
}

/** Take the oldest buffered attack that is still fresh, if the fighter can act. */
function consumeBuffer(world, fighter) {
  const now = world.frame;
  while (fighter.buffer.length > 0) {
    const entry = fighter.buffer[0];
    if (now - entry.frame > INPUT_BUFFER_FRAMES) {
      fighter.buffer.shift();
      continue;
    }
    fighter.buffer.shift();
    if (canAct(fighter)) return entry.action;
    return null;
  }
  return null;
}

function applyGravity(fighter) {
  if (fighter.onGround) return;
  fighter.vy += GRAVITY * STEP;
  fighter.y += fighter.vy * STEP;
  if (fighter.y >= FLOOR_Y) {
    fighter.y = FLOOR_Y;
    const hard = fighter.vy > 500;
    fighter.vy = 0;
    fighter.onGround = true;
    if (hard && fighter.effectsRef) spawnDust(fighter.effectsRef, fighter.x, FLOOR_Y, 4);
  }
}

function slideFighter(fighter) {
  fighter.x += fighter.vx * STEP;
  clampToArena(fighter);
  fighter.vx *= 0.86;
  if (Math.abs(fighter.vx) < 4) fighter.vx = 0;
}

function updateFighter(world, fighter, foe, input, index) {
  const effects = world.effects;
  fighter.effectsRef = effects;
  if (fighter.boltTimer > 0) fighter.boltTimer -= 1;

  if (fighter.state === STATE_HIT || fighter.state === STATE_BLOCKSTUN) {
    fighter.stateT += 1;
    const stun = fighter.state === STATE_HIT ? fighter.hitstun : fighter.blockstun;
    slideFighter(fighter);
    applyGravity(fighter);
    if (fighter.stateT >= stun) {
      fighter.state = STATE_IDLE;
      fighter.stateT = 0;
      fighter.vx = 0;
    }
    return 0;
  }

  if (fighter.state === STATE_ATTACK) {
    fighter.moveT += 1;
    const move = MOVES[fighter.move];
    if (!fighter.onGround && input.move) {
      fighter.x += input.move * fighter.def.walkSpeed * 0.6 * STEP;
      clampToArena(fighter);
    }
    if (fighter.move === 'bolt' && fighter.moveT === move.startup) {
      const front = fighter.x + fighter.facing * (fighter.def.width / 2 + 12);
      world.projectiles.push({
        x: front,
        y: fighter.y - fighter.def.height * 0.62,
        vx: fighter.facing * BOLT.speed,
        owner: index,
        color: fighter.def.boltColor,
        life: 200,
      });
      spawnDust(effects, fighter.x, FLOOR_Y, 3);
      return EVENT_BOLT;
    }
    applyGravity(fighter);
    if (fighter.moveT >= move.startup + move.active + move.recovery) {
      fighter.move = null;
      fighter.state = fighter.onGround ? STATE_IDLE : STATE_JUMP;
      fighter.stateT = 0;
    }
    return 0;
  }

  if (fighter.state === STATE_JUMP) {
    if (input.kickPressed && fighter.move === null) {
      startAttack(world, fighter, 'kick');
      return 0;
    }
    // Air control: a jumping fighter still steers toward or away.
    if (input.move) {
      fighter.x += input.move * fighter.def.walkSpeed * 0.75 * STEP;
      clampToArena(fighter);
    }
    applyGravity(fighter);
    if (fighter.onGround) {
      fighter.state = STATE_IDLE;
      fighter.stateT = 0;
    }
    return 0;
  }

  if (fighter.state === STATE_KO || fighter.state === STATE_WIN) {
    slideFighter(fighter);
    applyGravity(fighter);
    return 0;
  }

  // Free on the ground: face the foe, walk, jump, block, or strike.
  fighter.facing = foe.x >= fighter.x ? 1 : -1;
  let events = 0;
  for (const action of ['jab', 'kick', 'bolt']) {
    if (input[`${action}Pressed`]) fighter.buffer.push({ action, frame: world.frame });
  }
  if (fighter.buffer.length > 4) fighter.buffer.splice(0, fighter.buffer.length - 4);

  const buffered = consumeBuffer(world, fighter);
  if (buffered) {
    startAttack(world, fighter, buffered);
    return events;
  }

  if (input.jumpPressed && fighter.onGround) {
    fighter.vy = -fighter.def.jumpSpeed;
    fighter.onGround = false;
    fighter.state = STATE_JUMP;
    fighter.stateT = 0;
    spawnDust(effects, fighter.x, FLOOR_Y, 5);
    return EVENT_JUMP;
  }

  fighter.blockHeld = Boolean(input.blockHeld);
  if (input.blockHeld && canBlock(fighter)) {
    fighter.state = STATE_BLOCK;
    fighter.vx = 0;
    return events;
  }

  const dir = input.move || 0;
  if (dir !== 0) {
    fighter.state = STATE_WALK;
    fighter.vx = dir * fighter.def.walkSpeed;
    fighter.x += fighter.vx * STEP;
    fighter.walkPhase += Math.abs(fighter.vx) * STEP * 0.055;
    clampToArena(fighter);
    if (Math.floor(fighter.walkPhase * 2) !== Math.floor((fighter.walkPhase - Math.abs(fighter.vx) * STEP * 0.055) * 2)) {
      spawnDust(effects, fighter.x - dir * 18, FLOOR_Y, 1);
    }
  } else {
    fighter.state = STATE_IDLE;
    fighter.vx = 0;
  }
  return events;
}

function pushApart(a, b) {
  if (a.state === STATE_KO || b.state === STATE_KO) return;
  const minGap = (a.def.width + b.def.width) / 2 - 6;
  const gap = b.x - a.x;
  if (Math.abs(gap) >= minGap) return;
  const push = (minGap - Math.abs(gap)) / 2;
  const dir = gap >= 0 ? 1 : -1;
  a.x -= dir * push;
  b.x += dir * push;
  clampToArena(a);
  clampToArena(b);
}

function resolveStrike(world, attacker, defender, attackerIndex, move, action, contactX, contactY) {
  const effects = world.effects;
  const facingAttacker = Math.sign(attacker.x - defender.x) === defender.facing;
  const blocking = defender.state === STATE_BLOCK && facingAttacker && defender.onGround;
  const away = defender.x >= attacker.x ? 1 : -1;
  if (blocking) {
    defender.hp = Math.max(0, defender.hp - CHIP_DAMAGE);
    defender.state = STATE_BLOCKSTUN;
    defender.stateT = 0;
    defender.blockstun = move.blockstun;
    defender.vx = away * 95;
    defender.move = null;
    spawnBlockSpark(effects, contactX, contactY);
    world.hitstop = Math.max(world.hitstop, 2);
    addShake(effects, 2);
    return EVENT_BLOCK;
  }
  const combo = world.combo;
  if (combo.by === attackerIndex && combo.timer > 0) combo.count += 1;
  else {
    combo.count = 1;
    combo.by = attackerIndex;
  }
  combo.timer = COMBO_WINDOW;
  const scale = COMBO_SCALE[Math.min(combo.count - 1, COMBO_SCALE.length - 1)];
  const damage = Math.max(1, Math.round(baseDamage(attacker, action) * scale));
  defender.hp = Math.max(0, defender.hp - damage);
  defender.state = STATE_HIT;
  defender.stateT = 0;
  defender.hitstun = move.hitstun;
  defender.vx = away * move.knockback;
  if (!defender.onGround) defender.vy = -170;
  defender.move = null;
  spawnHitSpark(effects, contactX, contactY, '#ffd166', move.hitstop >= 5);
  addShake(effects, move.hitstop >= 5 ? 5 : 3);
  world.hitstop = Math.max(world.hitstop, move.hitstop);
  if (combo.count >= 2) {
    spawnText(effects, defender.x, defender.y - defender.def.height - 26, `${combo.count} HITS`, '#ffd166');
  }
  return EVENT_HIT;
}

function resolveAttacks(world) {
  let events = 0;
  const [a, b] = world.fighters;
  for (let i = 0; i < 2; i += 1) {
    const attacker = world.fighters[i];
    const defender = world.fighters[1 - i];
    if (attacker.state !== STATE_ATTACK || !attacker.move || attacker.moveHasHit) continue;
    const box = attackBox(attacker);
    if (!box) continue;
    const body = hurtbox(defender);
    if (!boxesOverlap(box, body)) continue;
    attacker.moveHasHit = true;
    const move = MOVES[attacker.move];
    const contactX = attacker.facing > 0 ? Math.min(box.x + box.w, body.x + body.w) : Math.max(box.x, body.x);
    const contactY = box.y + box.h / 2;
    events |= resolveStrike(world, attacker, defender, i, move, attacker.move, contactX, contactY);
    if (defender.hp <= 0) {
      events |= endRound(world, i, 'ko');
      return events;
    }
  }
  return events;
}

function updateProjectiles(world) {
  let events = 0;
  const { projectiles, fighters } = world;
  for (let i = projectiles.length - 1; i >= 0; i -= 1) {
    const bolt = projectiles[i];
    bolt.x += bolt.vx * STEP;
    bolt.life -= 1;
    if (bolt.life <= 0 || bolt.x < ARENA_LEFT - 40 || bolt.x > ARENA_RIGHT + 40) {
      projectiles.splice(i, 1);
      continue;
    }
    const target = fighters[1 - bolt.owner];
    const body = hurtbox(target);
    const box = { x: bolt.x - BOLT.radius, y: bolt.y - BOLT.radius, w: BOLT.radius * 2, h: BOLT.radius * 2 };
    if (!boxesOverlap(box, body)) continue;
    projectiles.splice(i, 1);
    const attacker = fighters[bolt.owner];
    const facingAttacker = Math.sign(attacker.x - target.x) === target.facing;
    const blocking = target.state === STATE_BLOCK && facingAttacker && target.onGround;
    const away = target.x >= attacker.x ? 1 : -1;
    if (blocking) {
      target.hp = Math.max(0, target.hp - BOLT.chip);
      target.state = STATE_BLOCKSTUN;
      target.stateT = 0;
      target.blockstun = BOLT.blockstun;
      target.vx = away * 90;
      spawnBlockSpark(world.effects, bolt.x, bolt.y);
      events |= EVENT_BLOCK;
    } else {
      target.hp = Math.max(0, target.hp - BOLT.damage);
      target.state = STATE_HIT;
      target.stateT = 0;
      target.hitstun = BOLT.hitstun;
      target.vx = away * BOLT.knockback;
      spawnHitSpark(world.effects, bolt.x, bolt.y, attacker.def.boltColor, false);
      addShake(world.effects, 3);
      world.hitstop = Math.max(world.hitstop, 3);
      events |= EVENT_HIT;
    }
    if (target.hp <= 0) {
      events |= endRound(world, bolt.owner, 'ko');
      return events;
    }
  }
  return events;
}

/** A round is over: name the winner, pose both fighters, start the banner. */
function endRound(world, winnerIndex, reason) {
  const [a, b] = world.fighters;
  world.phase = PHASE_ROUND_END;
  world.phaseT = 0;
  world.roundWinner = winnerIndex;
  if (winnerIndex < 0) {
    a.state = STATE_IDLE;
    b.state = STATE_IDLE;
    return EVENT_KO;
  }
  const winner = world.fighters[winnerIndex];
  const loser = world.fighters[1 - winnerIndex];
  winner.roundsWon += 1;
  winner.state = STATE_WIN;
  winner.stateT = 0;
  winner.vx = 0;
  winner.move = null;
  loser.hp = 0;
  loser.state = STATE_KO;
  loser.stateT = 0;
  loser.vx = loser.x >= winner.x ? 1 : -1;
  loser.vx *= 160;
  loser.move = null;
  addShake(world.effects, 7);
  spawnHitSpark(world.effects, loser.x, loser.y - loser.def.height * 0.6, '#ffd166', true);
  spawnText(world.effects, 640, 300, 'K.O.!', '#ff5e2b');
  return EVENT_KO;
}

function nextRound(world) {
  world.round += 1;
  world.timer = ROUND_SECONDS * 60;
  world.projectiles.length = 0;
  world.combo.count = 0;
  world.combo.timer = 0;
  world.combo.by = -1;
  world.roundWinner = -1;
  const [a, b] = world.fighters;
  resetFighter(a, START_X[0], 1);
  resetFighter(b, START_X[1], -1);
  world.phase = PHASE_INTRO;
  world.phaseT = 0;
}

function stepWorld(world, inputs) {
  world.frame += 1;
  updateEffects(world.effects);
  if (world.hitstop > 0) {
    world.hitstop -= 1;
    return 0;
  }
  const [a, b] = world.fighters;

  if (world.phase === PHASE_INTRO) {
    world.phaseT += 1;
    if (world.phaseT >= INTRO_FRAMES) {
      world.phase = PHASE_FIGHT;
      world.phaseT = 0;
      return EVENT_ROUND;
    }
    return 0;
  }

  if (world.phase === PHASE_FIGHT) {
    let events = 0;
    world.timer -= 1;
    if (world.combo.timer > 0) {
      world.combo.timer -= 1;
      if (world.combo.timer === 0) {
        world.combo.count = 0;
        world.combo.by = -1;
      }
    }
    events |= updateFighter(world, a, b, inputs[0], 0);
    events |= updateFighter(world, b, a, inputs[1], 1);
    pushApart(a, b);
    events |= resolveAttacks(world);
    if (world.phase !== PHASE_FIGHT) return events;
    events |= updateProjectiles(world);
    if (world.phase !== PHASE_FIGHT) return events;
    if (world.timer <= 0) {
      if (a.hp === b.hp) {
        events |= endRound(world, -1, 'time');
      } else {
        events |= endRound(world, a.hp > b.hp ? 0 : 1, 'time');
      }
    }
    return events;
  }

  if (world.phase === PHASE_ROUND_END) {
    world.phaseT += 1;
    // KO slow-motion: the world crawls for the first beats of the banner.
    const slow = world.phaseT < KO_SLOW_FRAMES;
    if (!slow || world.phaseT % 3 === 0) {
      slideFighter(a);
      slideFighter(b);
      applyGravity(a);
      applyGravity(b);
    }
    if (world.phaseT >= ROUND_END_FRAMES) {
      const winner = world.roundWinner < 0 ? null : world.fighters[world.roundWinner];
      if (winner && winner.roundsWon >= ROUNDS_TO_WIN) {
        world.phase = PHASE_MATCH_END;
        world.phaseT = 0;
        world.matchWinner = world.roundWinner;
        return EVENT_MATCH;
      }
      nextRound(world);
    }
    return 0;
  }

  // PHASE_MATCH_END: the winner holds the pose; embers keep drifting.
  return 0;
}

/** A small summary for playtests and screenshots: health, round, phase. */
export function debugSummary(world) {
  const [a, b] = world.fighters;
  return {
    frame: world.frame,
    phase: world.phase,
    phaseT: world.phaseT,
    round: world.round,
    timerSeconds: Math.max(0, Math.ceil(world.timer / 60)),
    p1: { hp: a.hp, x: Math.round(a.x), state: a.state, wins: a.roundsWon },
    p2: { hp: b.hp, x: Math.round(b.x), state: b.state, wins: b.roundsWon },
    combo: world.combo.count,
    projectiles: world.projectiles.length,
    hitstop: world.hitstop,
    matchWinner: world.matchWinner,
  };
}

export { MAX_HEALTH };
