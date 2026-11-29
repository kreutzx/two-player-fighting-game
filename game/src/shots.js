// Ember Clash — the screenshot scenes behind ?shot=cover|title|special|ko.
// Each scene plays the real rules forward from a fresh world with a deterministic
// autopilot (walk into range, then trade jabs and heavies), so every frame is
// what a short real game looks like and the same seed always gives the same frame.
import { SCREEN_MATCH_END, SCREEN_PLAY, SCREEN_ROUND_END, SCREEN_TITLE } from './config.js';
import { createWorld, startMatch, stepWorld } from './world.js';
import { blankInput } from './input.js';

const STEP = 1 / 60;
const MAX_FRAMES = 60 * 120;

/**
 * The autopilot: close the distance, then trade. `plan` picks the attack for
 * this fighter on this frame; the policy is deterministic, so the scenes are.
 */
function autopilot(world, me, foe, frame, plan) {
  const input = blankInput();
  const gap = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  if (plan.stand) {
    if (plan.block) input.block = true;
    return input;
  }
  const holdGap = plan.holdGap ?? 110;
  if (gap > holdGap) {
    input[toward] = true;
    return input;
  }
  if (plan.block && frame % 120 >= 100 && frame % 120 < 112) {
    input.block = true;
    return input;
  }
  if (frame % 90 === plan.jabAt) input.jabPressed = true;
  if (frame % 150 === plan.heavyAt) input.heavyPressed = true;
  if (plan.specialAt !== undefined && frame >= plan.specialAt && !plan._specialFired) {
    input.specialPressed = true;
    plan._specialFired = true;
  }
  return input;
}

function runUntil(world, stop, plan1, plan2) {
  for (let frame = 0; frame < MAX_FRAMES; frame += 1) {
    const i1 = autopilot(world, world.p1, world.p2, frame, plan1);
    const i2 = autopilot(world, world.p2, world.p1, frame, plan2);
    stepWorld(world, i1, i2, null);
    if (stop(world, frame)) return frame;
  }
  return MAX_FRAMES;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * cover: mid-fight, a hit landing with its spark frozen in hit-stop.
 * title: the title screen. special: Pyra's fireball mid-flight, Volt blocking.
 * ko: the match-end screen after Pyra takes the deciding round.
 */
export function stageShot(name, world) {
  if (name === 'title') {
    return { screen: SCREEN_TITLE };
  }
  if (name === 'ko') {
    world.p1.roundsWon = 1;
    world.p2.hp = 6;
    startMatchKeepRounds(world);
    runUntil(
      world,
      (w) => w.screen === SCREEN_MATCH_END,
      { jabAt: 20, heavyAt: 60 },
      { jabAt: 40, heavyAt: 100 },
    );
    return { screen: SCREEN_MATCH_END };
  }
  if (name === 'special') {
    startMatch(world, null);
    world.p1.meter = 100;
    // Pyra closes to mid-range and looses the Ember Bolt; Volt holds his ground
    // in block. Freeze the frame with the fireball halfway across the arena.
    runUntil(
      world,
      (w) => w.projectiles.length > 0 && w.projectiles[0].x > 560,
      { jabAt: 20, heavyAt: 60, specialAt: 130, holdGap: 210 },
      { stand: true, block: true },
    );
    return { screen: SCREEN_PLAY };
  }
  // cover: stop the instant a hit lands, while hit-stop freezes the spark, then
  // let the sparks spread for a few frames so the impact reads at a glance.
  startMatch(world, null);
  runUntil(
    world,
    (w) => w.hitstop > 0,
    { jabAt: 20, heavyAt: 60 },
    { jabAt: 45, heavyAt: 110 },
  );
  for (let i = 0; i < 6; i += 1) stepWorld(world, blankInput(), blankInput(), null);
  return { screen: SCREEN_PLAY };
}

/** Start a round without clearing the rounds already won (the ko scene). */
function startMatchKeepRounds(world) {
  world.round = 2;
  world.matchWinner = null;
  // Reuse startMatch's round setup through a fresh match, then restore the score.
  const p1Won = world.p1.roundsWon;
  const p2Won = world.p2.roundsWon;
  startMatch(world, null);
  world.p1.roundsWon = p1Won;
  world.p2.roundsWon = p2Won;
  world.round = 2;
  world.p2.hp = 6;
}
