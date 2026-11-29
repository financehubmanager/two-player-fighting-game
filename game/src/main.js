// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens: title,
// play, paused and match over.
//
// ?seed=N fixes the ember and autopilot pattern. ?shot=cover|title|clash|ko
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_BLOCK, EVENT_BOLT, EVENT_HIT, EVENT_JUMP, EVENT_KO, EVENT_MATCH,
  EVENT_ROUND, PHASE_MATCH_END, createWorld, debugSummary,
} from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput, emptyIntent } from './input.js';
import { createAudio } from './audio.js';
import {
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);
const audio = createAudio();

/** Playtests and screenshots read the fight through this, never the DOM. */
window.__ember = {
  summary: () => debugSummary(window.__emberWorld),
  world: null,
};

function makeWorld(worldSeed) {
  const world = createWorld(createRandom(worldSeed));
  window.__emberWorld = world;
  window.__ember.world = world;
  return world;
}

function runShot(name) {
  renderer.resize();
  const world = makeWorld(seed);
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.view);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  renderer.resize();
  const input = createInput(canvas);
  let world = makeWorld(seed);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    world = makeWorld(Math.floor(Math.random() * 4294967296));
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('Round 1. Kira versus Bram. Best of three.');
  }

  function playEvents(events) {
    if (events & EVENT_HIT) {
      audio.jab();
      if (events & EVENT_KO) audio.ko();
    }
    if (events & EVENT_BLOCK) audio.block();
    if (events & EVENT_BOLT) audio.bolt();
    if (events & EVENT_JUMP) audio.jump();
    if (events & EVENT_ROUND) {
      audio.round();
      announce(`Round ${world.round}. Fight!`);
    }
    if (events & EVENT_KO) announce(`${world.fighters[world.roundWinner]?.def.name ?? ''} takes the round.`);
    if (events & EVENT_MATCH) {
      audio.win();
      announce(`${world.fighters[world.matchWinner].def.name} wins the match.`);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startMatch();
      else if (screen === SCREEN_PAUSED) startMatch();
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE) {
      while (accumulator >= STEP) {
        world.step([emptyIntent(), emptyIntent()]);
        accumulator -= STEP;
      }
      renderer.draw(world, SCREEN_TITLE);
    } else if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        const intents = input.read();
        const events = world.step(intents);
        playEvents(events);
        accumulator -= STEP;
        if (world.phase === PHASE_MATCH_END) {
          screen = SCREEN_OVER;
          break;
        }
      }
      renderer.draw(world, SCREEN_PLAY);
    } else if (screen === SCREEN_PAUSED) {
      accumulator = 0;
      renderer.draw(world, SCREEN_PAUSED);
    } else {
      accumulator = 0;
      renderer.draw(world, SCREEN_OVER);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ember Clash. Two players, one keyboard. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
