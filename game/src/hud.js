// Ember Clash — the HUD: health bars, names, round timer, round pips, meter
// bars, centre banners and the title screen. All text is drawn with the
// canvas's built-in sans-serif font, so no font file is ever loaded.
import { ARENA, MAX_HP, MAX_METER, SCREEN_TITLE, SCREEN_MATCH_END, SCREEN_ROUND_END } from './config.js';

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
}

/** The title screen: logo, fighter cards, controls, and the call to fight. */
export function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(10, 6, 20, 0.45)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 76px sans-serif';
  ctx.fillText('EMBER CLASH', ARENA.width / 2, 130);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('A two-player fighting game · best of 3 · 60-second rounds', ARENA.width / 2, 168);

  // Fighter cards.
  drawFighterCard(ctx, 250, 210, world.p1.def, 'PLAYER 1', 'A / D move · W jump · S block', 'F jab · G heavy · H special');
  drawFighterCard(ctx, 710, 210, world.p2.def, 'PLAYER 2', '← / → move · ↑ jump · ↓ block', 'J jab · K heavy · L special');

  const pulse = 0.6 + Math.sin(world.time * 4) * 0.4;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Press any attack key or click to FIGHT', ARENA.width / 2, 480);
  ctx.globalAlpha = 1;
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#cfe8ef';
  ctx.fillText('Jab is fast and short · Heavy Kick is slow and long · Special costs 50 meter · Block beats strikes', ARENA.width / 2, 512);
}

function drawFighterCard(ctx, cx, y, def, player, moveLine, attackLine) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(cx - 150, y, 300, 190);
  ctx.strokeStyle = def.trim;
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - 150, y, 300, 190);
  ctx.fillStyle = def.body;
  ctx.beginPath();
  ctx.arc(cx, y + 52, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.trim;
  ctx.beginPath();
  ctx.moveTo(cx - 18, y + 34);
  ctx.lineTo(cx, y + 8);
  ctx.lineTo(cx + 18, y + 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(def.name, cx, y + 108);
  ctx.font = 'bold 14px sans-serif';
  ctx.fillStyle = def.trim;
  ctx.fillText(`${player} — ${def.title}`, cx, y + 130);
  ctx.fillStyle = '#cfe8ef';
  ctx.font = '14px sans-serif';
  ctx.fillText(moveLine, cx, y + 156);
  ctx.fillText(attackLine, cx, y + 178);
}
