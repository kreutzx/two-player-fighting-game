// Ember Clash — shared constants: arena, timing, physics and presentation.
// One source of truth so the rules, the renderer and the screenshot scenes agree.
export const ARENA = { width: 960, height: 540, floor: 468, wall: 36 };
export const STEP = 1 / 60;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;
export const GRAVITY = 2400;
export const WALK_SPEED = 270;
export const JUMP_SPEED = 820;
export const FIGHTER_WIDTH = 54;
export const FIGHTER_HEIGHT = 132;
export const HITSTOP_LIGHT = 4;
export const HITSTOP_HEAVY = 7;
export const HITSTOP_SPECIAL = 9;
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_ROUND_END = 'round-end';
export const SCREEN_MATCH_END = 'match-end';
export const MODE_VERSUS = 'versus';
export const MODE_LADDER = 'ladder';
export const MODE_TRAINING = 'training';

/** The five arenas. Palette only — drawStage reads these stops and the deco flag. */
export const STAGES = [
  { id: 'dusk', name: 'Ember Dusk', sky: ['#1b1035', '#4a1e4d', '#8a2f3c', '#2a1420'], ridge: '#2e1d44', floorA: '#3d2b4d', floorB: '#1c1226', accent: 'rgba(255, 179, 71, 0.35)', deco: 'torches', moonA: '#ffd9a0', moonB: '#b8f3ff' },
  { id: 'tide', name: 'Sunken Tide', sky: ['#04182e', '#0a3552', '#11607a', '#06222e'], ridge: '#0a2e40', floorA: '#14424f', floorB: '#082228', accent: 'rgba(120, 230, 255, 0.35)', deco: 'lanterns', moonA: '#cfeeff', moonB: '#7fe8d8' },
  { id: 'ash', name: 'Ashen Foundry', sky: ['#200a06', '#4d1a0e', '#8a3c1e', '#200e08'], ridge: '#33150c', floorA: '#4d2c1c', floorB: '#1f0f08', accent: 'rgba(255, 140, 60, 0.4)', deco: 'braziers', moonA: '#ffb37a', moonB: '#ff8a5e' },
  { id: 'frost', name: 'Frostbite Pass', sky: ['#0a1430', '#1d3260', '#3d5a8a', '#101c38'], ridge: '#1a2c50', floorA: '#2c4470', floorB: '#101c33', accent: 'rgba(190, 225, 255, 0.4)', deco: 'crystals', moonA: '#eef6ff', moonB: '#a8ccff' },
  { id: 'dawn', name: 'Dawn Court', sky: ['#2e1a3c', '#7a3c5e', '#d88a4a', '#3c1e2a'], ridge: '#46264a', floorA: '#5e3448', floorB: '#2a1424', accent: 'rgba(255, 210, 130, 0.45)', deco: 'banners', moonA: '#ffe9b0', moonB: '#ffc4d8' },
];
