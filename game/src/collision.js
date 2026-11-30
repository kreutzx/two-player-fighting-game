// Ember Clash — collision: the attacker's reach box against the defender's body
// box, plus the corner pushback that keeps fighters inside the arena and apart.
import { ARENA, FIGHTER_WIDTH, FIGHTER_HEIGHT } from './config.js';

/** The defender's body box: [left, top, right, bottom] in arena pixels. */
export function bodyBox(f) {
  const feet = ARENA.floor + f.y;
  return [f.x - FIGHTER_WIDTH / 2, feet - FIGHTER_HEIGHT, f.x + FIGHTER_WIDTH / 2, feet];
}

/** The attacker's reach box for a melee move: extends `range` ahead of the fighter. */
export function attackBox(f, range) {
  const feet = ARENA.floor + f.y;
  const front = f.facing === 1 ? f.x + FIGHTER_WIDTH / 2 : f.x - FIGHTER_WIDTH / 2;
  const far = front + f.facing * range;
  return [
    Math.min(front, far),
    feet - FIGHTER_HEIGHT + 18,
    Math.max(front, far),
    feet - 6,
  ];
}

/** True when two axis-aligned boxes overlap. */
export function boxesOverlap(a, b) {
  return a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
}

/** True when the attacker's melee move connects with the defender this frame. */
export function meleeHits(attacker, defender, range) {
  return boxesOverlap(attackBox(attacker, range), bodyBox(defender));
}

/** True when a projectile box (scaled by its size) overlaps the defender's body box. */
export function projectileHits(proj, defender) {
  const s = proj.size || 1;
  const box = [proj.x - 17 * s, proj.y - 11 * s, proj.x + 17 * s, proj.y + 11 * s];
  return boxesOverlap(box, bodyBox(defender));
}

/** Clamp a fighter inside the arena walls and keep the two fighters from passing through each other. */
export function resolvePositions(a, b) {
  for (const f of [a, b]) {
    f.x = Math.min(ARENA.width - ARENA.wall - FIGHTER_WIDTH / 2, Math.max(ARENA.wall + FIGHTER_WIDTH / 2, f.x));
  }
  const minGap = FIGHTER_WIDTH - 6;
  const gap = b.x - a.x;
  if (Math.abs(gap) < minGap) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x -= dir * push;
    b.x += dir * push;
    resolvePositions(a, b);
  }
}
