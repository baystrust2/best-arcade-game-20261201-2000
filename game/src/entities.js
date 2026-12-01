// VOLT VAULT — entities.js
// One job: the things that live in the arena — the player spark, the
// three sentinel kinds, volt cells, floating score popups and particles —
// and how each one moves. No rendering here; render.js draws them.

import { ARENA_W, ARENA_H, PLAYER, SENTINEL, COLORS } from './config.js';
import { range, pointAway } from './random.js';

export function makePlayer() {
  return {
    x: ARENA_W / 2,
    y: ARENA_H / 2,
    vx: 0,
    vy: 0,
    radius: PLAYER.radius,
    faceX: 1,
    faceY: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 1,
    dashDirY: 0,
    shieldTimer: 0,
    trail: [], // past positions, drawn as a fading tail
    alive: true,
  };
}

export function makeSentinel(kind, x, y, speedMul) {
  const base = kind === 'chaser' ? SENTINEL.chaserSpeed
    : kind === 'orbiter' ? SENTINEL.orbiterSpeed
    : SENTINEL.zigzagSpeed;
  return {
    kind,
    x, y,
    vx: 0, vy: 0,
    radius: SENTINEL.radius,
    speed: base * speedMul,
    // Orbiter: angle around the arena centre. Zigzag: sine phase.
    angle: Math.atan2(y - ARENA_H / 2, x - ARENA_W / 2),
    orbitR: Math.hypot(x - ARENA_W / 2, y - ARENA_H / 2),
    phase: range(Math.random, 0, Math.PI * 2),
    seedDir: Math.random() < 0.5 ? 1 : -1,
    nearMissed: false,
    flash: 0,
  };
}

export function makeCell(kind, x, y) {
  return {
    kind, // 'cell' (amber, 10 x combo) or 'overload' (red, 50 x combo)
    x, y,
    radius: kind === 'overload' ? 12 : 10,
    born: 0, // age in seconds, drives the pulse
    bobPhase: Math.random() * Math.PI * 2,
  };
}

export function makePopup(x, y, text, color) {
  return { x, y, text, color, life: 0.9, maxLife: 0.9 };
}

export function makeParticle(x, y, vx, vy, color, life, size) {
  return { x, y, vx, vy, color, life, maxLife: life, size };
}

// --- movement ------------------------------------------------------------

// Player: accelerate toward the input vector, damp when idle, clamp to
// the arena. During a dash the velocity is fixed and invulnerable.
export function stepPlayer(p, mv, dt) {
  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    p.vx = p.dashDirX * PLAYER.dashSpeed;
    p.vy = p.dashDirY * PLAYER.dashSpeed;
  } else {
    p.vx += mv.x * PLAYER.accel * dt;
    p.vy += mv.y * PLAYER.accel * dt;
    const damp = Math.exp(-PLAYER.damping * dt);
    p.vx *= damp;
    p.vy *= damp;
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > PLAYER.maxSpeed) {
      p.vx = (p.vx / sp) * PLAYER.maxSpeed;
      p.vy = (p.vy / sp) * PLAYER.maxSpeed;
    }
    if (mv.x !== 0 || mv.y !== 0) {
      p.faceX = mv.x;
      p.faceY = mv.y;
    }
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(p.radius, Math.min(ARENA_W - p.radius, p.x));
  p.y = Math.max(p.radius, Math.min(ARENA_H - p.radius, p.y));
  if (p.dashCooldown > 0) p.dashCooldown -= dt;
  if (p.shieldTimer > 0) p.shieldTimer -= dt;
  // Trail: newest first, capped; render fades it.
  p.trail.unshift({ x: p.x, y: p.y });
  if (p.trail.length > 14) p.trail.pop();
}

// Start a dash in the current move direction (or facing, if idle).
export function startDash(p, mv) {
  if (p.dashCooldown > 0 || p.dashTimer > 0) return false;
  let dx = mv.x;
  let dy = mv.y;
  if (dx === 0 && dy === 0) {
    dx = p.faceX;
    dy = p.faceY;
  }
  const len = Math.hypot(dx, dy) || 1;
  p.dashDirX = dx / len;
  p.dashDirY = dy / len;
  p.dashTimer = PLAYER.dashTime;
  p.dashCooldown = PLAYER.dashCooldown;
  return true;
}

// Sentinels: three patterns a player can read at a glance.
// Chaser steers at the player; orbiter circles the centre; zig-zagger
// charges across with a sine wobble.
export function stepSentinel(s, player, dt, time) {
  if (s.flash > 0) s.flash -= dt;
  if (s.kind === 'chaser') {
    const dx = player.x - s.x;
    const dy = player.y - s.y;
    const d = Math.hypot(dx, dy) || 1;
    s.vx = (dx / d) * s.speed;
    s.vy = (dy / d) * s.speed;
  } else if (s.kind === 'orbiter') {
    s.angle += (s.speed / Math.max(60, s.orbitR)) * dt * s.seedDir;
    const cx = ARENA_W / 2;
    const cy = ARENA_H / 2;
    const tx = cx + Math.cos(s.angle) * s.orbitR;
    const ty = cy + Math.sin(s.angle) * s.orbitR;
    s.vx = (tx - s.x) * 6;
    s.vy = (ty - s.y) * 6;
  } else {
    // Zig-zag: sweep horizontally, sine vertically, bounce off walls.
    if (s.vx === 0 && s.vy === 0) {
      s.vx = s.seedDir * s.speed;
      s.vy = 0;
    }
    s.vy = Math.sin(time * 3.2 + s.phase) * s.speed * 0.85;
    if (s.x < 30) s.vx = Math.abs(s.vx);
    if (s.x > ARENA_W - 30) s.vx = -Math.abs(s.vx);
  }
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.x = Math.max(s.radius, Math.min(ARENA_W - s.radius, s.x));
  s.y = Math.max(s.radius, Math.min(ARENA_H - s.radius, s.y));
}

// Spawn sentinels for a wave at the arena edges, away from the player.
export function spawnWaveSentinels(rng, spec, player) {
  const out = [];
  const kinds = [
    ...Array(spec.chasers).fill('chaser'),
    ...Array(spec.orbiters).fill('orbiter'),
    ...Array(spec.zigzags).fill('zigzag'),
  ];
  for (const kind of kinds) {
    let x;
    let y;
    const edge = Math.floor(rng() * 4);
    const m = SENTINEL.spawnMargin;
    if (edge === 0) { x = range(rng, m, ARENA_W - m); y = m; }
    else if (edge === 1) { x = range(rng, m, ARENA_W - m); y = ARENA_H - m; }
    else if (edge === 2) { x = m; y = range(rng, m, ARENA_H - m); }
    else { x = ARENA_W - m; y = range(rng, m, ARENA_H - m); }
    const p = pointAway(rng, player.x, player.y, 220, ARENA_W, ARENA_H, m);
    // Prefer the edge point unless it is too close to the player.
    const dx = x - player.x;
    const dy = y - player.y;
    if (dx * dx + dy * dy < 220 * 220) {
      x = p.x;
      y = p.y;
    }
    out.push(makeSentinel(kind, x, y, spec.speed));
  }
  return out;
}

// Spawn a cluster of cells: a small pattern (line, arc or ring) so the
// field reads as designed, not scattered noise. One overload cell per
// cluster, placed near the action.
export function spawnCellCluster(rng, player, sentinels, count) {
  const cells = [];
  const cx = range(rng, 90, ARENA_W - 90);
  const cy = range(rng, 90, ARENA_H - 90);
  const shape = Math.floor(rng() * 3);
  for (let i = 0; i < count; i++) {
    let x;
    let y;
    if (shape === 0) {
      // Row.
      x = cx + (i - count / 2) * 44;
      y = cy + Math.sin(i * 0.9) * 22;
    } else if (shape === 1) {
      // Arc.
      const a = (i / Math.max(1, count - 1)) * Math.PI * 1.2 - Math.PI * 0.6;
      x = cx + Math.cos(a) * 90;
      y = cy + Math.sin(a) * 70;
    } else {
      // Ring.
      const a = (i / count) * Math.PI * 2;
      x = cx + Math.cos(a) * 80;
      y = cy + Math.sin(a) * 80;
    }
    x = Math.max(36, Math.min(ARENA_W - 36, x));
    y = Math.max(36, Math.min(ARENA_H - 36, y));
    cells.push(makeCell('cell', x, y));
  }
  // Overload cell: red, 5x, spawned near the nearest sentinel — risk pays.
  if (sentinels.length > 0) {
    const s = sentinels[Math.floor(rng() * sentinels.length)];
    const a = rng() * Math.PI * 2;
    const x = Math.max(36, Math.min(ARENA_W - 36, s.x + Math.cos(a) * 90));
    const y = Math.max(36, Math.min(ARENA_H - 36, s.y + Math.sin(a) * 90));
    cells.push(makeCell('overload', x, y));
  } else {
    cells.push(makeCell('overload', cx, cy));
  }
  return cells;
}

export { COLORS };
