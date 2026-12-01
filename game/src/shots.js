// VOLT VAULT — shots.js
// One job: screenshot presets. ?shot=start|play|risk|over&seed=N sets up
// a fixed, deterministic scene through the game's own state — title, a
// busy mid-wave, a high-risk overload moment, and game over with the
// final score. The screenshots are real renders of the running game.

import { makeSentinel, makeCell } from './entities.js';
import { startWave } from './waves.js';

function placeCells(game, spots) {
  for (const [kind, x, y] of spots) {
    game.waves.cells.push(makeCell(kind, x, y));
  }
}

function placeSentinel(game, kind, x, y) {
  const s = makeSentinel(kind, x, y, 1.1);
  game.waves.sentinels.push(s);
  return s;
}

export function applyShot(game, shot) {
  const p = game.player;
  if (shot === 'start') {
    // Title screen over a live vault: a few sentinels drifting, cells lit.
    game.mode = 'title';
    game.waves.wave = 1;
    game.waves.quota = 8;
    placeCells(game, [
      ['cell', 300, 200], ['cell', 350, 200], ['cell', 400, 200],
      ['cell', 620, 380], ['cell', 660, 420], ['overload', 700, 180],
    ]);
    placeSentinel(game, 'chaser', 220, 420);
    placeSentinel(game, 'orbiter', 760, 420);
    return;
  }

  if (shot === 'play') {
    // Cover: wave 4 in full flight — score, combo x6, 2 hulls, all three
    // sentinel kinds, cells in patterns, player mid-dash with a trail.
    game.mode = 'play';
    game.score = 12480;
    game.best = 18240;
    game.lives = 2;
    game.combo = 6;
    game.comboTimer = 1.9;
    game.stats.bestCombo = 6;
    game.stats.cellsCollected = 47;
    game.stats.dashKills = 5;
    game.stats.nearMisses = 9;
    game.waves.wave = 4;
    game.waves.quota = 14;
    game.waves.collected = 9;
    game.waves.surgeTimer = 9;
    p.x = 470;
    p.y = 300;
    p.faceX = 1;
    p.faceY = -0.2;
    p.dashTimer = 0.08;
    p.dashDirX = 0.9;
    p.dashDirY = -0.4;
    p.trail = [
      { x: 470, y: 300 }, { x: 440, y: 312 }, { x: 412, y: 322 },
      { x: 386, y: 330 }, { x: 362, y: 336 }, { x: 340, y: 340 },
      { x: 320, y: 343 }, { x: 302, y: 345 },
    ];
    placeCells(game, [
      ['cell', 560, 240], ['cell', 604, 240], ['cell', 648, 240], ['cell', 692, 240],
      ['cell', 300, 430], ['cell', 340, 470], ['cell', 380, 430],
      ['cell', 700, 460], ['cell', 740, 420], ['overload', 780, 300],
    ]);
    placeSentinel(game, 'chaser', 250, 220);
    placeSentinel(game, 'chaser', 830, 480);
    placeSentinel(game, 'orbiter', 680, 150);
    placeSentinel(game, 'zigzag', 180, 480);
    placeSentinel(game, 'zigzag', 820, 180);
    game.popups.push({ x: 560, y: 210, text: 'CELL +60', color: '#ffd166', life: 0.7, maxLife: 0.9 });
    game.popups.push({ x: 300, y: 400, text: 'NEAR MISS +25', color: '#f4f1ff', life: 0.8, maxLife: 0.9 });
    game.log('Wave 4 — collect 14 volt cells. 10 sentinels in the vault.');
    game.log('Near miss! +25 — the chaser brushed past.');
    return;
  }

  if (shot === 'risk') {
    // The risk-reward moment: combo x8, an overload cell glowing beside
    // a chaser, dash ready, score climbing — the game's signature trade.
    game.mode = 'play';
    game.score = 21930;
    game.best = 21930;
    game.lives = 3;
    game.combo = 8;
    game.comboTimer = 2.2;
    game.stats.bestCombo = 8;
    game.stats.cellsCollected = 73;
    game.stats.dashKills = 11;
    game.stats.nearMisses = 14;
    game.waves.wave = 5;
    game.waves.quota = 16;
    game.waves.collected = 12;
    game.waves.surgeWarn = 0.9;
    p.x = 600;
    p.y = 360;
    p.faceX = 1;
    p.faceY = 0;
    p.trail = [
      { x: 600, y: 360 }, { x: 570, y: 360 }, { x: 542, y: 360 }, { x: 516, y: 360 },
    ];
    placeCells(game, [
      ['cell', 420, 250], ['cell', 464, 250], ['cell', 508, 250],
      ['cell', 380, 460], ['cell', 700, 200], ['cell', 740, 240],
      ['overload', 830, 360],
    ]);
    placeSentinel(game, 'chaser', 700, 300);
    placeSentinel(game, 'chaser', 300, 180);
    placeSentinel(game, 'orbiter', 480, 480);
    placeSentinel(game, 'zigzag', 880, 460);
    game.popups.push({ x: 830, y: 310, text: 'OVERLOAD +400', color: '#ff2e63', life: 0.8, maxLife: 0.9 });
    game.log('Warning — border surge incoming!');
    game.log('Combo x8! The overload cell pays 5x — grab it if you dare.');
    return;
  }

  if (shot === 'over') {
    // Game over: final score big, wave reached, run stats, restart prompt.
    game.mode = 'over';
    game.score = 18240;
    game.best = 18240;
    game.lives = 0;
    game.combo = 1;
    game.deathReason = 'CHASER SENTINEL';
    game.stats.cellsCollected = 61;
    game.stats.overloadCollected = 7;
    game.stats.bestCombo = 8;
    game.stats.dashKills = 8;
    game.stats.nearMisses = 12;
    game.stats.wavesCleared = 5;
    game.waves.wave = 6;
    game.waves.quota = 18;
    game.waves.collected = 4;
    p.x = 480;
    p.y = 300;
    placeCells(game, [
      ['cell', 300, 220], ['cell', 650, 420], ['overload', 700, 220],
    ]);
    placeSentinel(game, 'chaser', 480, 260);
    placeSentinel(game, 'orbiter', 760, 420);
    game.log('Game over — final score 18240, wave 6.');
    return;
  }
}
