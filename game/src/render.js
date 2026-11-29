// Everything the eye sees: the Cinder Terrace at dusk, two fighters drawn
// from vectors, the sparks of a landed blow, and the HUD. The renderer only
// reads the world — it never changes it — and every wobble it adds comes
// from the frame number, so the same frame always paints the same pixels.
import {
  FLOOR_Y, INTRO_FRAMES, MAX_HEALTH, VIEW_HEIGHT, VIEW_WIDTH,
} from './config.js';
import {
  STATE_ATTACK, STATE_BLOCK, STATE_BLOCKSTUN, STATE_HIT, STATE_JUMP,
  STATE_KO, STATE_WALK, STATE_WIN,
} from './fighters.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const CONTROLS = [
  { name: 'KIRA', color: '#ff7a2f', keys: ['A / D — move', 'W — jump', 'S — block', 'F — jab', 'G — kick', 'Q — ember bolt'] },
  { name: 'BRAM', color: '#2fa8a0', keys: ['← / → — move', '↑ — jump', '↓ — block', 'K — jab', 'L — kick', 'P — ember bolt'] },
];

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let frame = 0;

  function resize() {
    canvas.width = VIEW_WIDTH;
    canvas.height = VIEW_HEIGHT;
  }

  function limb(x1, y1, x2, y2, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function circle(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBackground(worldFrame) {
    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    sky.addColorStop(0, '#241536');
    sky.addColorStop(0.45, '#5c2440');
    sky.addColorStop(0.8, '#a03d2a');
    sky.addColorStop(1, '#e07840');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_WIDTH, FLOOR_Y + 2);
    // Low sun, half-sunk behind the ridge.
    const glow = ctx.createRadialGradient(640, 470, 10, 640, 470, 260);
    glow.addColorStop(0, 'rgba(255, 214, 140, 0.85)');
    glow.addColorStop(1, 'rgba(255, 214, 140, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(340, 170, 600, 600);
    circle(640, 478, 86, '#ffd9a0');
    circle(640, 478, 62, '#ffedb8');
    // The volcano and its lava thread, and the far ridge.
    ctx.fillStyle = '#3a1f33';
    ctx.beginPath();
    ctx.moveTo(0, FLOOR_Y);
    ctx.lineTo(180, 330);
    ctx.lineTo(300, 250);
    ctx.lineTo(420, 330);
    ctx.lineTo(560, FLOOR_Y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a1830';
    ctx.beginPath();
    ctx.moveTo(0, FLOOR_Y);
    ctx.lineTo(0, 470);
    ctx.lineTo(240, 430);
    ctx.lineTo(520, 480);
    ctx.lineTo(760, 420);
    ctx.lineTo(1020, 470);
    ctx.lineTo(1280, 440);
    ctx.lineTo(1280, FLOOR_Y);
    ctx.closePath();
    ctx.fill();
    // Lava: a glowing thread down the volcano's face.
    ctx.strokeStyle = '#ff6a1f';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(300, 252);
    ctx.lineTo(318, 320);
    ctx.lineTo(296, 400);
    ctx.lineTo(312, 470);
    ctx.stroke();
    ctx.strokeStyle = '#ffc46b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(300, 252);
    ctx.lineTo(318, 320);
    ctx.lineTo(296, 400);
    ctx.stroke();
    // The terrace floor: dark stone slabs with seams and cracks.
    const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW_HEIGHT);
    floor.addColorStop(0, '#4a382c');
    floor.addColorStop(0.12, '#3a2c22');
    floor.addColorStop(1, '#241a14');
    ctx.fillStyle = floor;
    ctx.fillRect(0, FLOOR_Y, VIEW_WIDTH, VIEW_HEIGHT - FLOOR_Y);
    ctx.fillStyle = '#6b543d';
    ctx.fillRect(0, FLOOR_Y, VIEW_WIDTH, 4);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 2;
    for (let x = 120; x < VIEW_WIDTH; x += 170) {
      ctx.beginPath();
      ctx.moveTo(x, FLOOR_Y + 4);
      ctx.lineTo(x - 24, VIEW_HEIGHT);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(420, FLOOR_Y + 30);
    ctx.lineTo(470, FLOOR_Y + 62);
    ctx.lineTo(455, FLOOR_Y + 92);
    ctx.moveTo(880, FLOOR_Y + 20);
    ctx.lineTo(930, FLOOR_Y + 55);
    ctx.stroke();
    drawTorch(96, worldFrame);
    drawTorch(1184, worldFrame);
  }

  function drawTorch(x, worldFrame) {
    const flicker = Math.sin(worldFrame * 0.22 + x) * 3;
    ctx.fillStyle = '#2c2118';
    ctx.fillRect(x - 4, FLOOR_Y - 74, 8, 74);
    circle(x, FLOOR_Y - 78, 9, '#7a5a34');
    const flame = ctx.createRadialGradient(x, FLOOR_Y - 96, 2, x, FLOOR_Y - 96, 26);
    flame.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    flame.addColorStop(0.5, 'rgba(255, 120, 30, 0.75)');
    flame.addColorStop(1, 'rgba(255, 80, 20, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.ellipse(x + flicker, FLOOR_Y - 98, 13, 22 + flicker, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawFighter(fighter, worldFrame) {
    const def = fighter.def;
    const H = def.height;
    const W = def.width;
    const isKira = def.id === 'kira';
    ctx.save();
    ctx.translate(fighter.x, fighter.y);
    ctx.scale(fighter.facing, 1);
    const t = worldFrame;

    if (fighter.state === STATE_KO) {
      drawLying(fighter, def, H, W);
      ctx.restore();
      return;
    }

    // Pose numbers: how far the strike has extended, how deep the crouch.
    let extend = 0;
    let crouch = 0;
    let lean = 0;
    if (fighter.state === STATE_ATTACK && fighter.move) {
      const move = { jab: [4, 3, 8], kick: [9, 4, 16], airKick: [2, 6, 10], bolt: [12, 1, 18] }[fighter.move];
      const [startup, active, recovery] = move;
      if (fighter.moveT < startup) extend = (fighter.moveT / startup) * 0.35;
      else if (fighter.moveT < startup + active) extend = 1;
      else extend = Math.max(0.25, 1 - ((fighter.moveT - startup - active) / recovery) * 0.7);
      lean = fighter.move === 'kick' || fighter.move === 'airKick' ? -0.1 : 0.06;
    }
    if (fighter.state === STATE_BLOCK || fighter.state === STATE_BLOCKSTUN) crouch = 0.12;
    if (fighter.state === STATE_HIT) lean = -0.22;
    if (fighter.state === STATE_WIN) lean = 0.08;

    const hipY = -H * (0.52 - crouch);
    const shoulderY = -H * (0.82 - crouch);
    const shoulderX = lean * H;
    const headX = shoulderX + lean * H * 0.5;
    const headY = -H * (0.93 - crouch);
    const bob = fighter.state === STATE_WALK ? 0 : Math.sin(t * 0.09 + fighter.x) * 1.5;

    // Tail (Kira) and scarf trail behind the body.
    if (isKira) {
      const wag = Math.sin(t * 0.11 + fighter.x * 0.01) * 8;
      ctx.strokeStyle = def.dark;
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-W * 0.2, hipY + 6);
      ctx.quadraticCurveTo(-W * 0.75, hipY - 6 + wag, -W * 0.95, hipY - 34 + wag);
      ctx.stroke();
      ctx.strokeStyle = def.accent;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-W * 0.85, hipY - 26 + wag);
      ctx.lineTo(-W * 0.95, hipY - 34 + wag);
      ctx.stroke();
    }

    // Legs.
    const legW = isKira ? 9 : 13;
    if (fighter.state === STATE_JUMP || (fighter.state === STATE_ATTACK && !fighter.onGround)) {
      // Tucked in the air.
      limb(-W * 0.08, hipY, W * 0.18, -H * 0.2, def.dark, legW);
      limb(W * 0.18, -H * 0.2, W * 0.34, -H * 0.3, def.dark, legW);
      limb(-W * 0.08, hipY, -W * 0.3, -H * 0.16, def.dark, legW);
      limb(-W * 0.3, -H * 0.16, -W * 0.42, -H * 0.28, def.dark, legW);
    } else if (fighter.state === STATE_ATTACK && (fighter.move === 'kick' || fighter.move === 'airKick')) {
      // Standing leg plants; the other leg snaps out to full reach.
      limb(-W * 0.05, hipY, -W * 0.12, 0, def.dark, legW);
      const kickReach = W * (0.55 + extend * 0.85);
      const kickLift = -H * (0.42 + extend * 0.06);
      const kneeX = kickReach * 0.55;
      const kneeY = hipY + (kickLift - hipY) * 0.45 - 6;
      limb(-W * 0.05, hipY, kneeX, kneeY, def.color, legW + 2);
      limb(kneeX, kneeY, kickReach, kickLift, def.color, legW);
      circle(kickReach, kickLift, 7, def.dark);
    } else if (fighter.state === STATE_WALK) {
      const swing = Math.sin(fighter.walkPhase) * W * 0.3;
      limb(-W * 0.05, hipY, swing * 0.5, -H * 0.26, def.dark, legW);
      limb(swing * 0.5, -H * 0.26, W * 0.22 + swing, 0, def.dark, legW);
      limb(-W * 0.05, hipY, -swing * 0.5, -H * 0.26, def.dark, legW);
      limb(-swing * 0.5, -H * 0.26, -W * 0.22 - swing, 0, def.dark, legW);
    } else {
      // Idle, block, hit, win: feet planted, knees soft.
      limb(-W * 0.05, hipY, W * 0.12, -H * 0.26, def.dark, legW);
      limb(W * 0.12, -H * 0.26, W * 0.3, 0, def.dark, legW);
      limb(-W * 0.05, hipY, -W * 0.14, -H * 0.26, def.dark, legW);
      limb(-W * 0.14, -H * 0.26, -W * 0.3, 0, def.dark, legW);
    }

    // Torso: a tapered wrap from hip to shoulders.
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(-W * 0.34, hipY + 4);
    ctx.quadraticCurveTo(-W * 0.4, (hipY + shoulderY) / 2, shoulderX - W * 0.3, shoulderY);
    ctx.lineTo(shoulderX + W * 0.34, shoulderY);
    ctx.quadraticCurveTo(W * 0.42, (hipY + shoulderY) / 2, W * 0.34, hipY + 4);
    ctx.closePath();
    ctx.fill();
    // Belt and chest line.
    ctx.fillStyle = def.dark;
    ctx.fillRect(-W * 0.34, hipY - 2, W * 0.68, 6);
    if (!isKira) {
      circle(shoulderX - W * 0.18, shoulderY + 4, 12, def.dark);
      circle(shoulderX + W * 0.2, shoulderY + 4, 12, def.dark);
    }

    // Arms.
    const armW = isKira ? 8 : 11;
    if (fighter.state === STATE_ATTACK && fighter.move === 'jab') {
      const reach = W * (0.3 + extend * 0.85);
      limb(shoulderX + W * 0.1, shoulderY + 6, shoulderX + reach * 0.6, shoulderY - H * 0.06, def.color, armW);
      limb(shoulderX + reach * 0.6, shoulderY - H * 0.06, shoulderX + reach, shoulderY - H * 0.08, def.color, armW);
      circle(shoulderX + reach, shoulderY - H * 0.08, 7, def.dark);
      limb(shoulderX - W * 0.1, shoulderY + 6, shoulderX - W * 0.3, shoulderY + H * 0.14, def.dark, armW);
    } else if (fighter.state === STATE_ATTACK && fighter.move === 'bolt') {
      const reach = W * (0.25 + extend * 0.6);
      limb(shoulderX + W * 0.1, shoulderY + 6, shoulderX + reach, shoulderY - H * 0.1, def.color, armW);
      limb(shoulderX - W * 0.1, shoulderY + 6, shoulderX - W * 0.28, shoulderY + H * 0.12, def.dark, armW);
      if (extend > 0.6) circle(shoulderX + reach + 8, shoulderY - H * 0.1, 10 + extend * 4, def.boltColor);
    } else if (fighter.state === STATE_BLOCK || fighter.state === STATE_BLOCKSTUN) {
      limb(shoulderX + W * 0.12, shoulderY + 6, shoulderX + W * 0.42, shoulderY - H * 0.05, def.color, armW);
      limb(shoulderX + W * 0.42, shoulderY - H * 0.05, shoulderX + W * 0.4, shoulderY - H * 0.22, def.color, armW);
      limb(shoulderX - W * 0.12, shoulderY + 6, shoulderX + W * 0.34, shoulderY - H * 0.02, def.dark, armW);
      limb(shoulderX + W * 0.34, shoulderY - H * 0.02, shoulderX + W * 0.32, shoulderY - H * 0.18, def.dark, armW);
    } else if (fighter.state === STATE_WIN) {
      limb(shoulderX + W * 0.1, shoulderY + 6, shoulderX + W * 0.3, -H * 1.08, def.color, armW);
      circle(shoulderX + W * 0.3, -H * 1.1, 7, def.dark);
      limb(shoulderX - W * 0.1, shoulderY + 6, shoulderX - W * 0.3, shoulderY + H * 0.14, def.dark, armW);
    } else if (fighter.state === STATE_HIT) {
      limb(shoulderX + W * 0.1, shoulderY + 6, shoulderX + W * 0.34, shoulderY - H * 0.16, def.color, armW);
      limb(shoulderX - W * 0.1, shoulderY + 6, shoulderX - W * 0.3, shoulderY - H * 0.14, def.dark, armW);
    } else {
      // Idle / walk / jump guard.
      const swing = fighter.state === STATE_WALK ? Math.sin(fighter.walkPhase) * 6 : Math.sin(t * 0.09) * 2;
      limb(shoulderX + W * 0.12, shoulderY + 6, shoulderX + W * 0.26 + swing, shoulderY + H * 0.16, def.color, armW);
      limb(shoulderX - W * 0.12, shoulderY + 6, shoulderX - W * 0.26 - swing, shoulderY + H * 0.16, def.dark, armW);
    }

    // Head.
    circle(headX, headY + bob * 0.3, H * 0.1, def.color);
    if (isKira) {
      // Fox ears.
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.moveTo(headX - H * 0.07, headY - H * 0.07);
      ctx.lineTo(headX - H * 0.11, headY - H * 0.19);
      ctx.lineTo(headX - H * 0.01, headY - H * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(headX + H * 0.02, headY - H * 0.09);
      ctx.lineTo(headX + H * 0.08, headY - H * 0.19);
      ctx.lineTo(headX + H * 0.1, headY - H * 0.07);
      ctx.closePath();
      ctx.fill();
      // Scarf.
      ctx.strokeStyle = def.accent;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(headX - H * 0.06, shoulderY + 4);
      ctx.quadraticCurveTo(headX - H * 0.16, shoulderY + 12, headX - H * 0.2 - Math.sin(t * 0.13) * 4, shoulderY + 22);
      ctx.stroke();
    } else {
      // Ox horns.
      ctx.strokeStyle = '#ffe9a8';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(headX - H * 0.06, headY - H * 0.06);
      ctx.quadraticCurveTo(headX - H * 0.16, headY - H * 0.18, headX - H * 0.12, headY - H * 0.24);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(headX + H * 0.07, headY - H * 0.06);
      ctx.quadraticCurveTo(headX + H * 0.17, headY - H * 0.18, headX + H * 0.13, headY - H * 0.24);
      ctx.stroke();
    }
    // Eye: a bright dot looking toward the foe; an X when hit hard.
    const eyeX = headX + H * 0.045;
    const eyeY = headY - H * 0.015 + bob * 0.3;
    if (fighter.state === STATE_HIT && fighter.stateT < 4) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(eyeX - 4, eyeY - 4);
      ctx.lineTo(eyeX + 4, eyeY + 4);
      ctx.moveTo(eyeX + 4, eyeY - 4);
      ctx.lineTo(eyeX - 4, eyeY + 4);
      ctx.stroke();
    } else {
      circle(eyeX, eyeY, 3, '#fff');
      circle(eyeX + 1, eyeY, 1.5, '#1a1a1a');
    }
    // Hit flash: white over the body for the first frames of a blow.
    if (fighter.state === STATE_HIT && fighter.stateT < 4) {
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.ellipse(0, -H * 0.5, W * 0.5, H * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  /** A knocked-out fighter lies flat on the terrace, eyes crossed out. */
  function drawLying(fighter, def, H, W) {
    const dir = fighter.facing;
    const bodyY = -H * 0.16;
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.ellipse(-W * 0.1, bodyY, W * 0.85, H * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    limb(-W * 0.85, bodyY, -W * 1.15, bodyY - H * 0.1, def.color, 12);
    circle(-W * 1.15, bodyY - H * 0.1, H * 0.1, def.color);
    // X eyes.
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.5;
    const ex = -W * 1.15 + dir * H * 0.04;
    const ey = bodyY - H * 0.12;
    ctx.beginPath();
    ctx.moveTo(ex - 4, ey - 4);
    ctx.lineTo(ex + 4, ey + 4);
    ctx.moveTo(ex + 4, ey - 4);
    ctx.lineTo(ex - 4, ey + 4);
    ctx.stroke();
    // Legs stretched out, one bent.
    limb(W * 0.6, bodyY, W * 1.15, -6, def.dark, 10);
    limb(W * 0.6, bodyY, W * 0.95, -H * 0.16, def.dark, 10);
    limb(W * 0.95, -H * 0.16, W * 1.2, -4, def.dark, 10);
    if (def.id === 'kira') {
      ctx.strokeStyle = def.dark;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(W * 0.7, bodyY - 4);
      ctx.quadraticCurveTo(W * 1.0, bodyY - H * 0.22, W * 1.15, bodyY - H * 0.3);
      ctx.stroke();
    }
  }

  function drawProjectiles(world) {
    for (const bolt of world.projectiles) {
      const glow = ctx.createRadialGradient(bolt.x, bolt.y, 2, bolt.x, bolt.y, 26);
      glow.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      glow.addColorStop(0.35, bolt.color);
      glow.addColorStop(1, 'rgba(255, 120, 30, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(bolt.x, bolt.y, 26, 0, Math.PI * 2);
      ctx.fill();
      circle(bolt.x, bolt.y, 9, '#fff');
    }
  }

  function drawParticles(effects) {
    for (const ember of effects.embers) {
      ctx.globalAlpha = 0.75;
      circle(ember.x, ember.y, ember.size, ember.color);
    }
    ctx.globalAlpha = 1;
    for (const p of effects.particles) {
      const fade = 1 - p.age / p.life;
      ctx.globalAlpha = fade;
      if (p.kind === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
        ctx.stroke();
      } else {
        circle(p.x, p.y, p.size * (0.6 + fade * 0.6), p.color);
      }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const text of effects.texts) {
      const fade = text.age < 40 ? 1 : 1 - (text.age - 40) / 15;
      ctx.globalAlpha = Math.max(0, fade);
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.fillStyle = text.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 5;
      ctx.strokeText(text.text, text.x, text.y);
      ctx.fillText(text.text, text.x, text.y);
    }
    ctx.globalAlpha = 1;
  }

  function healthBar(x, y, w, fighter, alignRight) {
    const frac = Math.max(0, fighter.hp / MAX_HEALTH);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(x - 2, y - 2, w + 4, 30);
    ctx.fillStyle = '#3d1512';
    ctx.fillRect(x, y, w, 26);
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, fighter.def.color);
    grad.addColorStop(1, fighter.def.accent);
    ctx.fillStyle = grad;
    const filled = w * frac;
    if (alignRight) ctx.fillRect(x + w - filled, y, filled, 26);
    else ctx.fillRect(x, y, filled, 26);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = alignRight ? 'right' : 'left';
    ctx.fillText(`${fighter.def.name} — ${fighter.def.title}`, alignRight ? x + w : x, y + 44);
    // Round pips.
    for (let i = 0; i < 2; i += 1) {
      const px = alignRight ? x + w - 14 - i * 26 : x + 14 + i * 26;
      ctx.fillStyle = i < fighter.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(px, y + 58, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Ember bolt readiness: a small ember that fills as the cooldown runs out.
    const ready = 1 - fighter.boltTimer / fighter.def.boltCooldown;
    const bx = alignRight ? x + w - 130 : x + 110;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(bx, y + 50, 110, 8);
    ctx.fillStyle = fighter.def.boltColor;
    ctx.fillRect(bx, y + 50, 110 * ready, 8);
    ctx.fillStyle = '#fff';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('BOLT', bx, y + 74);
  }

  function drawHud(world) {
    const [a, b] = world.fighters;
    healthBar(40, 26, 500, a, false);
    healthBar(740, 26, 500, b, true);
    circle(640, 44, 32, 'rgba(0, 0, 0, 0.6)');
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(640, 44, 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(world.timer / 60))), 640, 56);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(`ROUND ${world.round}`, 640, 96);
  }

  function banner(text, sub, color) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 92px system-ui, sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.lineWidth = 10;
    ctx.strokeText(text, 640, 330);
    ctx.fillStyle = color;
    ctx.fillText(text, 640, 330);
    if (sub) {
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.strokeStyle = 'rgba(0,0,0,0.75)';
      ctx.lineWidth = 6;
      ctx.strokeText(sub, 640, 380);
      ctx.fillStyle = '#fff';
      ctx.fillText(sub, 640, 380);
    }
  }

  function drawTitle(world) {
    ctx.fillStyle = 'rgba(20, 8, 20, 0.45)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    ctx.font = 'bold 96px system-ui, sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.lineWidth = 12;
    ctx.strokeText('EMBER CLASH', 640, 190);
    const titleGrad = ctx.createLinearGradient(0, 110, 0, 195);
    titleGrad.addColorStop(0, '#ffd166');
    titleGrad.addColorStop(1, '#ff5e2b');
    ctx.fillStyle = titleGrad;
    ctx.fillText('EMBER CLASH', 640, 190);
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('Two fighters. One terrace. Best of three.', 640, 232);
    for (let i = 0; i < 2; i += 1) {
      const card = CONTROLS[i];
      const x = i === 0 ? 240 : 700;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(x, 280, 340, 210);
      ctx.strokeStyle = card.color;
      ctx.lineWidth = 3;
      ctx.strokeRect(x, 280, 340, 210);
      ctx.fillStyle = card.color;
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(card.name, x + 20, 322);
      ctx.fillStyle = '#fff';
      ctx.font = '17px system-ui, sans-serif';
      card.keys.forEach((line, j) => ctx.fillText(line, x + 20, 352 + j * 26));
    }
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    const blink = Math.sin(world.frame * 0.08) > -0.2;
    if (blink) ctx.fillText('Press SPACE or click to start', 640, 560);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('Kira the Ember Fox vs Bram the Stone Ox — Cinder Terrace, dusk', 640, 596);
  }

  function draw(world, screen, view) {
    frame = world.frame;
    ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    const shake = world.effects.shake;
    const sx = shake > 0 ? Math.sin(frame * 1.7) * shake : 0;
    const sy = shake > 0 ? Math.cos(frame * 2.3) * shake : 0;
    ctx.save();
    ctx.translate(sx, sy);
    // Optional shot framing: zoom the world layer (stage, fighters, sparks)
    // toward a focal point. The HUD is painted after the restore, so it
    // stays full-frame. Only screenshot scenes pass a view; live play never
    // zooms, so gameplay framing is untouched.
    if (view && view.zoom && view.zoom !== 1) {
      ctx.translate(view.cx, view.cy);
      ctx.scale(view.zoom, view.zoom);
      ctx.translate(-view.cx, -view.cy);
    }
    drawBackground(frame);
    drawProjectiles(world);
    for (const fighter of world.fighters) drawFighter(fighter, frame);
    drawParticles(world.effects);
    ctx.restore();

    if (screen === SCREEN_TITLE) {
      drawTitle(world);
      return;
    }
    drawHud(world);
    if (world.phase === PHASE_INTRO) {
      if (world.phaseT < 62) banner(`ROUND ${world.round}`, null, '#ffd166');
      else banner('FIGHT!', null, '#ff5e2b');
    } else if (world.phase === PHASE_ROUND_END) {
      if (world.phaseT < 62) banner('K.O.!', null, '#ff5e2b');
      else if (world.roundWinner >= 0) {
        const winner = world.fighters[world.roundWinner];
        banner(`${winner.def.name} TAKES THE ROUND`, `${winner.def.name} ${winner.roundsWon} — ${world.fighters[1 - world.roundWinner].def.name} ${world.fighters[1 - world.roundWinner].roundsWon}`, '#ffd166');
      } else {
        banner('DRAW', 'No round awarded', '#fff');
      }
    } else if (world.phase === PHASE_MATCH_END) {
      const winner = world.fighters[world.matchWinner];
      banner(`${winner.def.name} WINS`, `${winner.def.name} takes the match ${winner.roundsWon} — ${world.fighters[1 - world.matchWinner].roundsWon}`, '#ffd166');
      ctx.textAlign = 'center';
      ctx.font = 'bold 22px system-ui, sans-serif';
      if (Math.sin(world.frame * 0.08) > -0.2) {
        // The line sits over the low sun, so it gets a dark pill behind it
        // plus a thick outline — white on bright orange was washing out.
        const label = 'Press SPACE for a rematch';
        const w = ctx.measureText(label).width;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.fillRect(640 - w / 2 - 16, 440 - 28, w + 32, 40);
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.lineWidth = 5;
        ctx.strokeText(label, 640, 440);
        ctx.fillStyle = '#fff';
        ctx.fillText(label, 640, 440);
      }
    } else if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(10, 5, 10, 0.6)';
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
      banner('PAUSED', 'ESC to resume — SPACE to restart the match', '#fff');
    }
  }

  return { draw, resize };
}
