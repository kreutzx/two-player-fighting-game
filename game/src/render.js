// Ember Clash — canvas drawing: the dusk arena, the two fighters drawn from
// code (no image assets), projectiles, hit sparks and particles. Everything is
// drawn in arena coordinates (960x540); main.js scales the context to the canvas.
import { ARENA, FIGHTER_WIDTH, FIGHTER_HEIGHT } from './config.js';
import { moveIsActive } from './moves.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The dusk arena: ember sky, twin moons, mountain silhouettes, stone floor, torches. */
export function drawStage(ctx, world) {
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  sky.addColorStop(0, '#1b1035');
  sky.addColorStop(0.55, '#4a1e4d');
  sky.addColorStop(0.8, '#8a2f3c');
  sky.addColorStop(1, '#2a1420');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);

  // Twin moons, tucked above the HUD.
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath();
  ctx.arc(150, 62, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b8f3ff';
  ctx.beginPath();
  ctx.arc(820, 48, 17, 0, Math.PI * 2);
  ctx.fill();

  // Mountain silhouettes, kept low so the fighters stay the subject.
  ctx.fillStyle = '#2e1d44';
  ctx.beginPath();
  ctx.moveTo(0, 380);
  ctx.lineTo(140, 280);
  ctx.lineTo(300, 380);
  ctx.lineTo(470, 260);
  ctx.lineTo(640, 380);
  ctx.lineTo(800, 290);
  ctx.lineTo(960, 380);
  ctx.lineTo(960, ARENA.height);
  ctx.lineTo(0, ARENA.height);
  ctx.closePath();
  ctx.fill();

  // Arena floor: stone slabs with a glowing centre line.
  const floorGrad = ctx.createLinearGradient(0, ARENA.floor, 0, ARENA.height);
  floorGrad.addColorStop(0, '#3d2b4d');
  floorGrad.addColorStop(1, '#1c1226');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, ARENA.floor, ARENA.width, ARENA.height - ARENA.floor);
  ctx.strokeStyle = 'rgba(255, 179, 71, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, ARENA.floor);
  ctx.lineTo(ARENA.width, ARENA.floor);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 80; x < ARENA.width; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, ARENA.floor);
    ctx.lineTo(x - 30, ARENA.height);
    ctx.stroke();
  }

  // Braziers at both ends, flames flickering with world time.
  drawTorch(ctx, 70, ARENA.floor, world.time);
  drawTorch(ctx, ARENA.width - 70, ARENA.floor, world.time + 1.3);
}

function drawTorch(ctx, x, floorY, t) {
  ctx.fillStyle = '#241a2e';
  ctx.fillRect(x - 5, floorY - 46, 10, 46);
  ctx.fillStyle = '#5a4632';
  ctx.beginPath();
  ctx.moveTo(x - 14, floorY - 46);
  ctx.lineTo(x + 14, floorY - 46);
  ctx.lineTo(x + 9, floorY - 34);
  ctx.lineTo(x - 9, floorY - 34);
  ctx.closePath();
  ctx.fill();
  const flicker = Math.sin(t * 9 + x) * 3;
  const flame = ctx.createRadialGradient(x, floorY - 62, 2, x, floorY - 62, 26);
  flame.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
  flame.addColorStop(0.5, 'rgba(255, 122, 60, 0.7)');
  flame.addColorStop(1, 'rgba(255, 122, 60, 0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.arc(x, floorY - 62 + flicker, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffcf5e';
  ctx.beginPath();
  ctx.ellipse(x, floorY - 58 + flicker, 6, 12 + flicker * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Mix a hex colour 55% toward white: the hit flash that keeps the fighter readable. */
function flashTint(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * 0.45 + 255 * 0.55);
  const g = Math.round(((n >> 8) & 255) * 0.45 + 255 * 0.55);
  const b = Math.round((n & 255) * 0.45 + 255 * 0.55);
  return `rgb(${r}, ${g}, ${b})`;
}

/** One fighter: a distinct silhouette per character, posed by its current state. */
export function drawFighter(ctx, f) {
  const d = f.def;
  const feet = ARENA.floor + f.y;
  const dir = f.facing;
  const flash = f.flash > 0;
  ctx.save();
  ctx.translate(f.x, feet);
  if (f.state === 'ko' || f.state === 'hitstun') ctx.rotate(dir * -0.12);
  const body = flash ? flashTint(d.body) : d.body;
  const dark = flash ? flashTint(d.dark) : d.dark;
  const trim = flash ? '#ffffff' : d.trim;

  const crouch = f.state === 'block' ? 10 : 0;
  const hipY = -72 + crouch;
  const headY = -118 + crouch;
  const bob = f.state === 'walk' ? Math.sin(f.walkCycle * 0.35) * 2 : Math.sin(f.stateFrame * 0.05) * 1;

  // Legs.
  ctx.fillStyle = dark;
  const legSwing = f.state === 'walk' ? Math.sin(f.walkCycle * 0.35) * 14 : 0;
  if (f.state === 'attack' && f.move && f.move.id === 'heavy' && moveIsActive(f.move, f.moveFrame)) {
    // Heavy kick: leg extended forward.
    ctx.save();
    ctx.translate(0, hipY);
    ctx.rotate(dir * -1.25);
    roundRect(ctx, -6, -8, 14, 62, 6);
    ctx.fill();
    ctx.fillStyle = trim;
    ctx.fillRect(dir > 0 ? 2 : -16, 44, 14, 12);
    ctx.restore();
  } else {
    roundRect(ctx, -14 + legSwing * 0.4, hipY, 12, -hipY - 2, 5);
    ctx.fill();
    roundRect(ctx, 2 - legSwing * 0.4, hipY, 12, -hipY - 2, 5);
    ctx.fill();
  }

  // Torso: plate with trim sash.
  ctx.fillStyle = body;
  roundRect(ctx, -24, headY + 22, 48, hipY - headY - 18, 10);
  ctx.fill();
  ctx.fillStyle = trim;
  ctx.fillRect(-24, headY + 46, 48, 6);

  // Head with crest (Pyra's flame crest, Volt's lightning fin).
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, headY + bob, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = trim;
  if (d.id === 'pyra') {
    ctx.beginPath();
    ctx.moveTo(-12, headY - 12 + bob);
    ctx.lineTo(0, headY - 30 + bob);
    ctx.lineTo(12, headY - 12 + bob);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-4, headY - 14 + bob);
    ctx.lineTo(10, headY - 30 + bob);
    ctx.lineTo(2, headY - 12 + bob);
    ctx.closePath();
    ctx.fill();
  }
  // Eyes: a determined slit facing the foe.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(dir * 4, headY - 4 + bob, 8, 3);

  // Arms, posed by state.
  ctx.fillStyle = body;
  if (f.state === 'block') {
    // Guard up: forearms crossed in front.
    ctx.save();
    ctx.translate(dir * 10, headY + 34);
    ctx.rotate(dir * -0.9);
    roundRect(ctx, -5, -6, 10, 40, 5);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(dir * 16, headY + 40);
    ctx.rotate(dir * -0.5);
    roundRect(ctx, -5, -6, 10, 36, 5);
    ctx.fill();
    ctx.restore();
    // Block shield glint.
    ctx.strokeStyle = 'rgba(159, 216, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(dir * 30, headY + 44, 22, -1.2, 1.2);
    ctx.stroke();
  } else if (f.state === 'attack' && f.move) {
    if (f.move.id === 'jab' && moveIsActive(f.move, f.moveFrame)) {
      // Jab: fist punched straight forward.
      ctx.save();
      ctx.translate(dir * 20, headY + 36);
      roundRect(ctx, 0, -6, 46, 12, 6);
      ctx.fill();
      ctx.fillStyle = trim;
      ctx.beginPath();
      ctx.arc(dir * 48, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (f.move.id === 'special') {
      // Special: both arms thrust forward, glow at the palms.
      ctx.save();
      ctx.translate(dir * 18, headY + 38);
      roundRect(ctx, 0, -6, 34, 12, 6);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = d.glow;
      ctx.beginPath();
      ctx.arc(dir * 56, headY + 38, 10 + Math.sin(f.moveFrame * 0.8) * 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Wind-up / recovery guard.
      ctx.save();
      ctx.translate(dir * 8, headY + 36);
      ctx.rotate(dir * -0.6);
      roundRect(ctx, -5, -6, 10, 34, 5);
      ctx.fill();
      ctx.restore();
    }
  } else {
    // Idle / walk guard.
    ctx.save();
    ctx.translate(dir * 10, headY + 34);
    ctx.rotate(dir * -0.4 + Math.sin(f.walkCycle * 0.2) * 0.05);
    roundRect(ctx, -5, -6, 10, 32, 5);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(-dir * 6, headY + 40);
    ctx.rotate(dir * 0.3);
    roundRect(ctx, -5, -6, 10, 30, 5);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Ground shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(f.x, ARENA.floor + 8, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Fireballs and dash trails. */
export function drawProjectiles(ctx, world) {
  for (const proj of world.projectiles) {
    const glow = ctx.createRadialGradient(proj.x, proj.y, 2, proj.x, proj.y, 30);
    glow.addColorStop(0, 'rgba(255, 240, 180, 0.95)');
    glow.addColorStop(0.4, proj.color);
    glow.addColorStop(1, 'rgba(255, 122, 60, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(proj.x, proj.y, 16, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Hit sparks and embers: short-lived star bursts with a bright core. */
export function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const alpha = 1 - p.age / p.life;
    // Glow core.
    ctx.globalAlpha = alpha * 0.55;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 2.4, 0, Math.PI * 2);
    ctx.fill();
    // Spark cross, long arms so the hit reads at a glance.
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x - p.size * 3, p.y);
    ctx.lineTo(p.x + p.size * 3, p.y);
    ctx.moveTo(p.x, p.y - p.size * 3);
    ctx.lineTo(p.x, p.y + p.size * 3);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
