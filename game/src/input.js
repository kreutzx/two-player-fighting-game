// Ember Clash — keyboard input. Player 1 fights on A/D/W/S + F/G/H, player 2 on
// the arrow keys + J/K/L. The state is edge-triggered for attacks (a press fires
// once) and level-triggered for movement and block. Mouse click starts the match
// from the title screen and dismisses the end screens.
export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  jab: 'KeyF',
  heavy: 'KeyG',
  special: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  jab: 'KeyJ',
  heavy: 'KeyK',
  special: 'KeyL',
};

/** A blank per-player input snapshot: held directions plus pressed attack edges. */
export function blankInput() {
  return {
    left: false,
    right: false,
    jump: false,
    block: false,
    jab: false,
    heavy: false,
    special: false,
    jabPressed: false,
    heavyPressed: false,
    specialPressed: false,
    jumpPressed: false,
    leftPressed: false,
    rightPressed: false,
    mode1: false,
    mode2: false,
    mode3: false,
  };
}

/** Keyboard tracker: attach once, then read a fresh snapshot every step. */
export function createKeyboard() {
  const held = new Set();
  const pressed = new Set();
  const onDown = (event) => {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
  };
  const onUp = (event) => held.delete(event.code);
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  window.addEventListener('blur', () => held.clear());

  function read(mapping, withModes) {
    const snap = blankInput();
    snap.left = held.has(mapping.left);
    snap.right = held.has(mapping.right);
    snap.jump = held.has(mapping.jump);
    snap.block = held.has(mapping.block);
    snap.jab = held.has(mapping.jab);
    snap.heavy = held.has(mapping.heavy);
    snap.special = held.has(mapping.special);
    snap.jabPressed = pressed.has(mapping.jab);
    snap.heavyPressed = pressed.has(mapping.heavy);
    snap.specialPressed = pressed.has(mapping.special);
    snap.jumpPressed = pressed.has(mapping.jump);
    snap.leftPressed = pressed.has(mapping.left);
    snap.rightPressed = pressed.has(mapping.right);
    if (withModes) {
      snap.mode1 = pressed.has('Digit1');
      snap.mode2 = pressed.has('Digit2');
      snap.mode3 = pressed.has('Digit3');
    }
    return snap;
  }

  return {
    /** Read both players' snapshots for this step. */
    readBoth() {
      const p1 = read(P1_KEYS, true);
      const p2 = read(P2_KEYS, false);
      pressed.clear();
      return { p1, p2 };
    },
    /** True when any key was pressed since the last read (used to leave menus). */
    anyPressed() {
      return pressed.size > 0;
    },
    clearPressed() {
      pressed.clear();
    },
  };
}

/** Scripted input for the deterministic screenshot scenes: a list of per-frame overrides. */
export function scriptedInput(script, frame) {
  const snap = blankInput();
  const keys = script[frame] || {};
  for (const key of Object.keys(keys)) snap[key] = keys[key];
  return snap;
}
