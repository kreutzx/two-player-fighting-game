// Ember Clash Arena — the eight fighters. Original characters, drawn in code by
// render.js. Every fighter shares the eight-move kit (jab, heavy, low jab,
// sweep, air jab, air heavy, special, super) but carries its own stats — walk
// speed, power and reach multipliers — and its own special: a fireball, a dash
// slash, a tidal wave, a triple shot or a launching uppercut. 8 fighters x 8
// moves = 64 moves, each with the frame data in moves.js scaled by these stats.
export const ROSTER = ['pyra', 'volt', 'bruma', 'kestrel', 'onyx', 'mira', 'gorath', 'lumen'];

export const FIGHTER_DEFS = {
  pyra: {
    id: 'pyra', name: 'PYRA', title: 'Ember Knight', crest: 'flame',
    body: '#e2483a', dark: '#8a2015', trim: '#ffb347', glow: '#ff7a3c',
    speedMul: 1.0, powerMul: 1.0, reachMul: 1.0,
    specialName: 'Ember Bolt', superName: 'Inferno Barrage',
    special: { kind: 'fireball', projSpeed: 520, projDamage: 9, projSize: 1.0 },
  },
  volt: {
    id: 'volt', name: 'VOLT', title: 'Storm Rogue', crest: 'fin',
    body: '#2fb7c9', dark: '#0f4d5c', trim: '#b8f3ff', glow: '#5fe8ff',
    speedMul: 1.18, powerMul: 0.92, reachMul: 0.95,
    specialName: 'Storm Dash', superName: 'Tempest Rush',
    special: { kind: 'dashslash', dashSpeed: 900, dashDamage: 14, dashRange: 110 },
  },
  bruma: {
    id: 'bruma', name: 'BRUMA', title: 'Tide Warden', crest: 'wave',
    body: '#3a6fd8', dark: '#1a3568', trim: '#a8e6ff', glow: '#4ac8ff',
    speedMul: 0.9, powerMul: 1.12, reachMul: 1.05,
    specialName: 'Tidal Wave', superName: 'Maelstrom',
    special: { kind: 'wave', projSpeed: 330, projDamage: 14, projSize: 1.9 },
  },
  kestrel: {
    id: 'kestrel', name: 'KESTREL', title: 'Sky Archer', crest: 'mohawk',
    body: '#58b368', dark: '#26532e', trim: '#ffe98a', glow: '#a8ff7a',
    speedMul: 1.1, powerMul: 0.85, reachMul: 1.15,
    specialName: 'Triple Gale', superName: 'Gale Salvo',
    special: { kind: 'multishot', projSpeed: 560, projDamage: 6, projSize: 0.8, count: 3 },
  },
  onyx: {
    id: 'onyx', name: 'ONYX', title: 'Grave Brawler', crest: 'horn',
    body: '#5a4a6a', dark: '#2a2038', trim: '#c9a8ff', glow: '#9a6aff',
    speedMul: 0.95, powerMul: 1.2, reachMul: 0.9,
    specialName: 'Tombstone Upper', superName: 'Catacomb Crash',
    special: { kind: 'uppercut', meleeRange: 118, meleeDamage: 16 },
  },
  mira: {
    id: 'mira', name: 'MIRA', title: 'Mirage Dancer', crest: 'hood',
    body: '#e88ac0', dark: '#7a2c56', trim: '#ffe3f2', glow: '#ff9ad8',
    speedMul: 1.25, powerMul: 0.88, reachMul: 1.0,
    specialName: 'Mirage Step', superName: 'Phantom Waltz',
    special: { kind: 'dashslash', dashSpeed: 1080, dashDamage: 11, dashRange: 130 },
  },
  gorath: {
    id: 'gorath', name: 'GORATH', title: 'Ash Brute', crest: 'spike',
    body: '#8a5a3a', dark: '#4a2a16', trim: '#ffcf7a', glow: '#ff9a3c',
    speedMul: 0.8, powerMul: 1.3, reachMul: 1.1,
    specialName: 'Magma Hurl', superName: 'Volcano Fall',
    special: { kind: 'fireball', projSpeed: 430, projDamage: 14, projSize: 1.5 },
  },
  lumen: {
    id: 'lumen', name: 'LUMEN', title: 'Dawn Paladin', crest: 'halo',
    body: '#e8c85a', dark: '#7a5c16', trim: '#fff3c4', glow: '#ffe98a',
    speedMul: 1.0, powerMul: 1.05, reachMul: 1.05,
    specialName: 'Dawn Lance', superName: 'Judgement Ray',
    special: { kind: 'wave', projSpeed: 640, projDamage: 11, projSize: 0.9 },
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
