// Ember Clash — the move table. Every move is a frame-data row: startup frames
// before the hit lands, active frames, recovery frames, reach in pixels, damage,
// hit-stop frames and pushback. Light is fast and short, heavy is slow and long,
// and each fighter's special spends 50 meter for a different tool.
export const MOVES = {
  jab: {
    id: 'jab',
    label: 'Jab',
    startup: 4,
    active: 4,
    recovery: 9,
    range: 64,
    damage: 5,
    hitstop: 4,
    push: 150,
    blockstun: 8,
    hitstun: 14,
  },
  heavy: {
    id: 'heavy',
    label: 'Heavy Kick',
    startup: 11,
    active: 5,
    recovery: 18,
    range: 96,
    damage: 12,
    hitstop: 7,
    push: 280,
    blockstun: 14,
    hitstun: 24,
  },
  special: {
    id: 'special',
    label: 'Special',
    startup: 14,
    active: 6,
    recovery: 20,
    range: 0,
    damage: 10,
    hitstop: 9,
    push: 320,
    blockstun: 16,
    hitstun: 26,
    meterCost: 50,
  },
};

export const PROJECTILE = {
  speed: 520,
  width: 34,
  height: 22,
  damage: 9,
  hitstop: 8,
  push: 260,
  blockstun: 14,
  hitstun: 22,
};

export const DASH_SLASH = {
  dashSpeed: 900,
  dashFrames: 12,
  range: 110,
  damage: 14,
  hitstop: 9,
  push: 340,
  blockstun: 16,
  hitstun: 28,
};

/** Total frames of a move, startup + active + recovery. */
export function moveTotalFrames(move) {
  return move.startup + move.active + move.recovery;
}

/** True while the move is in its active window. */
export function moveIsActive(move, frame) {
  return frame >= move.startup && frame < move.startup + move.active;
}
