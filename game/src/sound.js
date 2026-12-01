// Tiny WebAudio synth: every sound is an oscillator or a noise burst made on the
// spot, so the game ships no audio files and makes no network request.

export function createSound() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    const ac = ensure();
    if (!ac || muted) return;
    try {
      if (ac.state === 'suspended') void ac.resume();
      const t0 = ac.currentTime + when;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // Audio is decoration: a failure here must never break the game.
    }
  }

  function noise(dur, vol, freq) {
    const ac = ensure();
    if (!ac || muted) return;
    try {
      if (ac.state === 'suspended') void ac.resume();
      const t0 = ac.currentTime;
      const len = Math.floor(ac.sampleRate * dur);
      const buffer = ac.createBuffer(1, len, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buffer;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = freq;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter).connect(gain).connect(ac.destination);
      src.start(t0);
    } catch {
      // Audio is decoration: a failure here must never break the game.
    }
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    unlock() {
      ensure();
    },
    click() {
      tone(660, 0.06, 'triangle', 0.08);
    },
    plant() {
      tone(520, 0.09, 'sine', 0.12, 0, 780);
      noise(0.08, 0.05, 900);
    },
    water() {
      noise(0.35, 0.14, 2400);
      tone(300, 0.3, 'sine', 0.05, 0, 180);
    },
    harvest() {
      tone(523, 0.1, 'triangle', 0.12);
      tone(659, 0.1, 'triangle', 0.12, 0.08);
      tone(784, 0.16, 'triangle', 0.12, 0.16);
    },
    coin() {
      tone(1318, 0.09, 'sine', 0.1);
      tone(1760, 0.14, 'sine', 0.1, 0.07);
    },
    error() {
      tone(180, 0.16, 'square', 0.06, 0, 120);
    },
    weed() {
      noise(0.12, 0.1, 500);
      tone(300, 0.1, 'triangle', 0.08, 0, 420);
    },
    season() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.14, 'triangle', 0.09, i * 0.09));
    },
    win() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.2, 'triangle', 0.11, i * 0.11));
    },
  };
}
