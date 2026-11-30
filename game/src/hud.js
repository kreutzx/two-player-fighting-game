// Ember Clash — the HUD: health bars, names, round timer, round pips, meter
// bars, centre banners and the title screen. All text is drawn with the
// canvas's built-in sans-serif font, so no font file is ever loaded.
import { ARENA, MAX_HP, MAX_METER, SCREEN_TITLE, SCREEN_MATCH_END, SCREEN_ROUND_END, MODE_LADDER, MODE_TRAINING } from './config.js';
import { FIGHTER_DEFS, ROSTER } from './fighters.js';
import { LADDER_SIZE } from './ai.js';

function healthBar(ctx, x, y, w, h, hp, color, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#3a1520';
  ctx.fillRect(x, y, w, h);
  const fillW = (w * Math.max(0, hp)) / MAX_HP;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd166');
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - fillW, y, fillW, h);
  else ctx.fillRect(x, y, fillW, h);
  // Damage ticks every 25 hp.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  for (let i = 1; i < 4; i += 1) ctx.fillRect(x + (w * i) / 4 - 1, y, 2, h);
}

function meterBar(ctx, x, y, w, h, meter, color, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#12202a';
  ctx.fillRect(x, y, w, h);
  const fillW = (w * Math.max(0, meter)) / MAX_METER;
  ctx.fillStyle = meter >= 50 ? color : '#5a7d8a';
  if (flip) ctx.fillRect(x + w - fillW, y, fillW, h);
  else ctx.fillRect(x, y, fillW, h);
}

function roundPips(ctx, cx, y, won, color) {
  for (let i = 0; i < 2; i += 1) {
    ctx.beginPath();
    ctx.arc(cx + i * 22, y, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < won ? color : 'rgba(255, 255, 255, 0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

/** Health bars, timer, pips and meters across the top of the fight. */
export function drawHUD(ctx, world) {
  const { p1, p2 } = world;
  ctx.textBaseline = 'alphabetic';
  healthBar(ctx, 30, 26, 380, 22, p1.hp, p1.def.body, false);
  healthBar(ctx, ARENA.width - 410, 26, 380, 22, p2.hp, p2.def.body, true);

  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText(`${p1.def.name} · ${p1.def.title}`, 30, 72);
  ctx.textAlign = 'right';
  ctx.fillText(`${p2.def.name} · ${p2.def.title}`, ARENA.width - 30, 72);
  ctx.textAlign = 'center';

  // Round timer in a medallion.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.arc(ARENA.width / 2, 40, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(String(Math.ceil(world.timer)), ARENA.width / 2, 49);

  roundPips(ctx, ARENA.width / 2 - 62, 84, p1.roundsWon, p1.def.trim);
  roundPips(ctx, ARENA.width / 2 + 40, 84, p2.roundsWon, p2.def.trim);

  meterBar(ctx, 30, 82, 180, 10, p1.meter, p1.def.glow, false);
  meterBar(ctx, ARENA.width - 210, 82, 180, 10, p2.meter, p2.def.glow, true);
  ctx.font = 'bold 11px sans-serif';
  ctx.fillStyle = '#cfe8ef';
  ctx.textAlign = 'left';
  ctx.fillText(p1.meter >= 50 ? 'SPECIAL READY' : 'METER', 30, 106);
  ctx.textAlign = 'right';
  ctx.fillText(p2.meter >= 50 ? 'SPECIAL READY' : 'METER', ARENA.width - 30, 106);
  ctx.textAlign = 'center';

  // Centre banner: ROUND n / FIGHT! / K.O.! / winner.
  if (world.banner) {
    const big = world.screen === SCREEN_ROUND_END || world.screen === SCREEN_MATCH_END;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, 200, ARENA.width, big ? 110 : 80);
    ctx.fillStyle = big ? '#ffd166' : '#ffffff';
    ctx.font = `bold ${big ? 64 : 44}px sans-serif`;
    ctx.fillText(world.banner, ARENA.width / 2, big ? 268 : 258);
    if (world.bannerSub) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(world.bannerSub, ARENA.width / 2, big ? 296 : 282);
    }
  }

  // Mode tag under the timer medallion.
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#ffd166';
  if (world.mode === MODE_LADDER) ctx.fillText(`LADDER ${world.ladderRung + 1}/${LADDER_SIZE}`, ARENA.width / 2, 128);
  else if (world.mode === MODE_TRAINING) ctx.fillText('TRAINING — NO K.O.', ARENA.width / 2, 128);

  // Combo counter on the attacker's side while the string is alive.
  if (world.combo && world.combo.count >= 2) {
    const left = world.combo.by === world.p1;
    ctx.font = 'bold 30px sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.textAlign = left ? 'left' : 'right';
    ctx.fillText(`${world.combo.count} HITS!`, left ? 36 : ARENA.width - 36, 170);
    ctx.textAlign = 'center';
  }
}

/** The select screen: logo, the eight-fighter roster grid with both cursors,
 * the mode picker, the highlighted fighter's sheet, and the call to fight. */
export function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(10, 6, 20, 0.45)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 62px sans-serif';
  ctx.fillText('EMBER CLASH ARENA', ARENA.width / 2, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('8 fighters · 64 moves · 5 stages · best of 3 · 60-second rounds', ARENA.width / 2, 124);

  const cols = 4;
  const cardW = 216;
  const cardH = 108;
  const gapX = 16;
  const gapY = 14;
  const gridW = cols * cardW + (cols - 1) * gapX;
  const x0 = (ARENA.width - gridW) / 2;
  const y0 = 146;
  ROSTER.forEach((id, i) => {
    const def = FIGHTER_DEFS[id];
    const cx = x0 + (i % cols) * (cardW + gapX);
    const cy = y0 + Math.floor(i / cols) * (cardH + gapY);
    drawRosterCard(ctx, cx, cy, cardW, cardH, def, i === world.sel1, i === world.sel2 && world.mode !== MODE_LADDER);
  });

  // P1's highlighted fighter sheet.
  const d1 = FIGHTER_DEFS[ROSTER[world.sel1]];
  ctx.font = 'bold 17px sans-serif';
  ctx.fillStyle = d1.trim;
  const stats = `SPD ${blocks(d1.speedMul)}  POW ${blocks(d1.powerMul)}  RCH ${blocks(d1.reachMul)}`;
  ctx.fillText(`P1 · ${d1.name} — ${d1.title} · ${stats} · Special: ${d1.specialName} · Super: ${d1.superName}`, ARENA.width / 2, 412);

  // Mode picker: the current mode is lit.
  const modes = [['1', 'VERSUS', 'versus'], ['2', 'LADDER vs CPU', 'ladder'], ['3', 'TRAINING', 'training']];
  ctx.font = 'bold 18px sans-serif';
  let mx = ARENA.width / 2 - 250;
  for (const [key, label, id] of modes) {
    const w = ctx.measureText(`[${key}] ${label}`).width + 28;
    ctx.fillStyle = world.mode === id ? 'rgba(255, 209, 102, 0.9)' : 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(mx, 424, w, 30);
    ctx.fillStyle = world.mode === id ? '#1c1226' : '#cfe8ef';
    ctx.textAlign = 'left';
    ctx.fillText(`[${key}] ${label}`, mx + 14, 446);
    mx += w + 14;
  }
  ctx.textAlign = 'center';

  const pulse = 0.6 + Math.sin(world.time * 4) * 0.4;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Pick with A/D and ←/→ · press any attack key to FIGHT', ARENA.width / 2, 486);
  ctx.globalAlpha = 1;
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#cfe8ef';
  ctx.fillText('F jab · G heavy · ↓+F low jab · ↓+G sweep · air attacks · H special (50 meter) · H at full meter = SUPER', ARENA.width / 2, 514);
}

function blocks(mul) {
  const n = Math.max(1, Math.min(5, Math.round(mul * 3)));
  return '▮'.repeat(n) + '▯'.repeat(5 - n);
}

function drawRosterCard(ctx, x, y, w, h, def, isP1, isP2) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  if (isP1) {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 4;
    ctx.strokeRect(x - 3, y - 3, w + 6, h + 6);
  }
  if (isP2) {
    ctx.strokeStyle = '#5fe8ff';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
  }
  ctx.fillStyle = def.body;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + 32, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.trim;
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - 11, y + 20);
  ctx.lineTo(x + w / 2, y + 2);
  ctx.lineTo(x + w / 2 + 11, y + 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(`${def.name} · ${def.title}`, x + w / 2, y + 74);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = def.trim;
  ctx.fillText(def.specialName, x + w / 2, y + 94);
  if (isP1) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('P1', x + 8, y + 18);
    ctx.textAlign = 'center';
  }
  if (isP2) {
    ctx.fillStyle = '#5fe8ff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('P2', x + w - 8, y + 18);
    ctx.textAlign = 'center';
  }
}
