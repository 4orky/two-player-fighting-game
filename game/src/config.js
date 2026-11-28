// Ember Fists: Lantern Clash — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const ROUND = { time: 60, winsNeeded: 2, maxRounds: 3 };

export const FIGHTER = {
  width: 64,
  height: 150,
  walkSpeed: 260,
  jumpSpeed: 760,
  gravity: 2100,
  maxHealth: 100,
  maxMeter: 100,
  meterPerHitDealt: 14,
  meterPerHitTaken: 7,
  specialCost: 50,
  chipDamage: 0.2, // blocked hits still deal this fraction
};

/** One move: how long it lasts, when it can hit, how far it reaches, how hard it lands. */
export const MOVES = {
  punch: { startup: 0.08, active: 0.08, recover: 0.14, range: 78, damage: 6, hitstun: 0.28, blockstun: 0.16, knockback: 90, meter: 14 },
  kick: { startup: 0.14, active: 0.10, recover: 0.22, range: 104, damage: 10, hitstun: 0.42, blockstun: 0.24, knockback: 170, meter: 18 },
  sweep: { startup: 0.18, active: 0.10, recover: 0.30, range: 96, damage: 8, hitstun: 0.5, blockstun: 0.26, knockback: 210, meter: 16, crouchOnly: true },
  special: { startup: 0.18, active: 0.06, recover: 0.30, range: 0, damage: 12, hitstun: 0.5, blockstun: 0.3, knockback: 240, meter: 0, projectile: true },
};

export const PROJECTILE = { speed: 520, width: 34, height: 26, life: 1.6 };

/** The two fighters: same rules, different bodies, speeds and specials. */
export const FIGHTERS = {
  kiko: {
    id: 'kiko',
    name: 'KIKO',
    title: 'the Ember Fox',
    body: '#e8641f',
    dark: '#a83c10',
    accent: '#ffc53d',
    glow: '#ff7a2f',
    speedMul: 1.15,
    damageMul: 0.9,
    specialName: 'Ember Bolt',
    specialColor: '#ff8c2e',
    blurb: 'A lantern-spirit fox who learned to box by chasing fireflies. Fast feet, quick paws, a bolt of ember for anyone who keeps their distance.',
  },
  moss: {
    id: 'moss',
    name: 'MOSS',
    title: 'the Stone Toad',
    body: '#5da24a',
    dark: '#33591f',
    accent: '#c9f24b',
    glow: '#8fd14f',
    speedMul: 0.88,
    damageMul: 1.2,
    specialName: 'Spore Burst',
    specialColor: '#a8e063',
    blurb: 'A toad who sat so still on a temple stone that the stone sat back. Slow, heavy, and every hit lands like a falling roof tile.',
  },
};

export const PALETTE = {
  backdrop: '#14101f',
  skyTop: '#2b1a4d',
  skyMid: '#57294e',
  skyLow: '#8a3b3b',
  ground: '#241a2e',
  groundLine: '#4a2f52',
  lantern: '#ffb347',
  panel: '#1d1626',
  text: '#f5efe4',
  muted: '#a89bb8',
  p1: '#ff8c2e',
  p2: '#8fd14f',
  health: '#57d977',
  healthLow: '#e5534b',
  meter: '#ffc53d',
  ko: '#ffcf3d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Controls, shown on the title screen and the pause overlay. */
export const CONTROLS = {
  p1: { left: 'A', right: 'D', jump: 'W', crouch: 'S (hold = block)', punch: 'F', kick: 'G', sweep: 'S+G', special: 'H (50 meter)' },
  p2: { left: '←', right: '→', jump: '↑', crouch: '↓ (hold = block)', punch: ',', kick: '.', sweep: '↓+.', special: '/ (50 meter)' },
};
