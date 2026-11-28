// A simple AI opponent for the P2 slot: it walks into range, throws a move when
// close, sometimes blocks, sometimes jumps in, and sometimes throws its special
// when it has the meter. Deliberately beatable — it exists so one person can
// demo the game and take screenshots, not to win tournaments.
export function createAi(random) {
  let thinkT = 0;
  let plan = 'approach'; // approach | attack | block | retreat | jumpin
  let planT = 0;

  function decide(me, foe) {
    thinkT -= 1 / 60;
    planT -= 1 / 60;
    let freshPlan = false;
    if (thinkT <= 0) {
      thinkT = 0.25 + random.next() * 0.3;
      freshPlan = true;
      const dist = Math.abs(me.x - foe.x);
      const roll = random.next();
      if (foe.state === 'attack' && dist < 190 && roll < 0.45) plan = 'block';
      else if (dist > 240 && me.meter >= 50 && roll < 0.4) plan = 'special';
      else if (dist > 130) plan = roll < 0.22 ? 'jumpin' : 'approach';
      else if (dist <= 130) plan = roll < 0.55 ? 'attack' : 'retreat';
      else plan = 'approach';
      planT = 0.5 + random.next() * 0.7;
    }
    if (planT <= 0) plan = 'approach';

    const out = { dir: 0, jump: false, crouch: false, attack: 0 };
    const toward = foe.x > me.x ? 1 : -1;
    if (plan === 'approach') out.dir = toward;
    else if (plan === 'retreat') out.dir = -toward;
    else if (plan === 'jumpin') { out.dir = toward; out.jump = me.onGround && random.next() < 0.06; }
    else if (plan === 'block') { out.crouch = true; out.dir = -toward; }
    else if (plan === 'attack') {
      const dist = Math.abs(me.x - foe.x);
      if (dist > 95) out.dir = toward;
      // One swing per decision, not one per frame: an idle player gets
      // breathing room between the CPU's attacks.
      else if (freshPlan && random.next() < 0.7) out.attack = random.next() < 0.6 ? 32 : 16;
    } else if (plan === 'special') {
      if (freshPlan) out.attack = 64;
    }
    return out;
  }

  return { decide };
}
