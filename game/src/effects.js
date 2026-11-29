// Particles and floating text. Everything here is cosmetic: it never
// changes the fight, and it all runs off the world's seeded generator so a
// screenshot scene paints the same sparks every time.
import { FLOOR_Y, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { randomInt } from './random.js';

/** A fresh effects bag: sparks, dust, embers and floating text. */
export function createEffects(random) {
  return {
    random,
    particles: [],
    texts: [],
    embers: [],
    shake: 0,
    emberTimer: 0,
  };
}

function addParticle(effects, particle) {
  if (effects.particles.length > 220) effects.particles.shift();
  effects.particles.push(particle);
}

/** A burst of bright shards where a blow lands. */
export function spawnHitSpark(effects, x, y, color, heavy) {
  const count = heavy ? 16 : 10;
  for (let i = 0; i < count; i += 1) {
    const angle = effects.random() * Math.PI * 2;
    const speed = 120 + effects.random() * (heavy ? 420 : 260);
    addParticle(effects, {
      kind: 'spark',
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 14 + Math.floor(effects.random() * 10),
      age: 0,
      size: 2 + effects.random() * 3,
      color,
    });
  }
}

/** A small blue arc-burst where a block turns a blow aside. */
export function spawnBlockSpark(effects, x, y) {
  for (let i = 0; i < 8; i += 1) {
    const angle = -Math.PI / 2 + (effects.random() - 0.5) * 1.8;
    const speed = 140 + effects.random() * 160;
    addParticle(effects, {
      kind: 'spark',
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 10 + Math.floor(effects.random() * 6),
      age: 0,
      size: 2 + effects.random() * 2,
      color: '#7fd4ff',
    });
  }
}

/** A puff of terrace dust at a fighter's feet. */
export function spawnDust(effects, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    addParticle(effects, {
      kind: 'dust',
      x: x + (effects.random() - 0.5) * 36,
      y: y - effects.random() * 6,
      vx: (effects.random() - 0.5) * 90,
      vy: -20 - effects.random() * 50,
      life: 18 + Math.floor(effects.random() * 10),
      age: 0,
      size: 3 + effects.random() * 4,
      color: '#8a6f5c',
    });
  }
}

/** A short-lived label that rises and fades, such as "3 HITS". */
export function spawnText(effects, x, y, text, color) {
  effects.texts.push({
    x, y, text, color, life: 55, age: 0,
  });
}

/** A screen shake of `power` pixels, decaying on its own. */
export function addShake(effects, power) {
  effects.shake = Math.max(effects.shake, power);
}

/** Advance every particle and text one frame; drift fresh embers in. */
export function updateEffects(effects) {
  const { random } = effects;
  effects.emberTimer += 1;
  if (effects.emberTimer >= 5 && effects.embers.length < 46) {
    effects.emberTimer = 0;
    effects.embers.push({
      x: random() * VIEW_WIDTH,
      y: VIEW_HEIGHT + 6,
      vy: -(18 + random() * 42),
      vx: (random() - 0.5) * 22,
      size: 1 + random() * 2.4,
      drift: random() * Math.PI * 2,
      color: random() < 0.75 ? '#ffb347' : '#ff5e2b',
    });
  }
  for (let i = effects.embers.length - 1; i >= 0; i -= 1) {
    const ember = effects.embers[i];
    ember.drift += 0.03;
    ember.y += ember.vy / 60;
    ember.x += (ember.vx + Math.sin(ember.drift) * 14) / 60;
    if (ember.y < -10 || ember.x < -10 || ember.x > VIEW_WIDTH + 10) effects.embers.splice(i, 1);
  }
  for (let i = effects.particles.length - 1; i >= 0; i -= 1) {
    const p = effects.particles[i];
    p.age += 1;
    p.x += p.vx / 60;
    p.y += p.vy / 60;
    p.vy += (p.kind === 'dust' ? -30 : 520) / 60;
    if (p.age >= p.life || p.y > FLOOR_Y + 4) effects.particles.splice(i, 1);
  }
  for (let i = effects.texts.length - 1; i >= 0; i -= 1) {
    const t = effects.texts[i];
    t.age += 1;
    t.y -= 0.7;
    if (t.age >= t.life) effects.texts.splice(i, 1);
  }
  if (effects.shake > 0) effects.shake = Math.max(0, effects.shake - 0.9);
}
