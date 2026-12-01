// VOLT VAULT — config.js
// One job: every tunable number, colour and wave table for the game.
// Nothing here runs; the other modules read these constants.

export const ARENA_W = 960;
export const ARENA_H = 600;
export const VIEW_W = 1280;
export const VIEW_H = 800;

// Player: a spark-runner orb. Acceleration gives same-frame response;
// damping keeps stops crisp instead of floaty.
export const PLAYER = {
  radius: 13,
  accel: 2600,
  maxSpeed: 330,
  damping: 6.5,
  dashSpeed: 900,
  dashTime: 0.16,
  dashCooldown: 1.2,
  respawnShield: 2.0,
};

// Sentinels: three readable movement patterns, unlocked wave by wave.
export const SENTINEL = {
  radius: 16,
  chaserSpeed: 118,
  orbiterSpeed: 150,
  zigzagSpeed: 165,
  spawnMargin: 70,
};

// Scoring: base cell 10, multiplied by the combo; overload cells pay 5x
// and are deliberately spawned close to sentinels — risk pays.
export const SCORING = {
  cellBase: 10,
  overloadBase: 50,
  maxCombo: 8,
  comboWindow: 2.5,
  nearMiss: 25,
  nearMissRange: 30,
  dashKill: 50,
  waveClear: 100,
};

export const LIVES_START = 3;

// Wave table: how each wave escalates. quota = cells to collect to clear.
// surgeFrom = first wave with electrified-border surge events.
export const WAVES = [
  { quota: 8,  chasers: 3, orbiters: 0, zigzags: 0, speed: 1.00, surgeFrom: 0 },
  { quota: 10, chasers: 3, orbiters: 2, zigzags: 0, speed: 1.06, surgeFrom: 0 },
  { quota: 12, chasers: 4, orbiters: 2, zigzags: 2, speed: 1.12, surgeFrom: 3 },
  { quota: 14, chasers: 4, orbiters: 3, zigzags: 3, speed: 1.18, surgeFrom: 3 },
  { quota: 16, chasers: 5, orbiters: 3, zigzags: 3, speed: 1.24, surgeFrom: 3 },
  { quota: 18, chasers: 5, orbiters: 4, zigzags: 4, speed: 1.30, surgeFrom: 3 },
];
// Waves past the table keep scaling: +1 sentinel of each kind every 2
// waves, +4% speed per wave, quota +2 per wave.
export function waveSpec(n) {
  if (n <= WAVES.length) return WAVES[n - 1];
  const last = WAVES[WAVES.length - 1];
  const extra = n - WAVES.length;
  return {
    quota: last.quota + extra * 2,
    chasers: last.chasers + Math.floor(extra / 2),
    orbiters: last.orbiters + Math.floor(extra / 2),
    zigzags: last.zigzags + Math.floor(extra / 2),
    speed: last.speed + extra * 0.04,
    surgeFrom: 3,
  };
}

// Neon-vault palette: dark violet field, cyan player, amber cells,
// red overloads, magenta sentinels — high contrast, eye on the threat.
export const COLORS = {
  bg: '#0b0618',
  bgEdge: '#150a2e',
  grid: 'rgba(124, 92, 255, 0.10)',
  border: '#7c5cff',
  borderSurge: '#ff2e63',
  player: '#22e6ff',
  playerCore: '#eafcff',
  dashTrail: 'rgba(34, 230, 255, 0.35)',
  cell: '#ffd166',
  cellCore: '#fff3c4',
  overload: '#ff2e63',
  overloadCore: '#ffd7e2',
  chaser: '#ff5c8a',
  orbiter: '#c77dff',
  zigzag: '#ff9f1c',
  text: '#f4f1ff',
  dim: '#a89fd0',
  gold: '#ffd166',
  danger: '#ff2e63',
  ok: '#3dff9e',
};
