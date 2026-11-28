// Synthesised sound: no audio files, everything is an oscillator burst through
// the Web Audio API. Created lazily on the first user gesture so browsers allow it.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, lowpass) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t);
  }

  return {
    unlock() { ensure(); },
    setMuted(m) { muted = m; },
    punch() { noise(0.09, 0.5, 900); tone(140, 0.1, 'sine', 0.5, 60); },
    kick() { noise(0.14, 0.55, 600); tone(100, 0.16, 'sine', 0.55, 45); },
    block() { tone(520, 0.06, 'square', 0.16, 380); },
    whoosh() { noise(0.16, 0.25, 2400); },
    special() { tone(320, 0.3, 'sawtooth', 0.22, 980); noise(0.2, 0.2, 3000); },
    bell() { tone(880, 0.5, 'sine', 0.3); tone(1320, 0.5, 'sine', 0.18); },
    ko() { noise(0.5, 0.7, 400); tone(70, 0.6, 'sine', 0.7, 30); },
    select() { tone(660, 0.08, 'square', 0.15, 880); },
  };
}
