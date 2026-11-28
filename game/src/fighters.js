// The fight itself: two fighters, their moves, hit resolution, projectiles and
// the best-of-three round structure. Pure simulation — no canvas, no DOM — so the
// screenshot stager and the live loop drive exactly the same rules.

import { FIELD, FIGHTER, MOVES, PROJECTILE, ROUND } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_KO = 2;
export const EVENT_ROUND_END = 4;
export const EVENT_MATCH_END = 8;
export const EVENT_BLOCK = 16;

function makeFighter(def, x, facing) {
  return {
    def,
    x,
    y: FIELD.groundY, // feet
    vx: 0,
    vy: 0,
    facing, // 1 faces right, -1 faces left
    health: FIGHTER.maxHealth,
    meter: 0,
    wins: 0,
    state: 'idle', // idle | walk | jump | crouch | attack | hitstun | blockstun | ko | win
    move: null,
    moveT: 0,
    moveHitDone: false,
    stunT: 0,
    onGround: true,
    blocking: false,
    attackCooldown: 0,
  };
}

export function createFight(random) {
  const state = {
    fighters: [makeFighter(null, 420, 1), makeFighter(null, 860, -1)],
    projectiles: [],
    timer: ROUND.time,
    round: 1,
    phase: 'intro', // intro | fight | roundEnd | matchEnd
    phaseT: 0,
    winner: null, // fighter index or null
    matchWinner: null,
    koSlowmo: 0,
    shake: 0,
    hits: 0,
    blocks: 0,
    particles: [],
    floaters: [],
    ai: false,
    random,
  };

  function startMatch(defA, defB, ai) {
    state.fighters[0] = makeFighter(defA, 420, 1);
    state.fighters[1] = makeFighter(defB, 860, -1);
    state.projectiles = [];
    state.particles = [];
    state.floaters = [];
    state.timer = ROUND.time;
    state.round = 1;
    state.phase = 'intro';
    state.phaseT = 0;
    state.winner = null;
    state.matchWinner = null;
    state.koSlowmo = 0;
    state.hits = 0;
    state.blocks = 0;
    state.ai = ai;
  }

  function startRound() {
    const wins = [state.fighters[0].wins, state.fighters[1].wins];
    const defs = [state.fighters[0].def, state.fighters[1].def];
    state.fighters[0] = makeFighter(defs[0], 420, 1);
    state.fighters[1] = makeFighter(defs[1], 860, -1);
    state.fighters[0].wins = wins[0];
    state.fighters[1].wins = wins[1];
    state.projectiles = [];
    state.particles = [];
    state.floaters = [];
    state.timer = ROUND.time;
    state.phase = 'intro';
    state.phaseT = 0;
    state.winner = null;
    state.koSlowmo = 0;
  }

  function spawnParticles(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = random.next() * Math.PI * 2;
      const s = speed * (0.4 + random.next() * 0.8);
      state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: 0.35 + random.next() * 0.3, max: 0.65, color, size: 3 + random.next() * 5 });
    }
  }

  function addFloater(x, y, text, color) {
    state.floaters.push({ x, y, text, color, life: 0.9 });
  }

  function facingOf(f, other) {
    return other.x >= f.x ? 1 : -1;
  }

  function startMove(f, name) {
    const move = MOVES[name];
    if (name === 'special') {
      if (f.meter < FIGHTER.specialCost) return false;
      f.meter -= FIGHTER.specialCost;
    }
    f.state = 'attack';
    f.move = name;
    f.moveT = 0;
    f.moveHitDone = false;
    return true;
  }

  function applyHit(attacker, defender, move, isProjectile) {
    const dmg = Math.round(move.damage * attacker.def.damageMul);
    const blocked = defender.blocking && defender.onGround
      && defender.state !== 'hitstun' && defender.state !== 'attack';
    if (blocked) {
      const chip = Math.max(1, Math.round(dmg * FIGHTER.chipDamage));
      defender.health = Math.max(0, defender.health - chip);
      defender.state = 'blockstun';
      defender.stunT = move.blockstun;
      defender.vx = move.knockback * 0.4 * attacker.facing;
      state.blocks += 1;
      spawnParticles(defender.x - attacker.facing * 30, defender.y - 90, '#9fd8ff', 6, 160);
      addFloater(defender.x, defender.y - 170, 'BLOCK', '#9fd8ff');
      return EVENT_BLOCK;
    }
    defender.health = Math.max(0, defender.health - dmg);
    defender.state = 'hitstun';
    defender.stunT = move.hitstun;
    defender.vx = move.knockback * attacker.facing;
    defender.move = null;
    attacker.meter = Math.min(FIGHTER.maxMeter, attacker.meter + move.meter);
    defender.meter = Math.min(FIGHTER.maxMeter, defender.meter + FIGHTER.meterPerHitTaken);
    state.hits += 1;
    state.shake = Math.min(10, 4 + dmg * 0.3);
    const hx = defender.x - attacker.facing * (FIGHTER.width / 2);
    spawnParticles(hx, defender.y - 95, attacker.def.glow, 10, 260);
    addFloater(defender.x, defender.y - 175, `-${dmg}`, '#ffffff');
    if (defender.health <= 0) {
      defender.state = 'ko';
      defender.vx = 320 * attacker.facing;
      defender.vy = -260;
      defender.onGround = false;
      state.koSlowmo = 0.9;
      spawnParticles(defender.x, defender.y - 80, attacker.def.glow, 26, 420);
      return EVENT_HIT | EVENT_KO;
    }
    return EVENT_HIT;
  }

  function updateFighter(f, other, dir, jump, crouch, attackBits, dt, isP2) {
    const bitBase = isP2 ? 16 : 1;
    if (f.state === 'ko' || f.state === 'win') {
      // A knocked-out fighter tumbles; the winner idles.
      f.vy += FIGHTER.gravity * dt;
      f.y += f.vy * dt;
      f.x += f.vx * dt;
      f.vx *= 0.92;
      if (f.y >= FIELD.groundY) { f.y = FIELD.groundY; f.vy = 0; f.onGround = true; }
      return 0;
    }
    if (f.stunT > 0) {
      f.stunT -= dt;
      f.x += f.vx * dt;
      f.vx *= 0.86;
      if (f.stunT <= 0) { f.state = 'idle'; f.vx = 0; }
      f.x = Math.max(50, Math.min(FIELD.width - 50, f.x));
      return 0;
    }
    if (f.state === 'attack') {
      f.moveT += dt;
      if (!f.onGround) {
        f.vy += FIGHTER.gravity * dt;
        f.y += f.vy * dt;
        if (f.y >= FIELD.groundY) { f.y = FIELD.groundY; f.vy = 0; f.onGround = true; }
      }
      const move = MOVES[f.move];
      let events = 0;
      if (!f.moveHitDone && f.moveT >= move.startup && f.moveT <= move.startup + move.active) {
        if (move.projectile) {
          state.projectiles.push({
            x: f.x + f.facing * 44, y: f.y - 96, vx: f.facing * PROJECTILE.speed,
            owner: f, life: PROJECTILE.life, damage: move.damage, color: f.def.specialColor,
          });
          spawnParticles(f.x + f.facing * 50, f.y - 96, f.def.specialColor, 8, 200);
          f.moveHitDone = true;
        } else {
          const reach = f.x + f.facing * (FIGHTER.width / 2 + move.range);
          const inFront = f.facing === 1 ? other.x >= f.x - 10 && other.x <= reach : other.x <= f.x + 10 && other.x >= reach;
          const verticalOverlap = Math.abs((f.y - 75) - (other.y - 75)) < 130;
          if (other.state !== 'ko' && inFront && verticalOverlap) {
            events |= applyHit(f, other, move, false);
            f.moveHitDone = true;
          }
        }
      }
      if (f.moveT >= move.startup + move.active + move.recover) {
        f.state = 'idle';
        f.move = null;
      }
      f.x = Math.max(50, Math.min(FIELD.width - 50, f.x));
      return events;
    }

    // Steering.
    f.facing = facingOf(f, other);
    f.blocking = crouch && f.onGround;
    const speed = FIGHTER.walkSpeed * f.def.speedMul;
    if (dir !== 0 && !f.blocking) {
      f.x += dir * speed * dt;
      f.state = f.onGround ? 'walk' : 'jump';
    } else if (f.onGround) {
      f.state = crouch ? 'crouch' : 'idle';
    }
    if (jump && f.onGround && !f.blocking) {
      f.vy = -FIGHTER.jumpSpeed;
      f.onGround = false;
      f.state = 'jump';
    }
    if (!f.onGround) {
      f.vy += FIGHTER.gravity * dt;
      f.y += f.vy * dt;
      if (f.y >= FIELD.groundY) { f.y = FIELD.groundY; f.vy = 0; f.onGround = true; if (f.state === 'jump') f.state = 'idle'; }
    }
    // No walking through the opponent: keep a body gap.
    const gap = 58;
    if (Math.abs(f.x - other.x) < gap && other.state !== 'ko') {
      f.x = other.x + (f.x < other.x ? -gap : gap);
    }
    f.x = Math.max(50, Math.min(FIELD.width - 50, f.x));

    // Attacks.
    if (attackBits & bitBase) startMove(f, 'punch');
    else if (attackBits & (bitBase * 2)) {
      if (crouch && f.onGround) startMove(f, 'sweep');
      else startMove(f, 'kick');
    } else if (attackBits & (bitBase * 4)) startMove(f, 'special');
    return 0;
  }

  function updateProjectiles(dt) {
    let events = 0;
    for (const p of state.projectiles) {
      p.x += p.vx * dt;
      p.life -= dt;
      if (Math.random() < 0.5) state.particles.push({ x: p.x, y: p.y, vx: -p.vx * 0.05, vy: (random.next() - 0.5) * 40, life: 0.25, max: 0.25, color: p.color, size: 4 });
      const target = p.owner === state.fighters[0] ? state.fighters[1] : state.fighters[0];
      if (target.state !== 'ko' && Math.abs(p.x - target.x) < 52 && p.y > target.y - 165 && p.y < target.y + 6) {
        events |= applyHit(p.owner, target, MOVES.special, true);
        p.life = 0;
        spawnParticles(p.x, p.y, p.color, 12, 300);
      }
    }
    state.projectiles = state.projectiles.filter((p) => p.life > 0 && p.x > -40 && p.x < FIELD.width + 40);
    return events;
  }

  function endRound(winnerIdx, byTimeout) {
    state.winner = winnerIdx;
    state.phase = 'roundEnd';
    state.phaseT = 0;
    if (winnerIdx !== null) {
      state.fighters[winnerIdx].wins += 1;
      state.fighters[winnerIdx].state = 'win';
      if (state.fighters[winnerIdx].wins >= ROUND.winsNeeded) {
        state.matchWinner = winnerIdx;
      }
    }
    return EVENT_ROUND_END;
  }

  function step(dt, p1, p2, attackBits) {
    let events = 0;
    state.phaseT += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);
    if (state.koSlowmo > 0) state.koSlowmo -= dt;
    for (const pt of state.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 500 * dt; pt.life -= dt; }
    state.particles = state.particles.filter((pt) => pt.life > 0);
    for (const fl of state.floaters) { fl.y -= 42 * dt; fl.life -= dt; }
    state.floaters = state.floaters.filter((fl) => fl.life > 0);

    if (state.phase === 'intro') {
      if (state.phaseT >= 1.4) { state.phase = 'fight'; state.phaseT = 0; }
      return 0;
    }
    if (state.phase === 'roundEnd') {
      // Let the loser tumble, then either the next round or the match screen.
      const loser = state.winner === 0 ? state.fighters[1] : state.fighters[0];
      if (loser.state === 'ko') {
        loser.vy += FIGHTER.gravity * dt;
        loser.y += loser.vy * dt;
        loser.x += loser.vx * dt;
        loser.vx *= 0.92;
        if (loser.y >= FIELD.groundY) { loser.y = FIELD.groundY; loser.vy = 0; loser.onGround = true; }
      }
      if (state.phaseT >= 2.4) {
        if (state.matchWinner !== null) { state.phase = 'matchEnd'; state.phaseT = 0; return EVENT_MATCH_END; }
        state.round += 1;
        startRound();
      }
      return 0;
    }
    if (state.phase === 'matchEnd') return 0;

    // Fight phase.
    state.timer -= dt;
    const slow = state.koSlowmo > 0 ? 0.35 : 1;
    const sdt = dt * slow;
    events |= updateFighter(state.fighters[0], state.fighters[1], p1.dir, p1.jump, p1.crouch, attackBits, sdt, false);
    events |= updateFighter(state.fighters[1], state.fighters[0], p2.dir, p2.jump, p2.crouch, attackBits, sdt, true);
    events |= updateProjectiles(sdt);

    const [a, b] = state.fighters;
    if (a.health <= 0 && b.health <= 0) events |= endRound(null, false);
    else if (a.health <= 0) events |= endRound(1, false);
    else if (b.health <= 0) events |= endRound(0, false);
    else if (state.timer <= 0) {
      state.timer = 0;
      if (a.health === b.health) events |= endRound(null, true);
      else events |= endRound(a.health > b.health ? 0 : 1, true);
    }
    return events;
  }

  return { state, startMatch, startRound, step };
}
