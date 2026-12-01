// VOLT VAULT — render.js
// One job: draw everything — arena, entities, HUD, title, pause and
// game-over screens — on the 1280x800 canvas. The arena (960x600) sits
// centred with a HUD band above it, so the score, lives and wave are
// always visible at a glance, even when the action is dense.

import { ARENA_W, ARENA_H, VIEW_W, VIEW_H, COLORS, SCORING } from './config.js';

export const OX = (VIEW_W - ARENA_W) / 2; // 160
export const OY = (VIEW_H - ARENA_H) / 2; // 100

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'center', weight = 700, font = 'system-ui, sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function drawStarfield(ctx, stars, time) {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const s of stars) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(time * s.tw + s.ph));
    ctx.globalAlpha = tw * s.a;
    ctx.fillStyle = s.c;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

function drawArena(ctx, game, time) {
  const w = game.waves;
  const surging = w.surgeActive > 0;
  const warning = w.surgeWarn > 0 && Math.floor(time * 6) % 2 === 0;
  // Floor.
  const grad = ctx.createLinearGradient(0, OY, 0, OY + ARENA_H);
  grad.addColorStop(0, COLORS.bgEdge);
  grad.addColorStop(1, COLORS.bg);
  ctx.fillStyle = grad;
  ctx.fillRect(OX, OY, ARENA_W, ARENA_H);
  // Grid.
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = OX + 40; x < OX + ARENA_W; x += 40) {
    ctx.moveTo(x, OY);
    ctx.lineTo(x, OY + ARENA_H);
  }
  for (let y = OY + 40; y < OY + ARENA_H; y += 40) {
    ctx.moveTo(OX, y);
    ctx.lineTo(OX + ARENA_W, y);
  }
  ctx.stroke();
  // Border: violet normally, flashing red while the surge warns or bites.
  ctx.lineWidth = surging || warning ? 6 : 3;
  ctx.strokeStyle = surging || warning ? COLORS.borderSurge : COLORS.border;
  ctx.shadowColor = surging || warning ? COLORS.borderSurge : COLORS.border;
  ctx.shadowBlur = surging ? 26 : 10;
  ctx.strokeRect(OX, OY, ARENA_W, ARENA_H);
  ctx.shadowBlur = 0;
  if (surging) {
    text(ctx, '⚡ SURGE — BORDER IS LIVE ⚡', VIEW_W / 2, OY + ARENA_H + 16, 20, COLORS.danger, 'center', 800);
  } else if (warning) {
    text(ctx, '⚠ BORDER SURGE INCOMING ⚠', VIEW_W / 2, OY + ARENA_H + 16, 20, COLORS.danger, 'center', 800);
  }
}

function drawCells(ctx, game, time) {
  for (const c of game.waves.cells) {
    const pulse = 1 + 0.18 * Math.sin(time * 4 + c.bobPhase);
    const x = OX + c.x;
    const y = OY + c.y + Math.sin(time * 2 + c.bobPhase) * 2;
    const isOver = c.kind === 'overload';
    const col = isOver ? COLORS.overload : COLORS.cell;
    const core = isOver ? COLORS.overloadCore : COLORS.cellCore;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.shadowColor = col;
    ctx.shadowBlur = isOver ? 22 : 12;
    ctx.fillStyle = col;
    const r = c.radius * pulse;
    ctx.fillRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
    ctx.shadowBlur = 0;
    ctx.fillStyle = core;
    ctx.fillRect(-r * 0.34, -r * 0.34, r * 0.68, r * 0.68);
    ctx.restore();
    if (isOver) {
      text(ctx, '5×', x, y - 24, 13, COLORS.overload, 'center', 800);
    }
  }
}

function drawSentinel(ctx, s, time) {
  const x = OX + s.x;
  const y = OY + s.y;
  const col = s.kind === 'chaser' ? COLORS.chaser
    : s.kind === 'orbiter' ? COLORS.orbiter : COLORS.zigzag;
  ctx.save();
  ctx.translate(x, y);
  ctx.shadowColor = col;
  ctx.shadowBlur = s.flash > 0 ? 4 : 16;
  ctx.fillStyle = s.flash > 0 ? '#ffffff' : col;
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.5;
  if (s.kind === 'chaser') {
    // Spiked disc: a circle with teeth — the threat you read first.
    ctx.beginPath();
    const teeth = 8;
    for (let i = 0; i <= teeth * 2; i++) {
      const a = (i / (teeth * 2)) * Math.PI * 2 + time * 0.6;
      const r = i % 2 === 0 ? s.radius + 5 : s.radius - 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a0013';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.kind === 'orbiter') {
    // Ring with an orbiting eye.
    ctx.beginPath();
    ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d0033';
    ctx.beginPath();
    ctx.arc(0, 0, s.radius - 7, 0, Math.PI * 2);
    ctx.fill();
    const a = time * 2.4;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * (s.radius - 7), Math.sin(a) * (s.radius - 7), 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Zig-zag: a diamond with a jagged core.
    ctx.rotate(Math.sin(time * 3 + s.phase) * 0.25);
    ctx.beginPath();
    ctx.moveTo(0, -s.radius - 4);
    ctx.lineTo(s.radius, 0);
    ctx.lineTo(0, s.radius + 4);
    ctx.lineTo(-s.radius, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fff3c4';
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(-3, -6);
    ctx.lineTo(2, 4);
    ctx.lineTo(8, -2);
    ctx.stroke();
  }
  ctx.restore();
  // Kind label, small but legible — the player learns the patterns.
  const label = s.kind === 'chaser' ? 'CHASER' : s.kind === 'orbiter' ? 'ORBITER' : 'ZIG-ZAG';
  text(ctx, label, x, y + s.radius + 13, 10, col, 'center', 700);
}

function drawPlayer(ctx, p, time) {
  // Dash trail, fading.
  for (let i = p.trail.length - 1; i >= 1; i--) {
    const t = p.trail[i];
    const a = (1 - i / p.trail.length) * 0.5;
    ctx.globalAlpha = a;
    ctx.fillStyle = COLORS.dashTrail;
    ctx.beginPath();
    ctx.arc(OX + t.x, OY + t.y, p.radius * (1 - i / p.trail.length) + 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const x = OX + p.x;
  const y = OY + p.y;
  const blink = p.shieldTimer > 0 && Math.floor(time * 10) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;
  ctx.shadowColor = COLORS.player;
  ctx.shadowBlur = 22;
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.arc(x, y, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.playerCore;
  ctx.beginPath();
  ctx.arc(x, y, p.radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
  // Facing tick.
  ctx.strokeStyle = COLORS.playerCore;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + p.faceX * (p.radius + 9), y + p.faceY * (p.radius + 9));
  ctx.stroke();
  ctx.globalAlpha = 1;
  if (p.shieldTimer > 0) {
    ctx.strokeStyle = 'rgba(61, 255, 158, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, p.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Dash cooldown ring.
  const frac = 1 - Math.max(0, p.dashCooldown) / 1.2;
  ctx.strokeStyle = frac >= 1 ? COLORS.ok : 'rgba(168, 159, 208, 0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, p.radius + 13, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
  ctx.stroke();
}

function drawParticles(ctx, game) {
  for (const pt of game.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(OX + pt.x - pt.size / 2, OY + pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, game) {
  for (const p of game.popups) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = a;
    text(ctx, p.text, OX + p.x, OY + p.y - (1 - a) * 24, 18, p.color, 'center', 800);
  }
  ctx.globalAlpha = 1;
}

// --- HUD -----------------------------------------------------------------

function drawHud(ctx, game) {
  // Top band: lives left, score centre, wave right.
  // Lives / hulls.
  text(ctx, 'HULL', 44, 30, 13, COLORS.dim, 'left', 700);
  for (let i = 0; i < 3; i++) {
    const x = 44 + i * 30;
    const y = 56;
    ctx.fillStyle = i < game.lives ? COLORS.danger : 'rgba(168, 159, 208, 0.25)';
    ctx.beginPath();
    ctx.moveTo(x, y + 5);
    ctx.bezierCurveTo(x - 9, y - 4, x - 4, y - 12, x, y - 5);
    ctx.bezierCurveTo(x + 4, y - 12, x + 9, y - 4, x, y + 5);
    ctx.fill();
  }
  text(ctx, `×${game.lives}`, 44 + 3 * 30 + 6, 54, 18, COLORS.text, 'left', 800);

  // Score, centre, biggest text on the screen. The combo multiplier
  // rides beside the number; the combo timer bar sits under it and the
  // best score under that — no two lines share a y.
  text(ctx, 'SCORE', VIEW_W / 2, 20, 12, COLORS.dim, 'center', 700);
  const scoreText = String(game.score).padStart(6, '0');
  ctx.font = `800 32px system-ui, sans-serif`;
  const scoreW = ctx.measureText(scoreText).width;
  text(ctx, scoreText, VIEW_W / 2, 48, 32, COLORS.gold, 'center', 800);
  if (game.combo > 1) {
    text(ctx, `×${game.combo}`, VIEW_W / 2 + scoreW / 2 + 34, 48, 22, game.combo >= 6 ? COLORS.overload : COLORS.cell, 'center', 800);
  }

  // Combo timer bar under the score.
  const comboFrac = game.combo > 1 ? Math.max(0, game.comboTimer / SCORING.comboWindow) : 0;
  const barW = 220;
  const barX = VIEW_W / 2 - barW / 2;
  ctx.fillStyle = 'rgba(168, 159, 208, 0.25)';
  rr(ctx, barX, 66, barW, 7, 3.5);
  ctx.fill();
  if (game.combo > 1) {
    ctx.fillStyle = game.combo >= 6 ? COLORS.overload : COLORS.cell;
    rr(ctx, barX, 66, barW * comboFrac, 7, 3.5);
    ctx.fill();
  }
  text(ctx, `BEST ${String(game.best).padStart(6, '0')}`, VIEW_W / 2, 88, 12, COLORS.dim, 'center', 700);

  // Wave, right.
  text(ctx, 'WAVE', VIEW_W - 44, 30, 13, COLORS.dim, 'right', 700);
  text(ctx, String(game.waves.wave), VIEW_W - 44, 58, 34, COLORS.text, 'right', 800);
  const remaining = Math.max(0, game.waves.quota - game.waves.collected);
  text(ctx, `${remaining} cells to clear`, VIEW_W - 44, 84, 13, COLORS.cell, 'right', 700);

  // Bottom band: dash hint + event log.
  const dashReady = game.player.dashCooldown <= 0;
  text(ctx, dashReady ? 'DASH READY — SPACE / CLICK' : 'DASH RECHARGING…', 44, VIEW_H - 34, 14, dashReady ? COLORS.ok : COLORS.dim, 'left', 700);
  text(ctx, 'P pause · M mute · R restart', VIEW_W - 44, VIEW_H - 34, 14, COLORS.dim, 'right', 600);
  // Event log, last two lines, bottom centre.
  const logs = game.logLines.slice(-2);
  logs.forEach((line, i) => {
    text(ctx, line, VIEW_W / 2, VIEW_H - 58 + i * 18, 13, COLORS.dim, 'center', 600);
  });
}

function dimScreen(ctx, alpha) {
  ctx.fillStyle = `rgba(6, 3, 16, ${alpha})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawTitle(ctx, game) {
  dimScreen(ctx, 0.55);
  text(ctx, 'VOLT VAULT', VIEW_W / 2, 210, 84, COLORS.player, 'center', 900);
  text(ctx, 'an original arcade game', VIEW_W / 2, 268, 20, COLORS.dim, 'center', 600);
  text(ctx, 'ONE RULE: grab the volts, dodge the sentinels.', VIEW_W / 2, 330, 24, COLORS.text, 'center', 700);
  text(ctx, 'Chain cells to raise your COMBO ×8 — red OVERLOAD cells pay 5×', VIEW_W / 2, 366, 18, COLORS.cell, 'center', 600);
  text(ctx, 'DASH through sentinels to smash them (+50) — but a touch costs a hull.', VIEW_W / 2, 394, 18, COLORS.text, 'center', 600);
  text(ctx, 'WASD / ARROWS move · SPACE or CLICK dash · P pause · M mute', VIEW_W / 2, 452, 18, COLORS.dim, 'center', 600);
  const blink = Math.floor(game.time * 2) % 2 === 0;
  if (blink) text(ctx, '▶  PRESS ENTER OR CLICK TO START  ◀', VIEW_W / 2, 520, 26, COLORS.gold, 'center', 800);
  if (game.best > 0) text(ctx, `BEST SCORE ${game.best}`, VIEW_W / 2, 566, 16, COLORS.dim, 'center', 700);
  text(ctx, '3 hulls · waves escalate · border surges from wave 3', VIEW_W / 2, 610, 15, COLORS.dim, 'center', 600);
}

function drawPaused(ctx, game) {
  dimScreen(ctx, 0.6);
  text(ctx, 'PAUSED', VIEW_W / 2, 340, 56, COLORS.text, 'center', 900);
  text(ctx, 'P to resume · R to restart', VIEW_W / 2, 410, 20, COLORS.dim, 'center', 600);
}

function drawDeathFlash(ctx, game) {
  if (game.deathFlash > 0) {
    ctx.globalAlpha = Math.min(0.5, game.deathFlash * 0.5);
    ctx.fillStyle = COLORS.danger;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.globalAlpha = 1;
  }
  if (game.deathReason && game.mode === 'dying') {
    text(ctx, `DESTROYED BY ${game.deathReason}`, VIEW_W / 2, 300, 34, COLORS.danger, 'center', 900);
    text(ctx, 'respawning…', VIEW_W / 2, 344, 18, COLORS.text, 'center', 600);
  }
}

function drawGameOver(ctx, game) {
  dimScreen(ctx, 0.72);
  text(ctx, 'GAME OVER', VIEW_W / 2, 190, 72, COLORS.danger, 'center', 900);
  text(ctx, `destroyed by ${game.deathReason.toLowerCase()}`, VIEW_W / 2, 244, 18, COLORS.text, 'center', 600);
  text(ctx, 'FINAL SCORE', VIEW_W / 2, 320, 16, COLORS.dim, 'center', 700);
  text(ctx, String(game.score).padStart(6, '0'), VIEW_W / 2, 372, 64, COLORS.gold, 'center', 800);
  if (game.score >= game.best && game.score > 0) {
    text(ctx, '★ NEW BEST ★', VIEW_W / 2, 424, 20, COLORS.gold, 'center', 800);
  }
  const s = game.stats;
  text(ctx, `WAVE ${game.waves.wave}  ·  ${s.cellsCollected} cells  ·  best combo ×${s.bestCombo}  ·  ${s.dashKills} dash kills  ·  ${s.nearMisses} near misses`, VIEW_W / 2, 470, 18, COLORS.text, 'center', 600);
  const blink = Math.floor(game.time * 2) % 2 === 0;
  if (blink) text(ctx, '▶  PRESS R OR CLICK FOR AN INSTANT RESTART  ◀', VIEW_W / 2, 540, 24, COLORS.ok, 'center', 800);
  text(ctx, 'WASD move · SPACE dash · chain cells for combo', VIEW_W / 2, 590, 15, COLORS.dim, 'center', 600);
}

function drawBanner(ctx, game) {
  const w = game.waves;
  if (w.bannerTimer > 0 && w.banner) {
    const a = Math.min(1, w.bannerTimer / 0.5);
    ctx.globalAlpha = a;
    text(ctx, w.banner, VIEW_W / 2, OY + 90, 44, COLORS.text, 'center', 900);
    ctx.globalAlpha = 1;
  }
}

export function render(ctx, game) {
  const time = game.time;
  drawStarfield(ctx, game.stars, time);
  drawArena(ctx, game, time);
  drawCells(ctx, game, time);
  for (const s of game.waves.sentinels) drawSentinel(ctx, s, time);
  if (game.mode !== 'title') drawPlayer(ctx, game.player, time);
  drawParticles(ctx, game);
  drawPopups(ctx, game);
  drawHud(ctx, game);
  drawBanner(ctx, game);
  drawDeathFlash(ctx, game);
  if (game.mode === 'title') drawTitle(ctx, game);
  else if (game.mode === 'paused') drawPaused(ctx, game);
  else if (game.mode === 'over') drawGameOver(ctx, game);
}
