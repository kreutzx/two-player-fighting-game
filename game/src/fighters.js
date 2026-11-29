// Ember Clash — the two fighters. Original characters, drawn in code by render.js:
// Pyra the Ember Knight (crimson plate, flame crest) and Volt the Storm Rogue
// (teal leathers, lightning sash). Each has the same three moves; their specials
// differ, which is the match-up to learn.
export const FIGHTER_DEFS = {
  pyra: {
    id: 'pyra',
    name: 'PYRA',
    title: 'Ember Knight',
    body: '#e2483a',
    dark: '#8a2015',
    trim: '#ffb347',
    glow: '#ff7a3c',
    specialName: 'Ember Bolt',
    specialKind: 'fireball',
  },
  volt: {
    id: 'volt',
    name: 'VOLT',
    title: 'Storm Rogue',
    body: '#2fb7c9',
    dark: '#0f4d5c',
    trim: '#b8f3ff',
    glow: '#5fe8ff',
    specialName: 'Storm Dash',
    specialKind: 'dashslash',
  },
};

/** A fresh fighter standing at `x`, facing `facing` (1 = right, -1 = left). */
export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: 0,
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    meter: 0,
    state: 'idle',
    stateFrame: 0,
    move: null,
    moveFrame: 0,
    moveHasHit: false,
    onGround: true,
    blocking: false,
    roundsWon: 0,
    walkCycle: 0,
    flash: 0,
  };
}

/** Reset a fighter to its corner for a new round. */
export function resetFighter(f, x, facing) {
  f.x = x;
  f.y = 0;
  f.vx = 0;
  f.vy = 0;
  f.facing = facing;
  f.hp = 100;
  f.state = 'idle';
  f.stateFrame = 0;
  f.move = null;
  f.moveFrame = 0;
  f.moveHasHit = false;
  f.onGround = true;
  f.blocking = false;
  f.flash = 0;
}
