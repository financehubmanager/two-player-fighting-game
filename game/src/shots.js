// Screenshot scenes for ?shot=cover|title|clash|ko. Each one plays the real
// rules forward from a fresh world, steered by a small deterministic
// autopilot, and stops on the first frame that shows what the screenshot
// has to show — so the picture is what a short game really looks like, and
// the same seed always gives the same frame.
import { MAX_HEALTH, MOVES } from './config.js';
import { STATE_ATTACK } from './fighters.js';
import { PHASE_FIGHT, PHASE_MATCH_END, createWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { emptyIntent } from './input.js';

const IDLE = [emptyIntent(), emptyIntent()];

/**
 * One fighter's autopilot: walk into range, throw the right move for the
 * distance, block sometimes when the foe winds up, and now and then jump in
 * with an air kick or toss a bolt from far away. `bias` turns the aggression
 * up (Bram in the KO scene) or down (Kira, who walks into trouble there).
 * A bolt is thrown only while the gap is between `boltMin` and `boltMax`;
 * the clash scene narrows that band to close range so the bolt crosses a
 * near fight instead of an empty terrace.
 */
function autopilot(world, index, bias, boltMin = 330, boltMax = Infinity) {
  const fighter = world.fighters[index];
  const foe = world.fighters[1 - index];
  const rng = world.random;
  const intent = emptyIntent();
  const gap = foe.x - fighter.x;
  const distance = Math.abs(gap);
  const toward = gap >= 0 ? 1 : -1;
  const foeAttacking = foe.state === STATE_ATTACK && foe.moveT < (MOVES[foe.move]?.startup ?? 0) + (MOVES[foe.move]?.active ?? 0);

  if (!fighter.onGround) {
    if (distance < 140 && rng() < 0.4) intent.kickPressed = true;
    intent.move = toward;
    return intent;
  }
  if (foeAttacking && rng() < bias.block) {
    intent.blockHeld = true;
    return intent;
  }
  if (distance > boltMin && distance < boltMax && fighter.boltTimer <= 0 && rng() < bias.bolt) {
    intent.boltPressed = true;
    return intent;
  }
  if (distance > 150) {
    intent.move = toward;
    if (rng() < bias.jump) intent.jumpPressed = true;
    return intent;
  }
  if (distance <= 132 && rng() < bias.kick) {
    intent.kickPressed = true;
    return intent;
  }
  if (distance <= 92 && rng() < bias.jab) {
    intent.jabPressed = true;
    return intent;
  }
  intent.move = toward;
  return intent;
}

const BALANCED = { block: 0.22, bolt: 0.05, jump: 0.012, kick: 0.5, jab: 0.55 };
const AGGRESSIVE = { block: 0.3, bolt: 0.07, jump: 0.02, kick: 0.75, jab: 0.7 };
const PASSIVE = { block: 0.05, bolt: 0.02, jump: 0.004, kick: 0.3, jab: 0.3 };

function stepFight(world, biases, frames) {
  for (let i = 0; i < frames; i += 1) {
    world.step([autopilot(world, 0, biases[0]), autopilot(world, 1, biases[1])]);
  }
}

/**
 * Stage `name` on a fresh world and say which screen to paint over it.
 * cover: Bram's kick lands on Kira mid-combo, frozen in hitstop.
 * title: both fighters idle on the terrace under the title card.
 * clash: a jump kick in the air while an ember bolt crosses the frame.
 * ko: Bram has won the match; the winner banner is up.
 */
export function stageShot(name, world) {
  if (name === 'title') {
    for (let i = 0; i < 150; i += 1) world.step(IDLE);
    // Step aside so the control cards do not hide the fighters.
    world.fighters[0].x = 150;
    world.fighters[0].facing = 1;
    world.fighters[1].x = 1130;
    world.fighters[1].facing = -1;
    return { screen: SCREEN_TITLE };
  }

  if (name === 'cover') {
    for (let i = 0; i < 60 * 50; i += 1) {
      world.step([autopilot(world, 0, BALANCED), autopilot(world, 1, BALANCED)]);
      const combo = world.combo;
      if (world.phase === PHASE_FIGHT && world.hitstop > 0 && combo.count >= 2 && combo.by === 1) {
        // Tight framing on the contact: the camera zooms to the midpoint
        // between the fighters so they fill the frame instead of standing
        // small under an empty dusk sky. HUD is drawn outside the zoom.
        const [a, b] = world.fighters;
        return {
          screen: SCREEN_PLAY,
          view: { zoom: 1.45, cx: (a.x + b.x) / 2, cy: 500 },
        };
      }
    }
    // Fallback: any two-hit combo, whoever threw it.
    for (let i = 0; i < 60 * 20; i += 1) {
      world.step([autopilot(world, 0, BALANCED), autopilot(world, 1, BALANCED)]);
      if (world.phase === PHASE_FIGHT && world.hitstop > 0 && world.combo.count >= 2) {
        const [a, b] = world.fighters;
        return {
          screen: SCREEN_PLAY,
          view: { zoom: 1.45, cx: (a.x + b.x) / 2, cy: 500 },
        };
      }
    }
    return { screen: SCREEN_PLAY };
  }

  if (name === 'clash') {
    const clashBias = { ...BALANCED, bolt: 0.22, jump: 0.06 };
    // The clash autopilot throws bolts from close range (gap 140–260 px):
    // a bolt lobbed from across the terrace is already spent by the time
    // the fighters meet, so with the long range the bolt and the close
    // fight never shared a frame. In this band the bolt is thrown only
    // after the fighters have already met and traded blows.
    const stepClash = () => world.step([
      autopilot(world, 0, clashBias, 140, 260),
      autopilot(world, 1, clashBias, 140, 260),
    ]);
    // A real clash, not the opening seconds: a bolt is in the air AND the
    // fighters are already close (or the bolt is about to land) AND damage
    // has visibly been dealt, so the frame reads mid-fight — HP chipped,
    // timer already running down — instead of two fresh fighters far apart.
    // The bolt must still be flying when the frame is frozen: if it lands
    // during the short advance, that frame is skipped and the search goes
    // on, so the picture always shows the bolt crossing, not its aftermath.
    const clashFrame = () => {
      const [a, b] = world.fighters;
      const distance = Math.abs(a.x - b.x);
      const damageVisible = a.hp < MAX_HEALTH || b.hp < MAX_HEALTH;
      const boltClose = world.projectiles.some((bolt) => {
        const target = world.fighters[1 - bolt.owner];
        return Math.abs(bolt.x - target.x) < 130;
      });
      return world.phase === PHASE_FIGHT && world.projectiles.length > 0
        && damageVisible && (boltClose || distance < 200);
    };
    for (let i = 0; i < 60 * 50; i += 1) {
      stepClash();
      if (clashFrame()) {
        // Let the bolt travel a couple of frames so it reads mid-flight,
        // not at the hand — but only keep the frame if it is still live.
        for (let j = 0; j < 2; j += 1) {
          stepClash();
          if (world.projectiles.length === 0) break;
        }
        if (world.projectiles.length > 0) return { screen: SCREEN_PLAY };
      }
    }
    // Fallback: the old predicate (bolt + someone airborne), but only once
    // damage has been dealt, so it can no longer pass for a fresh round.
    for (let i = 0; i < 60 * 20; i += 1) {
      stepClash();
      const [a, b] = world.fighters;
      const airborne = (f) => !f.onGround;
      const damageVisible = a.hp < MAX_HEALTH || b.hp < MAX_HEALTH;
      if (world.phase === PHASE_FIGHT && world.projectiles.length > 0
        && damageVisible && (airborne(a) || airborne(b))) {
        for (let j = 0; j < 18; j += 1) {
          stepClash();
          if (world.projectiles.length === 0) break;
        }
        return { screen: SCREEN_PLAY };
      }
    }
    for (let i = 0; i < 60 * 20; i += 1) {
      stepClash();
      const [a, b] = world.fighters;
      const damageVisible = a.hp < MAX_HEALTH || b.hp < MAX_HEALTH;
      if (world.phase === PHASE_FIGHT && world.projectiles.length > 0 && damageVisible) {
        return { screen: SCREEN_PLAY };
      }
    }
    for (let i = 0; i < 60 * 20; i += 1) {
      stepClash();
      if (world.phase === PHASE_FIGHT && world.projectiles.length > 0) {
        return { screen: SCREEN_PLAY };
      }
    }
    return { screen: SCREEN_PLAY };
  }

  if (name === 'ko') {
    for (let i = 0; i < 60 * 60 * 4; i += 1) {
      world.step([autopilot(world, 0, PASSIVE), autopilot(world, 1, AGGRESSIVE)]);
      if (world.phase === PHASE_MATCH_END) {
        for (let j = 0; j < 30; j += 1) world.step(IDLE);
        return { screen: SCREEN_OVER };
      }
    }
    return { screen: SCREEN_OVER };
  }

  return { screen: SCREEN_TITLE };
}

export { createWorld };
