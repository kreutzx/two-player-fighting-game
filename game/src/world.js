// Ember Clash Arena — the match rules: the state machine (title/select ->
// fight -> round end -> match end), fighter movement, the eight-move kit,
// hit-stop, projectiles, meter, combos, the 60-second round timer, best-of-3
// rounds, five rotating stages, and the three modes: two-player versus, the
// 8-rung arcade ladder against the AI, and a no-K.O. training room.
import {
  ARENA, STEP, ROUND_SECONDS, ROUNDS_TO_WIN, MAX_HP, MAX_METER, GRAVITY,
  WALK_SPEED, JUMP_SPEED, SCREEN_TITLE, SCREEN_PLAY, SCREEN_ROUND_END,
  SCREEN_MATCH_END, MODE_VERSUS, MODE_LADDER, MODE_TRAINING, STAGES,
} from './config.js';
import { FIGHTER_DEFS, ROSTER, createFighter, resetFighter } from './fighters.js';
import { MOVES, moveTotalFrames, moveIsActive } from './moves.js';
import { meleeHits, projectileHits, resolvePositions } from './collision.js';
import { createAi, LADDER_SIZE } from './ai.js';
import { mulberry32 } from './random.js';

const ROUND_INTRO_SECONDS = 1.6;
const ROUND_END_SECONDS = 2.6;
const MATCH_END_SECONDS = 4.0;

/** A fresh world on the select screen: Pyra vs Volt until the players choose. */
export function createWorld(seed = 20261129) {
  return {
    screen: SCREEN_TITLE,
    mode: MODE_VERSUS,
    sel1: 0,
    sel2: 1,
    p1: createFighter(FIGHTER_DEFS.pyra, 300, 1),
    p2: createFighter(FIGHTER_DEFS.volt, 660, -1),
    stageIndex: 0,
    stage: STAGES[0],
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
    ladderRung: 0,
    ladderOrder: [],
    ladderChampion: false,
    ai: null,
    combo: { count: 0, t: 0, by: null },
  };
}

function shadowDef(def) {
  return {
    ...def, id: 'shadow', name: `SHADOW ${def.name}`, title: 'The Final Rung',
    body: '#33333f', dark: '#12121a', trim: '#e8e8f2', glow: '#ffffff',
    powerMul: def.powerMul * 1.15, speedMul: def.speedMul * 1.05,
  };
}

function buildLadderOrder(world, playerId) {
  const others = ROSTER.filter((id) => id !== playerId).map((id) => FIGHTER_DEFS[id]);
  return [...others, shadowDef(FIGHTER_DEFS[playerId])];
}

/** Start a fresh match from the select screen, with the chosen fighters/mode. */
export function startMatch(world, audio) {
  const d1 = FIGHTER_DEFS[ROSTER[world.sel1]];
  world.p1 = createFighter(d1, 300, 1);
  world.ladderChampion = false;
  if (world.mode === MODE_LADDER) {
    world.ladderRung = 0;
    world.ladderOrder = buildLadderOrder(world, d1.id);
    world.p2 = createFighter(world.ladderOrder[0], 660, -1);
    world.ai = createAi(0);
  } else {
    world.p2 = createFighter(FIGHTER_DEFS[ROSTER[world.sel2]], 660, -1);
    world.ai = null;
  }
  world.round = 1;
  world.matchWinner = null;
  startRound(world);
  if (audio) audio.bell();
}

/** Advance the ladder: same player fighter, next rung's opponent, fresh rounds. */
function nextLadderRung(world, audio) {
  world.ladderRung += 1;
  world.p2 = createFighter(world.ladderOrder[world.ladderRung], 660, -1);
  world.ai = createAi(world.ladderRung);
  world.p1.roundsWon = 0;
  world.round = 1;
  world.matchWinner = null;
  startRound(world);
  if (audio) audio.bell();
}

function startRound(world) {
  resetFighter(world.p1, 300, 1);
  resetFighter(world.p2, 660, -1);
  world.stageIndex = (world.ladderRung + world.round - 1) % STAGES.length;
  world.stage = STAGES[world.stageIndex];
  world.timer = ROUND_SECONDS;
  world.projectiles = [];
  world.particles = [];
  world.hitstop = 0;
  world.combo = { count: 0, t: 0, by: null };
  world.screen = SCREEN_PLAY;
  world.introT = ROUND_INTRO_SECONDS;
  world.banner = `ROUND ${world.round}`;
  world.bannerSub = world.mode === MODE_LADDER
    ? `Ladder rung ${world.ladderRung + 1} of ${LADDER_SIZE} · ${world.stage.name}`
    : world.mode === MODE_TRAINING
      ? `Training on ${world.stage.name} · hitboxes on · no K.O.`
      : `First to ${ROUNDS_TO_WIN} rounds · ${world.stage.name}`;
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

function applyHit(world, attacker, defender, damage, hitstop, push, blockstun, hitstun, audio, sparkColor, launch = 0) {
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
    world.combo = { count: 0, t: 0, by: null };
  } else {
    defender.hp = world.mode === MODE_TRAINING
      ? Math.max(1, defender.hp - damage)
      : Math.max(0, defender.hp - damage);
    defender.state = 'hitstun';
    defender.stateFrame = hitstun;
    defender.flash = 8;
    defender.x += Math.sign(defender.x - attacker.x) * push * 0.35;
    attacker.x -= Math.sign(defender.x - attacker.x) * push * 0.1;
    attacker.meter = Math.min(MAX_METER, attacker.meter + 9);
    defender.meter = Math.min(MAX_METER, defender.meter + 4);
    if (launch > 0 && defender.hp > 0) {
      defender.vy = -launch;
      defender.onGround = false;
    }
    if (world.combo.by === attacker && world.combo.t > 0) world.combo.count += 1;
    else world.combo = { count: 1, t: 55, by: attacker };
    world.combo.t = 55;
    burst(world, cx, cy, sparkColor, 16, 420);
    world.hitstop = hitstop;
    if (audio) audio.hit(damage <= 6);
    if (defender.hp === 0) endRound(world, attacker, 'K.O.!', audio);
  }
}

function endRound(world, winner, reason, audio) {
  if (world.screen !== SCREEN_PLAY || world.mode === MODE_TRAINING) return;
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
    world.bannerSub = world.mode === MODE_LADDER && winner === world.p1
      ? world.ladderRung + 1 >= LADDER_SIZE ? 'LADDER CLEARED — CHAMPION!' : `Rung ${world.ladderRung + 1} cleared`
      : `${winner.def.name} WINS THE MATCH`;
  }
}

/**
 * Begin a move with the fighter's stats baked in: damage scales with powerMul
 * (and x1.7 for a super), reach with reachMul. A super is the fighter's special
 * at full meter — same kind, bigger numbers, its own name on the dossier.
 */
function startAttack(f, moveId) {
  const isSuper = moveId === 'super';
  const base = MOVES[isSuper ? 'special' : moveId];
  const cost = isSuper ? 100 : base.meterCost || 0;
  if (cost > 0 && f.meter < cost) return false;
  if (cost > 0) f.meter -= cost;
  const k = (f.def.powerMul || 1) * (isSuper ? 1.7 : 1);
  f.move = {
    ...base,
    id: moveId,
    damage: Math.max(1, Math.round(base.damage * k)),
    range: Math.round(base.range * (f.def.reachMul || 1)),
    powerK: k,
    shotsFired: 0,
  };
  f.state = 'attack';
  f.moveFrame = 0;
  f.moveHasHit = false;
  return true;
}

function spawnProjectile(world, f, audio) {
  const sp = f.def.special;
  const dmg = Math.max(1, Math.round(sp.projDamage * (f.move ? f.move.powerK : 1)));
  world.projectiles.push({
    x: f.x + f.facing * 44,
    y: ARENA.floor + f.y - 92,
    vx: f.facing * sp.projSpeed,
    owner: f,
    color: f.def.glow,
    life: 1.8,
    size: sp.projSize || 1,
    damage: dmg,
  });
  if (audio) audio.special();
}

function updateFighter(world, f, foe, input, audio) {
  f.stateFrame = Math.max(0, f.stateFrame - 1);
  if (f.flash > 0) f.flash -= 1;

  if (f.state === 'idle' || f.state === 'walk' || f.state === 'block') {
    f.facing = foe.x >= f.x ? 1 : -1;
  }

  if (f.state === 'hitstun' || f.state === 'blockstun') {
    if (!f.onGround) {
      f.vy += GRAVITY * STEP;
      f.y += f.vy * STEP;
      if (f.y >= 0) { f.y = 0; f.vy = 0; f.onGround = true; }
    }
    if (f.stateFrame <= 0 && f.onGround) f.state = 'idle';
    return;
  }
  if (f.state === 'ko') return;

  if (f.state === 'attack') {
    f.moveFrame += 1;
    const move = f.move;
    const sp = f.def.special;
    const isSpecialMove = move.id === 'special' || move.id === 'super';
    if (isSpecialMove && sp.kind === 'dashslash') {
      const dashFrames = 12;
      if (f.moveFrame <= dashFrames) f.vx = f.facing * sp.dashSpeed;
      const range = Math.round(sp.dashRange * (f.def.reachMul || 1));
      if (!f.moveHasHit && f.moveFrame >= move.startup && meleeHits(f, foe, range)) {
        f.moveHasHit = true;
        applyHit(world, f, foe, Math.max(1, Math.round(sp.dashDamage * move.powerK)), move.hitstop, move.push, move.blockstun, move.hitstun, audio, f.def.glow);
      }
    } else if (isSpecialMove && sp.kind === 'uppercut') {
      const range = Math.round(sp.meleeRange * (f.def.reachMul || 1));
      if (moveIsActive(move, f.moveFrame) && !f.moveHasHit && meleeHits(f, foe, range)) {
        f.moveHasHit = true;
        applyHit(world, f, foe, Math.max(1, Math.round(sp.meleeDamage * move.powerK)), move.hitstop, move.push, move.blockstun, move.hitstun, audio, f.def.glow, 560);
      }
    } else if (isSpecialMove && (sp.kind === 'fireball' || sp.kind === 'wave' || sp.kind === 'multishot')) {
      const count = sp.count || 1;
      const interval = 5;
      if (f.moveFrame >= move.startup && f.move.shotsFired < count
        && f.moveFrame >= move.startup + f.move.shotsFired * interval) {
        f.move.shotsFired += 1;
        spawnProjectile(world, f, audio);
      }
      if (f.move.shotsFired >= count) f.moveHasHit = true;
    } else if (moveIsActive(move, f.moveFrame) && !f.moveHasHit) {
      if (meleeHits(f, foe, move.range)) {
        f.moveHasHit = true;
        applyHit(world, f, foe, move.damage, move.hitstop, move.push, move.blockstun, move.hitstun, audio, f.def.glow, move.launch || 0);
      }
    }
    // Gravity still applies mid-air attack; landing ends the move.
    if (!f.onGround) {
      f.vy += GRAVITY * STEP;
      f.y += f.vy * STEP;
      f.x += f.vx * STEP;
      if (f.y >= 0) {
        f.y = 0;
        f.vy = 0;
        f.onGround = true;
        f.state = 'idle';
        f.move = null;
        f.vx = 0;
        return;
      }
    }
    if (f.moveFrame >= moveTotalFrames(move)) {
      f.state = 'idle';
      f.move = null;
      f.vx = 0;
    }
    return;
  }

  // Airborne: steer slightly, throw air attacks, apply gravity, land.
  if (!f.onGround) {
    if (input.jabPressed) { startAttack(f, 'airjab'); return; }
    if (input.heavyPressed) { startAttack(f, 'airheavy'); return; }
    if (input.left) f.vx = -WALK_SPEED * (f.def.speedMul || 1) * 0.7;
    else if (input.right) f.vx = WALK_SPEED * (f.def.speedMul || 1) * 0.7;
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

  // Free to act on the ground. Down (block key) + attack is the low kit.
  f.blocking = Boolean(input.block) && f.onGround;
  if (input.block && input.jabPressed) {
    f.blocking = false;
    startAttack(f, 'lowjab');
  } else if (input.block && input.heavyPressed) {
    f.blocking = false;
    startAttack(f, 'sweep');
  } else if (f.blocking) {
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
    if (f.meter >= MAX_METER) startAttack(f, 'super');
    else startAttack(f, 'special');
  } else if (input.left || input.right) {
    const dir = input.left ? -1 : 1;
    f.vx = dir * WALK_SPEED * (f.def.speedMul || 1);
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
      applyHit(world, proj.owner, foe, proj.damage, 8, 260, 14, 22, audio, proj.color);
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
 * Advance the world one 1/60s step. On the title screen the inputs drive the
 * select cursors and mode keys; in play they drive the fighters (main.js
 * substitutes the AI or a standing dummy for player 2 where the mode says so).
 */
export function stepWorld(world, input1, input2, audio) {
  world.time += STEP;
  if (world.hitstop > 0) {
    world.hitstop -= 1;
    updateParticles(world);
    return;
  }

  if (world.screen === SCREEN_TITLE) {
    if (input1.mode1) world.mode = MODE_VERSUS;
    if (input1.mode2) world.mode = MODE_LADDER;
    if (input1.mode3) world.mode = MODE_TRAINING;
    if (input1.leftPressed) world.sel1 = (world.sel1 + ROSTER.length - 1) % ROSTER.length;
    if (input1.rightPressed) world.sel1 = (world.sel1 + 1) % ROSTER.length;
    if (world.mode !== MODE_LADDER) {
      if (input2.leftPressed) world.sel2 = (world.sel2 + ROSTER.length - 1) % ROSTER.length;
      if (input2.rightPressed) world.sel2 = (world.sel2 + 1) % ROSTER.length;
    }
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
        world.bannerSub = world.mode === MODE_LADDER
          ? world.matchWinner === world.p1
            ? world.ladderRung + 1 >= LADDER_SIZE ? 'Champion! Press any attack key' : 'Press any attack key for the next rung'
            : 'The ladder ends here — press any attack key'
          : 'Press any attack key to fight again';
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
      if (world.mode === MODE_LADDER && world.matchWinner === world.p1
        && world.ladderRung + 1 < LADDER_SIZE) {
        nextLadderRung(world, audio);
      } else {
        if (world.mode === MODE_LADDER && world.matchWinner === world.p1) world.ladderChampion = true;
        world.screen = SCREEN_TITLE;
      }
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
  if (world.combo.t > 0) {
    world.combo.t -= 1;
    if (world.combo.t <= 0) world.combo = { count: 0, t: 0, by: null };
  }
  if (world.mode !== MODE_TRAINING) {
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
  }

  updateFighter(world, world.p1, world.p2, input1, audio);
  updateFighter(world, world.p2, world.p1, input2, audio);
  resolvePositions(world.p1, world.p2);
  updateProjectiles(world, audio);
  updateParticles(world);
}
