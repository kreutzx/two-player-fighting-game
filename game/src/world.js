// Ember Clash — the match rules: the state machine (title -> fight -> round end
// -> match end), fighter movement, attacks, hit-stop, projectiles, meter, the
// 60-second round timer and best-of-3 rounds. One fixed 1/60s step per call.
import {
  ARENA, STEP, ROUND_SECONDS, ROUNDS_TO_WIN, MAX_HP, MAX_METER, GRAVITY,
  WALK_SPEED, JUMP_SPEED, FIGHTER_WIDTH, SCREEN_TITLE, SCREEN_PLAY,
  SCREEN_ROUND_END, SCREEN_MATCH_END,
} from './config.js';
import { FIGHTER_DEFS, createFighter, resetFighter } from './fighters.js';
import { MOVES, PROJECTILE, DASH_SLASH, moveTotalFrames, moveIsActive } from './moves.js';
import { meleeHits, projectileHits, resolvePositions } from './collision.js';
import { mulberry32, randomRange } from './random.js';

const ROUND_INTRO_SECONDS = 1.6;
const ROUND_END_SECONDS = 2.6;
const MATCH_END_SECONDS = 4.0;

/** A fresh match: both fighters in their corners, title screen up. */
export function createWorld(seed = 20261129) {
  return {
    screen: SCREEN_TITLE,
    p1: createFighter(FIGHTER_DEFS.pyra, 300, 1),
    p2: createFighter(FIGHTER_DEFS.volt, 660, -1),
    timer: ROUND_SECONDS,
    round: 1,
    hitstop: 0,
    introT: 0,
    endT: 0,
    banner: '',
    bannerSub: '',
    projectiles: [],
    particles: [],
    rng: mulberry32(seed),
    time: 0,
    matchWinner: null,
    roundWinner: null,
  };
}

/** Start a fresh match from the title screen. */
export function startMatch(world, audio) {
  world.p1.roundsWon = 0;
  world.p2.roundsWon = 0;
  world.round = 1;
  world.matchWinner = null;
  startRound(world);
  if (audio) audio.bell();
}

function startRound(world) {
  resetFighter(world.p1, 300, 1);
  resetFighter(world.p2, 660, -1);
  world.timer = ROUND_SECONDS;
  world.projectiles = [];
  world.particles = [];
  world.hitstop = 0;
  world.screen = SCREEN_PLAY;
  world.introT = ROUND_INTRO_SECONDS;
  world.banner = `ROUND ${world.round}`;
  world.bannerSub = 'First to 2 rounds takes the match';
  world.roundWinner = null;
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.rng() * Math.PI * 2;
    const v = speed * (0.4 + world.rng() * 0.8);
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 60,
      life: 0.28 + world.rng() * 0.25,
      age: 0,
      color,
      size: 3 + world.rng() * 5,
    });
  }
}

function applyHit(world, attacker, defender, damage, hitstop, push, blockstun, hitstun, audio, sparkColor) {
  const blocked = defender.blocking && defender.onGround && defender.state !== 'attack'
    && Math.sign(defender.facing) === Math.sign(attacker.x - defender.x);
  const cx = defender.x - defender.facing * 30;
  const cy = ARENA.floor + defender.y - 90;
  if (blocked) {
    defender.hp = Math.max(1, defender.hp - 1);
    defender.state = 'blockstun';
    defender.stateFrame = blockstun;
    defender.x += Math.sign(defender.x - attacker.x) * push * 0.25;
    burst(world, cx, cy, '#9fd8ff', 8, 260);
    if (audio) audio.block();
  } else {
    defender.hp = Math.max(0, defender.hp - damage);
    defender.state = 'hitstun';
    defender.stateFrame = hitstun;
    defender.flash = 8;
    defender.x += Math.sign(defender.x - attacker.x) * push * 0.35;
    attacker.x -= Math.sign(defender.x - attacker.x) * push * 0.1;
    attacker.meter = Math.min(MAX_METER, attacker.meter + 9);
    defender.meter = Math.min(MAX_METER, defender.meter + 4);
    burst(world, cx, cy, sparkColor, 16, 420);
    world.hitstop = hitstop;
    if (audio) audio.hit(damage <= 6);
    if (defender.hp === 0) endRound(world, attacker, 'K.O.!', audio);
  }
}

function endRound(world, winner, reason, audio) {
  if (world.screen !== SCREEN_PLAY) return;
  world.screen = SCREEN_ROUND_END;
  world.roundWinner = winner;
  world.endT = ROUND_END_SECONDS;
  world.banner = reason;
  world.bannerSub = `${winner.def.name} takes round ${world.round}`;
  winner.roundsWon += 1;
  if (audio) audio.ko();
  if (winner.roundsWon >= ROUNDS_TO_WIN) {
    world.matchWinner = winner;
    world.endT = MATCH_END_SECONDS;
    world.banner = 'K.O.!';
    world.bannerSub = `${winner.def.name} WINS THE MATCH`;
  }
}

function startAttack(f, moveId) {
  const move = MOVES[moveId];
  if (moveId === 'special' && f.meter < move.meterCost) return false;
  if (moveId === 'special') f.meter -= move.meterCost;
  f.state = 'attack';
  f.move = move;
  f.moveFrame = 0;
  f.moveHasHit = false;
  return true;
}

function updateFighter(world, f, foe, input, audio) {
  f.stateFrame = Math.max(0, f.stateFrame - 1);
  if (f.flash > 0) f.flash -= 1;

  // Face the foe whenever free to act.
  if (f.state === 'idle' || f.state === 'walk' || f.state === 'block') {
    f.facing = foe.x >= f.x ? 1 : -1;
  }

  if (f.state === 'hitstun' || f.state === 'blockstun') {
    if (f.stateFrame <= 0) f.state = 'idle';
    return;
  }
  if (f.state === 'ko') return;

  if (f.state === 'attack') {
    f.moveFrame += 1;
    const move = f.move;
    if (move.id === 'special' && f.def.specialKind === 'dashslash') {
      if (f.moveFrame <= DASH_SLASH.dashFrames) f.vx = f.facing * DASH_SLASH.dashSpeed;
      if (!f.moveHasHit && f.moveFrame >= move.startup && meleeHits(f, foe, DASH_SLASH.range)) {
        f.moveHasHit = true;
        applyHit(world, f, foe, DASH_SLASH.damage, DASH_SLASH.hitstop, DASH_SLASH.push, DASH_SLASH.blockstun, DASH_SLASH.hitstun, audio, f.def.glow);
      }
    } else if (moveIsActive(move, f.moveFrame) && !f.moveHasHit) {
      if (move.id === 'special' && f.def.specialKind === 'fireball') {
        if (!f.moveHasHit) {
          f.moveHasHit = true;
          world.projectiles.push({
            x: f.x + f.facing * 44,
            y: ARENA.floor + f.y - 92,
            vx: f.facing * PROJECTILE.speed,
            owner: f,
            color: f.def.glow,
            life: 1.6,
          });
          if (audio) audio.special();
        }
      } else if (meleeHits(f, foe, move.range)) {
        f.moveHasHit = true;
        applyHit(world, f, foe, move.damage, move.hitstop, move.push, move.blockstun, move.hitstun, audio, f.def.glow);
      }
    }
    if (f.moveFrame >= moveTotalFrames(move)) {
      f.state = 'idle';
      f.move = null;
      f.vx = 0;
    }
    return;
  }

  // Airborne: steer slightly, apply gravity, land on the floor.
  if (!f.onGround) {
    if (input.left) f.vx = -WALK_SPEED * 0.7;
    else if (input.right) f.vx = WALK_SPEED * 0.7;
    else f.vx = 0;
    f.vy += GRAVITY * STEP;
    f.y += f.vy * STEP;
    if (f.y >= 0) {
      f.y = 0;
      f.vy = 0;
      f.onGround = true;
      f.state = 'idle';
    }
    f.x += f.vx * STEP;
    return;
  }

  // Free to act.
  f.blocking = Boolean(input.block) && f.onGround;
  if (f.blocking) {
    f.state = 'block';
    f.vx = 0;
  } else if (input.jumpPressed && f.onGround) {
    f.vy = -JUMP_SPEED;
    f.onGround = false;
    f.state = 'jump';
    if (audio) audio.jump();
  } else if (input.jabPressed) {
    startAttack(f, 'jab');
  } else if (input.heavyPressed) {
    startAttack(f, 'heavy');
  } else if (input.specialPressed) {
    startAttack(f, 'special');
  } else if (input.left || input.right) {
    const dir = input.left ? -1 : 1;
    f.vx = dir * WALK_SPEED;
    f.state = 'walk';
    f.walkCycle += 1;
  } else {
    f.vx = 0;
    f.state = 'idle';
  }

  f.x += f.vx * STEP;
}

function updateProjectiles(world, audio) {
  for (const proj of world.projectiles) {
    proj.x += proj.vx * STEP;
    proj.life -= STEP;
    const foe = proj.owner === world.p1 ? world.p2 : world.p1;
    if (foe.hp > 0 && projectileHits(proj, foe)) {
      proj.life = 0;
      applyHit(world, proj.owner, foe, PROJECTILE.damage, PROJECTILE.hitstop, PROJECTILE.push, PROJECTILE.blockstun, PROJECTILE.hitstun, audio, proj.color);
    }
  }
  world.projectiles = world.projectiles.filter((p) => p.life > 0 && p.x > 0 && p.x < ARENA.width);
}

function updateParticles(world) {
  for (const p of world.particles) {
    p.age += STEP;
    p.x += p.vx * STEP;
    p.y += p.vy * STEP;
    p.vy += 900 * STEP;
  }
  world.particles = world.particles.filter((p) => p.age < p.life);
}

/**
 * Advance the match one 1/60s step. `input1`/`input2` are per-player snapshots
 * from input.js; `audio` may be null (screenshot scenes run silent).
 */
export function stepWorld(world, input1, input2, audio) {
  world.time += STEP;
  if (world.hitstop > 0) {
    world.hitstop -= 1;
    updateParticles(world);
    return;
  }

  if (world.screen === SCREEN_TITLE) {
    if (input1.jabPressed || input1.jumpPressed || input2.jabPressed || input2.jumpPressed) {
      startMatch(world, audio);
    }
    return;
  }

  if (world.screen === SCREEN_ROUND_END) {
    world.endT -= STEP;
    updateParticles(world);
    if (world.endT <= 0) {
      if (world.matchWinner) {
        world.screen = SCREEN_MATCH_END;
        world.banner = `${world.matchWinner.def.name} WINS`;
        world.bannerSub = 'Press any attack key to fight again';
        world.endT = MATCH_END_SECONDS;
      } else {
        world.round += 1;
        startRound(world);
      }
    }
    return;
  }

  if (world.screen === SCREEN_MATCH_END) {
    world.endT -= STEP;
    updateParticles(world);
    if ((input1.jabPressed || input2.jabPressed) && world.endT < MATCH_END_SECONDS - 0.5) {
      world.screen = SCREEN_TITLE;
    }
    return;
  }

  // SCREEN_PLAY
  if (world.introT > 0) {
    world.introT -= STEP;
    if (world.introT <= 0) {
      world.banner = 'FIGHT!';
      world.bannerSub = '';
    }
    updateParticles(world);
    return;
  }
  world.banner = '';
  world.timer -= STEP;
  if (world.timer <= 0) {
    world.timer = 0;
    const winner = world.p1.hp === world.p2.hp ? null : world.p1.hp > world.p2.hp ? world.p1 : world.p2;
    if (winner) endRound(world, winner, 'TIME UP', audio);
    else {
      world.screen = SCREEN_ROUND_END;
      world.endT = ROUND_END_SECONDS;
      world.banner = 'DRAW';
      world.bannerSub = 'No one takes the round';
    }
    return;
  }

  updateFighter(world, world.p1, world.p2, input1, audio);
  updateFighter(world, world.p2, world.p1, input2, audio);
  // Fighters cannot cross through each other; keep them in the arena.
  resolvePositions(world.p1, world.p2);
  updateProjectiles(world, audio);
  updateParticles(world);
}
