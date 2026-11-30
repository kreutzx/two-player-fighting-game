// Ember Clash Arena — the ladder AI. One policy, eight difficulty rungs: the
// higher the rung, the faster it reacts, the more often it blocks an incoming
// attack, the more it mixes heavies, sweeps and specials into its offence, and
// the less it walks into jabs. Deterministic through the world's seeded rng,
// so screenshot scenes and replays agree frame for frame.
import { blankInput } from './input.js';

export const LADDER_SIZE = 8;

const RUNGS = [
  { react: 26, blockChance: 0.05, aggression: 0.35, heavyMix: 0.15, specialMix: 0.0 },
  { react: 22, blockChance: 0.12, aggression: 0.45, heavyMix: 0.22, specialMix: 0.1 },
  { react: 19, blockChance: 0.2, aggression: 0.55, heavyMix: 0.3, specialMix: 0.18 },
  { react: 16, blockChance: 0.3, aggression: 0.62, heavyMix: 0.38, specialMix: 0.25 },
  { react: 13, blockChance: 0.4, aggression: 0.7, heavyMix: 0.45, specialMix: 0.32 },
  { react: 11, blockChance: 0.5, aggression: 0.78, heavyMix: 0.52, specialMix: 0.4 },
  { react: 9, blockChance: 0.6, aggression: 0.85, heavyMix: 0.6, specialMix: 0.48 },
  { react: 7, blockChance: 0.72, aggression: 0.95, heavyMix: 0.68, specialMix: 0.55 },
];

/** Fresh per-match AI state for one ladder rung (0-based). */
export function createAi(rung) {
  return { rung: Math.min(rung, LADDER_SIZE - 1), plan: 'approach', planT: 0, decidedBlock: false };
}

/**
 * The AI's input snapshot for this step. `me` is its fighter, `foe` the human's.
 * It plays by the same input contract as the keyboard: held directions plus
 * edge-triggered attack presses.
 */
export function aiInput(world, ai, me, foe) {
  const cfg = RUNGS[ai.rung];
  const input = blankInput();
  const rng = world.rng;
  const gap = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const away = foe.x > me.x ? 'left' : 'right';

  ai.planT -= 1;
  if (ai.planT <= 0) {
    const roll = rng();
    if (gap > 300) ai.plan = 'approach';
    else if (roll < cfg.aggression) ai.plan = 'attack';
    else if (roll < cfg.aggression + 0.18) ai.plan = 'retreat';
    else ai.plan = 'approach';
    ai.planT = 14 + Math.floor(rng() * 20);
    ai.decidedBlock = false;
  }

  // Defence: when the foe starts an attack inside its reaction window, the AI
  // may choose to block — once per attack, so it cannot react to everything.
  if (foe.state === 'attack' && foe.moveFrame <= cfg.react && gap < 190 && !ai.decidedBlock) {
    ai.decidedBlock = true;
    if (rng() < cfg.blockChance) ai.plan = 'block';
  }
  if (ai.plan === 'block') {
    if (foe.state === 'attack') input.block = true;
    else ai.plan = 'approach';
    return input;
  }

  if (ai.plan === 'retreat' && gap < 260) {
    input[away] = true;
    if (rng() < 0.02) input.jumpPressed = true;
    return input;
  }

  // Approach until inside heavy range, then strike on the plan's beat.
  const strikeRange = 96 * (me.def.reachMul || 1) + 40;
  if (gap > strikeRange) {
    input[toward] = true;
    if (rng() < 0.012) input.jumpPressed = true;
    return input;
  }
  if (ai.plan === 'attack' || gap <= strikeRange) {
    const roll = rng();
    if (me.meter >= 100 && roll < cfg.specialMix) input.specialPressed = true;
    else if (me.meter >= 50 && roll < cfg.specialMix * 0.7) input.specialPressed = true;
    else if (roll < cfg.heavyMix) input.heavyPressed = true;
    else if (roll < cfg.heavyMix + 0.18) {
      input.block = true;
      input.heavyPressed = true; // sweep: down + heavy
    } else input.jabPressed = true;
    ai.plan = rng() < 0.4 ? 'retreat' : 'approach';
    ai.planT = 10 + Math.floor(rng() * 16);
  }
  return input;
}
