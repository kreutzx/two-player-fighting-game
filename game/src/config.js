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
