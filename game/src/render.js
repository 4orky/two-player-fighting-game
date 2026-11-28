// Canvas painter: the lantern-lit arena, the two fighters drawn as vector
// characters (no image files), and every screen — title, fight HUD, banners,
// pause and the match result.
import { FIELD, FIGHTERS, FONT, PALETTE, ROUND } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, bg) {
  ctx.fillStyle = bg;
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    rr(ctx, x, y, w * Math.max(0, Math.min(1, frac)), h, h / 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, h / 2);
  ctx.stroke();
}

function drawLantern(ctx, x, y, s, t, phase) {
  const sway = Math.sin(t * 1.2 + phase) * 3;
  ctx.save();
  ctx.translate(x + sway, y);
  ctx.strokeStyle = '#1a1020';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - sway, y - 26 * s);
  ctx.lineTo(x, y - 8 * s);
  ctx.stroke();
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 46 * s);
  glow.addColorStop(0, 'rgba(255,179,71,0.55)');
  glow.addColorStop(1, 'rgba(255,179,71,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 46 * s, y - 46 * s, 92 * s, 92 * s);
  ctx.fillStyle = '#ff5a3c';
  ctx.beginPath();
  ctx.ellipse(x, y, 17 * s, 21 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.fillRect(x - 17 * s, y - 4 * s, 34 * s, 8 * s);
  ctx.fillStyle = '#c22e1e';
  ctx.fillRect(x - 8 * s, y - 26 * s, 16 * s, 5 * s);
  ctx.fillRect(x - 8 * s, y + 21 * s, 16 * s, 5 * s);
  ctx.restore();
}

function drawArena(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(0.85, PALETTE.skyLow);
  sky.addColorStop(1, '#3a2033');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Moon, low on the left where it clears the HUD.
  ctx.fillStyle = '#ffe9b8';
  ctx.beginPath();
  ctx.arc(96, 208, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,233,184,0.18)';
  ctx.beginPath();
  ctx.arc(96, 208, 56, 0, Math.PI * 2);
  ctx.fill();
  // Distant rooftops.
  ctx.fillStyle = '#1d1428';
  for (let i = 0; i < 7; i += 1) {
    const x = 40 + i * 180;
    ctx.fillRect(x, 430 - (i % 3) * 26, 150, 240);
    ctx.beginPath();
    ctx.moveTo(x - 12, 432 - (i % 3) * 26);
    ctx.lineTo(x + 75, 392 - (i % 3) * 26);
    ctx.lineTo(x + 162, 432 - (i % 3) * 26);
    ctx.closePath();
    ctx.fill();
  }
  // Lantern string across the top.
  ctx.strokeStyle = '#0f0a16';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 60);
  ctx.quadraticCurveTo(640, 130, 1280, 60);
  ctx.stroke();
  const lanternXs = [140, 380, 640, 900, 1140];
  lanternXs.forEach((x, i) => {
    const y = 60 + Math.sin((x / 1280) * Math.PI) * 52;
    drawLantern(ctx, x, y + 22, 0.9, t, i * 1.7);
  });
  // Ground: stone floor with a centre circle.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = PALETTE.groundLine;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 4);
  ctx.strokeStyle = 'rgba(255,179,71,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(640, FIELD.groundY + 52, 300, 26, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let x = 60; x < FIELD.width; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, FIELD.groundY + 8);
    ctx.lineTo(x - 24, FIELD.height);
    ctx.stroke();
  }
}

function drawFighter(ctx, f, t) {
  const d = f.def;
  const bob = f.state === 'idle' ? Math.sin(t * 3 + (f === null ? 0 : 0)) * 2 : 0;
  const crouching = f.state === 'crouch' || f.state === 'blockstun' || f.blocking;
  const h = crouching ? 104 : 150;
  const y0 = f.y - bob;
  const x = f.x;
  const dir = f.facing;
  const flash = f.state === 'hitstun' ? (Math.floor(t * 20) % 2 === 0 ? '#ffffff' : d.body) : d.body;
  const lean = f.state === 'hitstun' ? -0.22 * dir : f.state === 'attack' && f.move === 'kick' ? 0.18 * dir : 0;

  ctx.save();
  ctx.translate(x, y0);
  ctx.rotate(lean);
  ctx.scale(dir, 1);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 42, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko') {
    // Lying flat, stars circling.
    ctx.rotate(-Math.PI / 2 * 0.9);
    ctx.fillStyle = flash;
    rr(ctx, -70, -26, 140, 52, 20);
    ctx.fill();
    ctx.fillStyle = d.dark;
    ctx.beginPath();
    ctx.arc(62, -8, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText('✦', 40, -44 + Math.sin(t * 4) * 4);
    ctx.fillText('✦', 78, -52 + Math.cos(t * 4) * 4);
    ctx.restore();
    return;
  }

  const top = -h;
  if (d.id === 'kiko') {
    // Ember fox: tail, ears, orange body, cream belly, bushy tail flame.
    const wag = Math.sin(t * 5) * 8;
    ctx.strokeStyle = d.dark;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-18, -58);
    ctx.quadraticCurveTo(-58, -70 + wag, -72, -110 + wag);
    ctx.stroke();
    ctx.strokeStyle = d.accent;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-52, -84 + wag * 0.5);
    ctx.quadraticCurveTo(-62, -96 + wag, -70, -106 + wag);
    ctx.stroke();
    // Legs.
    ctx.fillStyle = d.dark;
    const step = f.state === 'walk' ? Math.sin(t * 10) * 10 : 0;
    rr(ctx, -16, -34, 13, 34 + (step > 0 ? 0 : 0), 6);
    ctx.fill();
    rr(ctx, 4, -34, 13, 34, 6);
    ctx.fill();
    // Body.
    ctx.fillStyle = flash;
    rr(ctx, -24, top + 34, 48, 84, 20);
    ctx.fill();
    ctx.fillStyle = '#ffe8c9';
    rr(ctx, -14, top + 52, 28, 52, 12);
    ctx.fill();
    // Head + ears.
    ctx.fillStyle = flash;
    ctx.beginPath();
    ctx.arc(6, top + 22, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-12, top + 8);
    ctx.lineTo(-18, top - 18);
    ctx.lineTo(0, top + 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, top + 2);
    ctx.lineTo(20, top - 18);
    ctx.lineTo(28, top + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(-13, top + 4);
    ctx.lineTo(-16, top - 10);
    ctx.lineTo(-4, top);
    ctx.closePath();
    ctx.fill();
    // Snout, eye, cheek flame.
    ctx.fillStyle = '#ffe8c9';
    ctx.beginPath();
    ctx.ellipse(24, top + 28, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1020';
    ctx.beginPath();
    ctx.arc(34, top + 26, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1020';
    ctx.beginPath();
    ctx.arc(14, top + 16, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = d.glow;
    ctx.beginPath();
    ctx.arc(-2, top + 34, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Stone toad: round green body, big eyes on stalks, wide mouth, warts.
    ctx.fillStyle = d.dark;
    const step = f.state === 'walk' ? Math.sin(t * 8) * 6 : 0;
    rr(ctx, -26, -30, 20, 30, 8);
    ctx.fill();
    rr(ctx, 6, -30, 20, 30, 8);
    ctx.fill();
    ctx.fillStyle = flash;
    ctx.beginPath();
    ctx.ellipse(0, -72, 44, 56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dcefb0';
    ctx.beginPath();
    ctx.ellipse(4, -52, 30, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    // Warts.
    ctx.fillStyle = d.dark;
    [[-28, -96], [-12, -116], [22, -108]].forEach(([wx, wy]) => {
      ctx.beginPath();
      ctx.arc(wx, wy, 4, 0, Math.PI * 2);
      ctx.fill();
    });
    // Eye stalks.
    ctx.strokeStyle = flash;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-14, -118);
    ctx.lineTo(-16, -136);
    ctx.moveTo(14, -118);
    ctx.lineTo(16, -136);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-16, -140, 11, 0, Math.PI * 2);
    ctx.arc(16, -140, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1020';
    ctx.beginPath();
    ctx.arc(-12, -140, 5, 0, Math.PI * 2);
    ctx.arc(20, -140, 5, 0, Math.PI * 2);
    ctx.fill();
    // Wide mouth.
    ctx.strokeStyle = '#1d3a12';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(8, -96, 20, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  // Arms: guard, punch, kick, special, win pose.
  const armY = top + 62;
  ctx.lineCap = 'round';
  if (f.state === 'win') {
    ctx.strokeStyle = flash;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(6, armY);
    ctx.lineTo(26, armY - 52);
    ctx.stroke();
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.arc(28, armY - 56, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'attack' && f.move === 'punch') {
    const ext = Math.sin(Math.min(1, f.moveT / 0.16) * Math.PI) * 46;
    ctx.strokeStyle = flash;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(10, armY);
    ctx.lineTo(26 + ext, armY - 6);
    ctx.stroke();
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.arc(28 + ext, armY - 6, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'attack' && (f.move === 'kick' || f.move === 'sweep')) {
    const ext = Math.sin(Math.min(1, f.moveT / 0.24) * Math.PI) * 52;
    ctx.strokeStyle = d.dark;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(4, -36);
    ctx.lineTo(20 + ext, f.move === 'sweep' ? -14 : -52);
    ctx.stroke();
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.arc(22 + ext, f.move === 'sweep' ? -14 : -52, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'attack' && f.move === 'special') {
    ctx.strokeStyle = flash;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(10, armY);
    ctx.lineTo(38, armY - 18);
    ctx.stroke();
    const g = ctx.createRadialGradient(46, armY - 20, 2, 46, armY - 20, 22);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.5, d.def.specialColor);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(46, armY - 20, 22, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Guard: both fists up.
    ctx.strokeStyle = flash;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-6, armY);
    ctx.lineTo(16, armY - 26);
    ctx.moveTo(12, armY + 4);
    ctx.lineTo(30, armY - 16);
    ctx.stroke();
    if (f.blocking || f.state === 'blockstun') {
      ctx.strokeStyle = 'rgba(159,216,255,0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(34, armY - 14, 26, -1.2, 1.2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawProjectiles(ctx, fight) {
  for (const p of fight.projectiles) {
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 26);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, p.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 30, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 12, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const pt of fight.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 22px ' + FONT;
  ctx.textAlign = 'center';
  for (const fl of fight.floaters) {
    ctx.globalAlpha = Math.max(0, fl.life);
    ctx.fillStyle = fl.color;
    ctx.fillText(fl.text, fl.x, fl.y);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, fight) {
  const [a, b] = fight.fighters;
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px ' + FONT;
  ctx.fillStyle = PALETTE.p1;
  ctx.fillText(a.def.name, 48, 44);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.p2;
  ctx.fillText(b.def.name, 1232, 44);
  // Health bars drain from the centre out.
  bar(ctx, 48, 52, 480, 22, a.health / 100, a.health > 30 ? PALETTE.health : PALETTE.healthLow, '#241a2e');
  bar(ctx, 752, 52, 480, 22, b.health / 100, b.health > 30 ? PALETTE.health : PALETTE.healthLow, '#241a2e');
  // Round pips.
  for (let i = 0; i < ROUND.winsNeeded; i += 1) {
    ctx.fillStyle = a.wins > i ? PALETTE.ko : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(64 + i * 26, 92, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = b.wins > i ? PALETTE.ko : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(1216 - i * 26, 92, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Timer.
  ctx.fillStyle = '#1d1626';
  rr(ctx, 596, 40, 88, 56, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.lantern;
  ctx.lineWidth = 2;
  rr(ctx, 596, 40, 88, 56, 10);
  ctx.stroke();
  ctx.fillStyle = fight.timer <= 10 ? '#ff6b5e' : PALETTE.text;
  ctx.font = 'bold 34px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(fight.timer)), 640, 80);
  // Meter bars.
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('METER — H for ' + a.def.specialName, 48, 116);
  ctx.textAlign = 'right';
  ctx.fillText('METER — / for ' + b.def.specialName, 1232, 116);
  bar(ctx, 48, 122, 300, 10, a.meter / 100, PALETTE.meter, '#241a2e');
  bar(ctx, 932, 122, 300, 10, b.meter / 100, PALETTE.meter, '#241a2e');
  // Round label.
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'bold 15px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillText('ROUND ' + fight.round + ' / ' + ROUND.maxRounds, 640, 122);
}

function banner(ctx, main, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.font = '900 84px ' + FONT;
  ctx.fillText(main, 640, 330);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 26px ' + FONT;
    ctx.fillText(sub, 640, 380);
  }
  ctx.restore();
}

function drawTitle(ctx, t, ai) {
  ctx.fillStyle = 'rgba(10,6,18,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ko;
  ctx.font = '900 92px ' + FONT;
  ctx.fillText('EMBER FISTS', 640, 190);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 30px ' + FONT;
  ctx.fillText('— Lantern Clash —', 640, 238);
  ctx.font = '20px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Two fighters. One lantern-lit ring. Best of three rounds.', 640, 278);
  // Fighter cards.
  const cards = [
    { d: FIGHTERS.kiko, x: 300, keys: 'A/D move · W jump · F punch · G kick · H Ember Bolt' },
    { d: FIGHTERS.moss, x: 980, keys: '←/→ move · ↑ jump · , punch · . kick · / Spore Burst' },
  ];
  for (const c of cards) {
    ctx.fillStyle = 'rgba(29,22,38,0.92)';
    rr(ctx, c.x - 210, 310, 420, 150, 14);
    ctx.fill();
    ctx.strokeStyle = c.d.body;
    ctx.lineWidth = 3;
    rr(ctx, c.x - 210, 310, 420, 150, 14);
    ctx.stroke();
    ctx.fillStyle = c.d.body;
    ctx.font = '900 34px ' + FONT;
    ctx.fillText(c.d.name, c.x, 356);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '18px ' + FONT;
    ctx.fillText(c.d.title, c.x, 386);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '16px ' + FONT;
    ctx.fillText(c.keys, c.x, 420);
  }
  // Mode buttons.
  const pulse = 0.75 + Math.sin(t * 3) * 0.25;
  ctx.fillStyle = `rgba(255,140,46,${pulse})`;
  rr(ctx, 390, 500, 220, 62, 12);
  ctx.fill();
  ctx.fillStyle = `rgba(143,209,79,${pulse})`;
  rr(ctx, 670, 500, 220, 62, 12);
  ctx.fill();
  ctx.fillStyle = '#1a1020';
  ctx.font = 'bold 24px ' + FONT;
  ctx.fillText('1 · 2 PLAYERS', 500, 540);
  ctx.fillText('2 · VS CPU', 780, 540);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '16px ' + FONT;
  ctx.fillText('Hold S / ↓ to block · crouch + kick sweeps · meter builds as you fight · P pause · M mute', 640, 606);
  ctx.fillText('Click a button or press 1 / 2. First to win 2 rounds takes the match.', 640, 634);
}

function drawOver(ctx, fight) {
  ctx.fillStyle = 'rgba(10,6,18,0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const w = fight.fighters[fight.matchWinner];
  ctx.textAlign = 'center';
  ctx.fillStyle = w.def.body;
  ctx.font = '900 80px ' + FONT;
  ctx.fillText(w.def.name + ' WINS!', 640, 300);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 26px ' + FONT;
  ctx.fillText(w.def.title + ' takes the lantern — ' + fight.fighters[0].wins + ' : ' + fight.fighters[1].wins, 640, 352);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '20px ' + FONT;
  ctx.fillText('Press Space or click to fight again · ' + fight.hits + ' hits landed, ' + fight.blocks + ' blocked', 640, 400);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const DPR = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = FIELD.width * DPR;
  canvas.height = FIELD.height * DPR;
  ctx.scale(DPR, DPR);

  return {
    draw(fight, screen, t) {
      ctx.save();
      if (fight.shake > 0) {
        ctx.translate((Math.random() - 0.5) * fight.shake, (Math.random() - 0.5) * fight.shake);
      }
      drawArena(ctx, t);
      if (screen === SCREEN_TITLE) {
        // Title shows both fighters idling in the ring.
        const fa = { ...fight.fighters[0], state: 'idle', x: 470, y: FIELD.groundY, facing: 1 };
        const fb = { ...fight.fighters[1], state: 'idle', x: 810, y: FIELD.groundY, facing: -1 };
        drawFighter(ctx, fa, t);
        drawFighter(ctx, fb, t);
        drawTitle(ctx, t);
        ctx.restore();
        return;
      }
      for (const f of fight.fighters) drawFighter(ctx, f, t);
      drawProjectiles(ctx, fight);
      drawHud(ctx, fight);
      if (fight.phase === 'intro') {
        banner(ctx, 'ROUND ' + fight.round, fight.round === 1 ? 'First to 2 round wins takes the match' : '', PALETTE.text);
      } else if (fight.phase === 'fight' && fight.phaseT < 0.7) {
        banner(ctx, 'FIGHT!', '', PALETTE.ko);
      } else if (fight.phase === 'roundEnd') {
        if (fight.winner === null) banner(ctx, 'DRAW', 'Nobody takes the round', PALETTE.text);
        else banner(ctx, 'K.O.!', fight.fighters[fight.winner].def.name + ' takes round ' + fight.round, PALETTE.ko);
      }
      if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(10,6,18,0.6)';
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
        banner(ctx, 'PAUSED', 'P / Esc to resume · R to restart the match', PALETTE.text);
      }
      if (screen === SCREEN_OVER) drawOver(ctx, fight);
      ctx.restore();
    },
  };
}
