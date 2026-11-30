// Ember Clash — bootstrap: canvas sizing, the fixed-timestep loop, keyboard and
// mouse input, and the deterministic ?shot= scenes used for the screenshots.
// Open game/index.html in desktop Chrome and fight: P1 on A/D/W/S + F/G/H,
// P2 on the arrow keys + J/K/L. No network request is ever made.
import { ARENA, STEP, SCREEN_TITLE, SCREEN_PLAY, MODE_LADDER, MODE_TRAINING } from './config.js';
import { createWorld, stepWorld } from './world.js';
import { drawStage, drawFighter, drawProjectiles, drawParticles, drawHitboxes } from './render.js';
import { drawHUD, drawTitle } from './hud.js';
import { createKeyboard, blankInput } from './input.js';
import { aiInput } from './ai.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const audio = createAudio();
const keyboard = createKeyboard();
const world = createWorld(20261129);
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

/** Draw the current world: stage, fighters, effects, then HUD or title. */
export function render() {
  const scale = Math.min(canvas.width / ARENA.width, canvas.height / ARENA.height);
  const ox = (canvas.width - ARENA.width * scale) / 2;
  const oy = (canvas.height - ARENA.height * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0a0614';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  drawStage(ctx, world);
  drawProjectiles(ctx, world);
  drawFighter(ctx, world.p1);
  drawFighter(ctx, world.p2);
  drawParticles(ctx, world);
  if (world.mode === MODE_TRAINING && world.screen === SCREEN_PLAY) drawHitboxes(ctx, world);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  else drawHUD(ctx, world);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function announce() {
  const text = world.screen === SCREEN_TITLE
    ? `Ember Clash Arena select screen. Mode ${world.mode}. Player 1 picked fighter ${world.sel1 + 1} of 8, player 2 fighter ${world.sel2 + 1} of 8. Press any attack key to fight.`
    : `${world.p1.def.name} ${world.p1.hp} health, ${world.p2.def.name} ${world.p2.hp} health, round ${world.round}, ${Math.ceil(world.timer)} seconds left. ${world.banner}`;
  if (status.textContent !== text) status.textContent = text;
}

if (shotName) {
  // Screenshot mode: stage the deterministic scene, draw one frame, stop.
  stageShot(shotName, world);
  render();
  announce();
  document.title = `shot-ready:${shotName}`;
} else {
  // Play mode: a fixed 1/60s step loop with an accumulator.
  let last = performance.now();
  let acc = 0;
  let prevScreen = world.screen;
  window.addEventListener('mousedown', () => {
    audio.unlock();
    const fake = blankInput();
    fake.jabPressed = true;
    stepWorld(world, fake, blankInput(), audio);
  });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });

  function frame(now) {
    acc += Math.min((now - last) / 1000, 0.1);
    last = now;
    while (acc >= STEP) {
      acc -= STEP;
      const { p1, p2 } = keyboard.readBoth();
      // In play, the mode owns player 2: the ladder AI, or a standing dummy in
      // the training room. On the select screen both cursors stay human.
      let in2 = p2;
      if (world.screen === SCREEN_PLAY && world.mode === MODE_LADDER && world.ai) {
        in2 = aiInput(world, world.ai, world.p2, world.p1);
      } else if (world.screen === SCREEN_PLAY && world.mode === MODE_TRAINING) {
        in2 = blankInput();
      }
      stepWorld(world, p1, in2, audio);
    }
    if (world.screen !== prevScreen) {
      prevScreen = world.screen;
      announce();
    }
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
