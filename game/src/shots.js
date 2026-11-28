// The screenshot scenes behind ?shot=cover|clash|ko|title. Each one plays the real
// rules forward from a fresh fight for a fixed number of steps, steered by a
// scripted pair of hands (walk in, trade blows, throw a special), so the frame is
// what a short real game looks like and the same seed always gives the same frame.
import { FIGHTERS, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/**
 * Drive the fight forward with scripted inputs. `script` is a function of the
 * elapsed seconds returning {p1, p2, attacks} in the shape main.js passes in.
 */
function drive(fight, seconds, script) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const s = script(i * STEP, fight.state);
    fight.step(STEP, s.p1, s.p2, s.attacks);
    if (fight.state.phase === 'roundEnd' || fight.state.phase === 'matchEnd') break;
  }
}

function hands(dir1, dir2) {
  return { p1: { dir: dir1, jump: false, crouch: false }, p2: { dir: dir2, jump: false, crouch: false }, attacks: 0 };
}

export function stageShot(name, fight) {
  fight.startMatch(FIGHTERS.kiko, FIGHTERS.moss, false);
  if (name === 'title') {
    return { screen: SCREEN_TITLE };
  }
  if (name === 'cover') {
    // Walk together, trade a punch and a kick, end mid-exchange with health bars chipped.
    drive(fight, 1.4, () => hands(0, 0));
    drive(fight, 1.1, (t) => hands(1, -1));
    drive(fight, 0.35, (t) => {
      const h = hands(0, 0);
      if (t < 0.05) h.attacks = 1;
      return h;
    });
    drive(fight, 0.3, () => hands(0, 0));
    drive(fight, 0.35, (t) => {
      const h = hands(0, 0);
      if (t < 0.05) h.attacks = 32;
      return h;
    });
    drive(fight, 0.4, () => hands(0, 0));
    return { screen: SCREEN_PLAY };
  }
  if (name === 'clash') {
    // Both fighters build meter by trading blows, then throw their specials at once.
    drive(fight, 1.4, () => hands(0, 0));
    drive(fight, 0.9, () => hands(1, -1));
    for (let round = 0; round < 4; round += 1) {
      drive(fight, 0.3, (t) => {
        const h = hands(0, 0);
        if (t < 0.05) h.attacks = 1;
        return h;
      });
      drive(fight, 0.4, () => hands(0, 0));
      drive(fight, 0.3, (t) => {
        const h = hands(0, 0);
        if (t < 0.05) h.attacks = 32;
        return h;
      });
      drive(fight, 0.4, () => hands(0, 0));
    }
    // Top the meters up (the staged trade may leave them short) and fire both specials.
    fight.state.fighters[0].meter = 100;
    fight.state.fighters[1].meter = 100;
    drive(fight, 0.3, (t) => {
      const h = hands(0, 0);
      if (t < 0.05) h.attacks = 4 | 64;
      return h;
    });
    // Catch the bolts mid-flight, before they cross the ring.
    drive(fight, 0.15, () => hands(0, 0));
    return { screen: SCREEN_PLAY };
  }
  // ko: Kiko pounds Moss until the round ends with a K.O. banner.
  drive(fight, 1.4, () => hands(0, 0));
  drive(fight, 0.9, () => hands(1, -1));
  for (let i = 0; i < 60 && fight.state.phase !== 'roundEnd'; i += 1) {
    drive(fight, 0.35, (t) => {
      const h = hands(0, 0);
      if (t < 0.05) h.attacks = i % 2 === 0 ? 2 : 1;
      return h;
    });
    // Walk back into range after the knockback, then strike again.
    drive(fight, 0.5, () => hands(1, -1));
  }
  drive(fight, 0.5, () => hands(0, 0));
  return { screen: fight.state.phase === 'matchEnd' ? SCREEN_OVER : SCREEN_PLAY };
}
