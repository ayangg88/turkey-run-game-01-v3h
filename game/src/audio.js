// WebAudio synth only — no audio files. Every sound is a small oscillator
// or noise burst built at call time. The context is created lazily on the
// first user gesture so autoplay rules never block the page.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol || 0.2, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, filterFreq, delay) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 1200;
    const g = c.createGain();
    g.gain.value = vol || 0.2;
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    step() { noise(0.07, 0.08, 900); },
    jump() { tone(320, 0.18, 'sine', 0.22, 640); noise(0.12, 0.1, 2400); },
    doubleJump() { tone(480, 0.16, 'sine', 0.2, 920); },
    slide() { noise(0.22, 0.14, 700); },
    dash() { noise(0.25, 0.18, 3200); tone(180, 0.22, 'sawtooth', 0.08, 520); },
    gobble() {
      // Two quick descending clucks, the turkey's happy noise.
      tone(520, 0.09, 'square', 0.14, 380);
      tone(520, 0.09, 'square', 0.14, 340, 0.1);
      tone(660, 0.12, 'square', 0.12, 420, 0.2);
    },
    corn() { tone(880, 0.08, 'triangle', 0.18, 1180); tone(1320, 0.1, 'triangle', 0.12, 1760, 0.06); },
    feather() { tone(740, 0.3, 'sine', 0.16, 1480); },
    pie() { tone(523, 0.12, 'triangle', 0.18); tone(659, 0.12, 'triangle', 0.18, null, 0.1); tone(784, 0.2, 'triangle', 0.18, null, 0.2); },
    hit() { tone(220, 0.25, 'sawtooth', 0.25, 70); noise(0.2, 0.22, 500); },
    grab() { tone(300, 0.4, 'sawtooth', 0.25, 60); noise(0.3, 0.2, 400); },
    sting() {
      // Chase sting when Bram lunges: three rising stabs.
      tone(196, 0.14, 'sawtooth', 0.2);
      tone(233, 0.14, 'sawtooth', 0.2, null, 0.13);
      tone(311, 0.3, 'sawtooth', 0.22, null, 0.26);
    },
    knife() { noise(0.18, 0.16, 5200); tone(1200, 0.1, 'sine', 0.08, 500); },
    oven() { noise(0.5, 0.2, 800); tone(90, 0.45, 'sawtooth', 0.14, 50); },
    steam() { noise(0.35, 0.14, 3800); },
    win() {
      // Victory jingle: a rising major arpeggio.
      const notes = [523, 659, 784, 1047, 1319];
      notes.forEach((f, i) => tone(f, 0.28, 'triangle', 0.2, null, i * 0.13));
      tone(1568, 0.5, 'triangle', 0.18, null, 0.68);
    },
    lose() {
      // Sad trombone: four descending slides.
      const notes = [392, 370, 349, 311];
      notes.forEach((f, i) => tone(f, 0.34, 'sawtooth', 0.12, f * 0.82, i * 0.3));
    },
    click() { tone(660, 0.06, 'triangle', 0.15); },
  };
}
