// VOLT VAULT — waves.js
// One job: wave flow — when a wave starts, what it spawns, when it is
// cleared, and the surge event (electrified border) from wave 3 on.
// The game owns the score; this module owns the schedule.

import { waveSpec } from './config.js';
import { spawnWaveSentinels, spawnCellCluster } from './entities.js';

export function makeWaveState() {
  return {
    wave: 0,
    quota: 0, // cells to collect to clear the wave
    collected: 0,
    sentinels: [],
    cells: [],
    intermission: 0, // seconds left of the wave-clear breather
    surgeTimer: 14, // seconds until the next surge warning
    surgeWarn: 0, // seconds left of the telegraph
    surgeActive: 0, // seconds left of the electrified border
    banner: '', // big centre text, e.g. "WAVE 3"
    bannerTimer: 0,
  };
}

// Begin wave n: fresh sentinels, a quota of cells in clusters, a banner.
export function startWave(game, n) {
  const w = game.waves;
  const spec = waveSpec(n);
  w.wave = n;
  w.quota = spec.quota;
  w.collected = 0;
  w.sentinels = spawnWaveSentinels(game.rng, spec, game.player);
  w.cells = [];
  // Keep 6-9 cells on the field at a time, topped up as they are eaten.
  topUpCells(game);
  w.intermission = 0;
  w.surgeTimer = 14 + Math.min(6, n);
  w.surgeWarn = 0;
  w.surgeActive = 0;
  w.banner = `WAVE ${n}`;
  w.bannerTimer = 1.6;
  game.log(`Wave ${n} — collect ${spec.quota} volt cells. ${spec.chasers + spec.orbiters + spec.zigzags} sentinels in the vault.`);
}

// Top the field up to its target cell count with a fresh cluster.
export function topUpCells(game) {
  const w = game.waves;
  const target = Math.min(9, 5 + Math.floor(w.wave / 2));
  if (w.cells.length >= target) return;
  const fresh = spawnCellCluster(game.rng, game.player, w.sentinels, target - w.cells.length);
  for (const c of fresh) w.cells.push(c);
}

// Per-frame wave bookkeeping: surge timing, banner fade, wave-clear check.
// Returns 'cleared' when the quota is met, else null.
export function stepWaves(game, dt) {
  const w = game.waves;
  if (w.bannerTimer > 0) w.bannerTimer -= dt;
  if (w.intermission > 0) {
    w.intermission -= dt;
    if (w.intermission <= 0) startWave(game, w.wave + 1);
    return null;
  }
  // Surge: warn (flashing border, alarm), then the border is lethal.
  if (w.wave >= 3) {
    if (w.surgeActive > 0) {
      w.surgeActive -= dt;
      if (w.surgeActive <= 0) w.surgeTimer = 16;
    } else if (w.surgeWarn > 0) {
      w.surgeWarn -= dt;
      if (w.surgeWarn <= 0) {
        w.surgeActive = 3;
        game.audio.surgeWarn();
        game.log('SURGE! The border is live — stay clear!');
      }
    } else {
      w.surgeTimer -= dt;
      if (w.surgeTimer <= 0) {
        w.surgeWarn = 1.5;
        game.audio.surgeWarn();
        game.log('Warning — border surge incoming!');
      }
    }
  }
  if (w.collected >= w.quota) {
    const bonus = 100 * w.wave;
    game.score += bonus;
    game.stats.wavesCleared += 1;
    game.audio.waveClear();
    game.popups.push({
      x: game.player.x, y: game.player.y - 40,
      text: `WAVE ${w.wave} CLEAR  +${bonus}`, color: '#3dff9e',
      life: 1.4, maxLife: 1.4,
    });
    game.log(`Wave ${w.wave} clear! Bonus +${bonus}.`);
    w.banner = `WAVE ${w.wave} CLEAR  +${bonus}`;
    w.bannerTimer = 1.6;
    w.intermission = 2.2;
    w.surgeWarn = 0;
    w.surgeActive = 0;
    return 'cleared';
  }
  return null;
}
