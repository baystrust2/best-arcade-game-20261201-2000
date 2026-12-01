// VOLT VAULT — main.js
// One job: the game itself — state machine, loop, collisions, scoring,
// deaths and restarts. Rendering lives in render.js, waves in waves.js,
// movement in entities.js. The page loads this module only.

import { ARENA_W, ARENA_H, VIEW_W, VIEW_H, PLAYER, SCORING, LIVES_START, COLORS } from './config.js';
import { makeRng } from './random.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { makePlayer, stepPlayer, startDash, stepSentinel } from './entities.js';
import { makeWaveState, startWave, stepWaves, topUpCells } from './waves.js';
import { makeParticle, makePopup } from './entities.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const BEST_KEY = 'volt-vault-best';

function loadBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}
function saveBest(v) {
  try {
    localStorage.setItem(BEST_KEY, String(v));
  } catch {
    // Storage may be unavailable (hosted page); best score is a bonus.
  }
}

function makeStars(rng) {
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({
      x: rng() * VIEW_W,
      y: rng() * VIEW_H,
      size: rng() < 0.85 ? 1 : 2,
      a: 0.25 + rng() * 0.6,
      tw: 0.5 + rng() * 2,
      ph: rng() * Math.PI * 2,
      c: rng() < 0.7 ? '#cfc6ff' : '#22e6ff',
    });
  }
  return stars;
}

function makeGame(seed) {
  const rng = makeRng(seed);
  const game = {
    rng,
    seed,
    time: 0,
    mode: 'title', // title | play | dying | paused | over
    score: 0,
    best: loadBest(),
    lives: LIVES_START,
    combo: 1,
    comboTimer: 0,
    player: makePlayer(),
    waves: makeWaveState(),
    particles: [],
    popups: [],
    stars: makeStars(rng),
    deathFlash: 0,
    deathReason: '',
    deathTimer: 0,
    logLines: [],
    stats: {
      cellsCollected: 0,
      overloadCollected: 0,
      bestCombo: 1,
      dashKills: 0,
      nearMisses: 0,
      wavesCleared: 0,
    },
    audio: makeAudio(),
    shake: 0,
  };
  // `this` (not a closure over the local object) so startRun can swap
  // the game's state in place and logging still lands on the live game.
  game.log = function (line) {
    this.logLines.push(line);
    if (this.logLines.length > 6) this.logLines.shift();
    if (statusEl) statusEl.textContent = line;
  };
  return game;
}

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed') || 7);
const game = makeGame(seedParam);
const input = makeInput(canvas);

// --- scoring ---------------------------------------------------------------

function addScore(game, base, x, y, label) {
  const pts = base * game.combo;
  game.score += pts;
  game.popups.push(makePopup(x, y, `${label} +${pts}`, COLORS.gold));
  return pts;
}

function burst(game, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    game.particles.push(makeParticle(x, y, Math.cos(a) * v, Math.sin(a) * v, color, 0.5 + Math.random() * 0.4, 2 + Math.random() * 3));
  }
}

// --- death -----------------------------------------------------------------

function die(game, reason) {
  if (game.mode !== 'play' || game.player.shieldTimer > 0 || game.player.dashTimer > 0) return;
  game.lives -= 1;
  game.combo = 1;
  game.comboTimer = 0;
  game.deathReason = reason;
  game.deathFlash = 1;
  game.shake = 14;
  game.audio.death();
  burst(game, game.player.x, game.player.y, COLORS.player, 26, 260);
  burst(game, game.player.x, game.player.y, COLORS.danger, 18, 200);
  game.log(`Destroyed by ${reason}! ${game.lives} hull${game.lives === 1 ? '' : 's'} left.`);
  if (game.lives <= 0) {
    game.mode = 'over';
    game.audio.gameOver();
    if (game.score > game.best) {
      game.best = game.score;
      saveBest(game.best);
    }
    game.log(`Game over — final score ${game.score}, wave ${game.waves.wave}.`);
  } else {
    game.mode = 'dying';
    game.deathTimer = 1.4;
    game.player.x = ARENA_W / 2;
    game.player.y = ARENA_H / 2;
    game.player.vx = 0;
    game.player.vy = 0;
    game.player.trail = [];
    game.player.shieldTimer = PLAYER.respawnShield;
  }
}

// --- collisions ------------------------------------------------------------

function collide(game) {
  const p = game.player;
  const w = game.waves;
  // Cells.
  for (let i = w.cells.length - 1; i >= 0; i--) {
    const c = w.cells[i];
    const dx = c.x - p.x;
    const dy = c.y - p.y;
    const rr = c.radius + p.radius;
    if (dx * dx + dy * dy < rr * rr) {
      w.cells.splice(i, 1);
      w.collected += 1;
      game.stats.cellsCollected += 1;
      const isOver = c.kind === 'overload';
      if (isOver) {
        game.combo = Math.min(SCORING.maxCombo, game.combo + 2);
        game.stats.overloadCollected += 1;
        game.audio.overload();
        burst(game, c.x, c.y, COLORS.overload, 16, 220);
        addScore(game, SCORING.overloadBase, c.x, c.y - 10, 'OVERLOAD');
      } else {
        game.combo = Math.min(SCORING.maxCombo, game.combo + 1);
        game.audio.collect(game.combo);
        burst(game, c.x, c.y, COLORS.cell, 10, 160);
        addScore(game, SCORING.cellBase, c.x, c.y - 10, 'CELL');
      }
      game.comboTimer = SCORING.comboWindow;
      game.stats.bestCombo = Math.max(game.stats.bestCombo, game.combo);
      topUpCells(game);
    }
  }
  // Sentinels: dash destroys, touch destroys the player.
  for (let i = w.sentinels.length - 1; i >= 0; i--) {
    const s = w.sentinels[i];
    const dx = s.x - p.x;
    const dy = s.y - p.y;
    const d = Math.hypot(dx, dy);
    const rr = s.radius + p.radius;
    if (d < rr) {
      if (p.dashTimer > 0) {
        // Dash-smash: the sentinel dies, the player scores.
        w.sentinels.splice(i, 1);
        game.stats.dashKills += 1;
        game.audio.dash();
        burst(game, s.x, s.y, s.kind === 'chaser' ? COLORS.chaser : s.kind === 'orbiter' ? COLORS.orbiter : COLORS.zigzag, 20, 240);
        addScore(game, SCORING.dashKill, s.x, s.y - 14, 'DASH KILL');
        continue;
      }
      die(game, `${s.kind.toUpperCase()} SENTINEL`);
      if (game.mode !== 'play') return;
    } else if (d < rr + SCORING.nearMissRange && !s.nearMissed) {
      // Near miss: a sentinel brushed past without touching — pays.
      s.nearMissed = true;
      game.stats.nearMisses += 1;
      game.audio.nearMiss();
      addScore(game, SCORING.nearMiss, p.x, p.y - 26, 'NEAR MISS');
    } else if (d > rr + 90) {
      s.nearMissed = false;
    }
  }
  // Electrified border during a surge.
  if (w.surgeActive > 0) {
    const m = p.radius + 2;
    if (p.x < m || p.x > ARENA_W - m || p.y < m || p.y > ARENA_H - m) {
      die(game, 'WALL SURGE');
    }
  }
}

// --- flow ------------------------------------------------------------------

function startRun() {
  const keepBest = game.best;
  const fresh = makeGame(game.seed);
  // Keep the same objects the loop closes over.
  Object.assign(game, fresh, { best: keepBest, audio: game.audio });
  game.audio.unlock();
  game.mode = 'play';
  startWave(game, 1);
  game.log('Wave 1 — collect 8 volt cells. Good luck, runner.');
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;

  // Screenshot presets freeze the action: the scene renders live (pulses,
  // trails, HUD) but nothing moves, scores or dies, so the shot shows the
  // composed moment instead of whatever happened 1.5 s later.
  if (game.frozen) {
    ctx.save();
    render(ctx, game);
    ctx.restore();
    input.endFrame();
    requestAnimationFrame(frame);
    return;
  }

  const mv = input.moveVector();

  if (input.wasPressed('m')) {
    const muted = game.audio.toggleMute();
    game.log(muted ? 'Sound muted.' : 'Sound on.');
  }

  if (game.mode === 'title') {
    if (input.confirmPressed()) {
      game.audio.unlock();
      startRun();
    }
  } else if (game.mode === 'play') {
    if (input.wasPressed('p')) {
      game.mode = 'paused';
      game.log('Paused.');
    } else if (input.wasPressed('r')) {
      startRun();
    } else {
      if (input.dashPressed() && startDash(game.player, mv)) {
        game.audio.dash();
      }
      stepPlayer(game.player, mv, dt);
      for (const s of game.waves.sentinels) stepSentinel(s, game.player, dt, game.time);
      for (const c of game.waves.cells) c.born += dt;
      stepWaves(game, dt);
      collide(game);
      if (game.comboTimer > 0) {
        game.comboTimer -= dt;
        if (game.comboTimer <= 0) game.combo = 1;
      }
    }
  } else if (game.mode === 'dying') {
    game.deathTimer -= dt;
    game.deathFlash = Math.max(0, game.deathFlash - dt * 1.4);
    if (game.deathTimer <= 0) {
      game.mode = 'play';
      game.log('Back in the vault — hulls restored, combo reset.');
    }
  } else if (game.mode === 'paused') {
    if (input.wasPressed('p')) {
      game.mode = 'play';
      game.log('Resumed.');
    } else if (input.wasPressed('r')) {
      startRun();
    }
  } else if (game.mode === 'over') {
    if (input.wasPressed('r') || input.confirmPressed()) {
      startRun();
    }
  }

  // Particles and popups age in every mode.
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const pt = game.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.98;
    pt.vy *= 0.98;
    if (pt.life <= 0) game.particles.splice(i, 1);
  }
  for (let i = game.popups.length - 1; i >= 0; i--) {
    const p = game.popups[i];
    p.life -= dt;
    p.y -= 22 * dt;
    if (p.life <= 0) game.popups.splice(i, 1);
  }
  if (game.deathFlash > 0 && game.mode !== 'dying') game.deathFlash = Math.max(0, game.deathFlash - dt);
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 30);

  // Draw, with a small screen shake while dying.
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  render(ctx, game);
  ctx.restore();

  input.endFrame();
  requestAnimationFrame(frame);
}

// Screenshot presets (?shot=start|play|risk|over) set up a fixed scene
// through the game's own state — the shots are real renders of this code.
// A preset freezes gameplay so the composed moment is what is captured.
const shot = params.get('shot');
if (shot) {
  applyShot(game, shot);
  game.frozen = true;
}

// Expose the game for play-tests: window.__game lets a test drive it.
window.__game = game;
window.__startRun = startRun;

canvas.width = VIEW_W;
canvas.height = VIEW_H;
requestAnimationFrame(frame);
