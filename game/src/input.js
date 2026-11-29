// Keyboard for two players on one keyboard, plus mouse and the confirm and
// pause actions. A press is an edge: the world sees `jabPressed` true for
// exactly the frame the key went down, while `blockHeld` stays true as long
// as the key is down. The buffer in world.js forgives a press a few frames
// early; this file only has to report it cleanly.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const PLAYER_KEYS = [
  {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    jab: 'KeyF', kick: 'KeyG', bolt: 'KeyQ',
  },
  {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    jab: 'KeyK', kick: 'KeyL', bolt: 'KeyP',
  },
];

const CONFIRM_KEYS = new Set(['Space', 'Enter']);
const PAUSE_KEYS = new Set(['Escape']);

/** Fresh per-player intent: held movement, held block, pressed attacks. */
export function emptyIntent() {
  return {
    move: 0, jumpPressed: false, blockHeld: false,
    jabPressed: false, kickPressed: false, boltPressed: false,
  };
}

/**
 * Attach the listeners. `read()` returns both players' intents for this
 * frame and clears the pressed edges; `takeActions()` returns the confirm
 * and pause edges the same way. Arrow keys and Space never scroll the page.
 */
export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let actions = 0;

  function onKeyDown(event) {
    const code = event.code;
    if (code.startsWith('Arrow') || code === 'Space') event.preventDefault();
    if (event.repeat) return;
    if (!held.has(code)) pressed.add(code);
    held.add(code);
    if (CONFIRM_KEYS.has(code)) actions |= ACTION_CONFIRM;
    if (PAUSE_KEYS.has(code)) actions |= ACTION_PAUSE;
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerDown() {
    actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  function playerIntent(index) {
    const keys = PLAYER_KEYS[index];
    const intent = emptyIntent();
    const left = held.has(keys.left);
    const right = held.has(keys.right);
    intent.move = (right ? 1 : 0) - (left ? 1 : 0);
    intent.jumpPressed = pressed.has(keys.jump);
    intent.blockHeld = held.has(keys.block);
    intent.jabPressed = pressed.has(keys.jab);
    intent.kickPressed = pressed.has(keys.kick);
    intent.boltPressed = pressed.has(keys.bolt);
    return intent;
  }

  return {
    /** Both intents, and the pressed edges are spent. */
    read() {
      const intents = [playerIntent(0), playerIntent(1)];
      pressed.clear();
      return intents;
    },
    /** Confirm/pause edges since the last call. */
    takeActions() {
      const value = actions;
      actions = 0;
      return value;
    },
    /** For scripted scenes and tests: press a key as if a player hit it. */
    inject(code) {
      if (!held.has(code)) pressed.add(code);
      held.add(code);
      if (CONFIRM_KEYS.has(code)) actions |= ACTION_CONFIRM;
      if (PAUSE_KEYS.has(code)) actions |= ACTION_PAUSE;
    },
    release(code) {
      held.delete(code);
    },
  };
}
