// Boot and the one loop: input is read every frame, the fight advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, fight,
// paused and match over. In VS CPU mode the P2 slot is driven by the AI.
//
// ?seed=N fixes the screenshot staging. ?shot=title|cover|clash|ko stages that
// scene instead of running the loop, paints it twice and sets #state ready for
// a screenshot. Clicking a mode button (or pressing 1 / 2) starts a match.
import { FIGHTERS, STEP } from './config.js';
import { createRandom } from './random.js';
import { ACTION_CONFIRM, ACTION_MODE_2P, ACTION_MODE_AI, ACTION_PAUSE, createInput } from './input.js';
import { EVENT_BLOCK, EVENT_HIT, EVENT_KO, createFight } from './fighters.js';
import { createAi } from './ai.js';
import { createAudio } from './audio.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const stateEl = document.getElementById('state');
const random = createRandom(seed);
const fight = createFight(random);
const renderer = createRenderer(canvas);
const audio = createAudio();
fight.startMatch(FIGHTERS.kiko, FIGHTERS.moss, false);

function writeState(screen) {
  const s = fight.state;
  const [a, b] = s.fighters;
  stateEl.textContent = JSON.stringify({
    screen,
    phase: s.phase,
    round: s.round,
    timer: Math.round(s.timer * 10) / 10,
    p1: { health: a.health, meter: Math.round(a.meter), wins: a.wins, state: a.state, x: Math.round(a.x) },
    p2: { health: b.health, meter: Math.round(b.meter), wins: b.wins, state: b.state, x: Math.round(b.x) },
    winner: s.winner,
    matchWinner: s.matchWinner,
    hits: s.hits,
    blocks: s.blocks,
    projectiles: s.projectiles.length,
  });
}

function runShot(name) {
  const scene = stageShot(name, fight);
  let painted = 0;
  function paint() {
    renderer.draw(fight.state, scene.screen, performance.now() / 1000);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      writeState(scene.screen);
      stateEl.dataset.ready = '1';
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const ai = createAi(createRandom(seed ^ 0x9e3779b9));
  let screen = SCREEN_TITLE;
  let last = performance.now();
  let accumulator = 0;
  let t = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startMatch(aiMode) {
    fight.startMatch(FIGHTERS.kiko, FIGHTERS.moss, aiMode);
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.bell();
    announce(aiMode ? 'Versus CPU. Kiko versus Moss, round 1.' : 'Two players. Kiko versus Moss, round 1.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_MODE_2P) { audio.select(); startMatch(false); }
      else if (actions & ACTION_MODE_AI) { audio.select(); startMatch(true); }
      else if (actions & ACTION_CONFIRM) { audio.select(); startMatch(false); }
      return;
    }
    if (screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) { screen = SCREEN_TITLE; announce('Ember Fists. Press 1 for two players, 2 versus CPU.'); }
      return;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    t += 1 / 60;
    audio.setMuted(input.isMuted());
    handleActions();
    if (screen === SCREEN_PLAY) {
      const attacks = input.takeAttacks();
      let p2 = { dir: input.p2Dir(), jump: input.p2Jump(), crouch: input.p2Crouch() };
      if (fight.state.ai) {
        const aiMove = ai.decide(fight.state.fighters[1], fight.state.fighters[0]);
        p2 = { dir: aiMove.dir, jump: aiMove.jump, crouch: aiMove.crouch };
        if (aiMove.attack) input.injectAttack(aiMove.attack);
      }
      const p1 = { dir: input.p1Dir(), jump: input.p1Jump(), crouch: input.p1Crouch() };
      let pendingAttacks = attacks | input.takeAttacks();
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        const events = fight.step(STEP, p1, p2, pendingAttacks);
        pendingAttacks = 0; // one-shot presses count for one step only
        if (events & EVENT_KO) audio.ko();
        else if (events & EVENT_HIT) audio.punch();
        if (events & EVENT_BLOCK) audio.block();
        accumulator -= STEP;
        if (fight.state.phase === 'matchEnd') { screen = SCREEN_OVER; announce(`${fight.state.fighters[fight.state.matchWinner].def.name} wins the match.`); }
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(fight.state, screen, t);
    writeState(screen);
  }

  // Clicking a mode button on the title screen.
  canvas.addEventListener('click', (event) => {
    if (screen !== SCREEN_TITLE) return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width * 1280;
    const y = (event.clientY - rect.top) / rect.height * 720;
    if (y >= 500 && y <= 562) {
      if (x >= 390 && x <= 610) startMatch(false);
      else if (x >= 670 && x <= 890) startMatch(true);
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ember Fists. Press 1 for two players, 2 versus CPU.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
