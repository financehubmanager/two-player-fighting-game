// Sound effects, synthesized with WebAudio — no audio files. A short blip
// for a jab, a thud for a kick, a zap for the bolt, a low boom for the KO.
// The context is created on the first user gesture; headless runs without
// one simply stay silent.
export function createAudio() {
  let context = null;
  let master = null;

  function ensure() {
    if (context) return context;
    try {
      const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContextClass) return null;
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = 0.32;
      master.connect(context.destination);
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freqStart, freqEnd, duration, type, volume, delay = 0) {
    const ctx = ensure();
    if (!ctx || !master) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), start + duration);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch {
      // Audio is decoration; a failure here never stops the fight.
    }
  }

  function noise(duration, volume, lowpass, delay = 0) {
    const ctx = ensure();
    if (!ctx || !master) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const start = ctx.currentTime + delay;
      const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      source.start(start);
    } catch {
      // See tone(): audio never stops the fight.
    }
  }

  return {
    /** Call from any user gesture so the context is allowed to start. */
    unlock() {
      ensure();
    },
    jab() {
      tone(190, 90, 0.07, 'square', 0.5);
      noise(0.05, 0.25, 2400);
    },
    kick() {
      tone(140, 55, 0.12, 'square', 0.65);
      noise(0.09, 0.4, 1600);
    },
    block() {
      tone(420, 320, 0.06, 'triangle', 0.35);
      noise(0.04, 0.18, 5200);
    },
    jump() {
      tone(280, 520, 0.12, 'sine', 0.25);
    },
    bolt() {
      tone(880, 180, 0.22, 'sawtooth', 0.3);
      noise(0.14, 0.2, 3200);
    },
    ko() {
      tone(90, 32, 0.5, 'sine', 0.8);
      noise(0.4, 0.55, 900);
      tone(55, 28, 0.55, 'triangle', 0.5, 0.08);
    },
    round() {
      tone(523, 523, 0.09, 'square', 0.3);
      tone(784, 784, 0.14, 'square', 0.3, 0.09);
    },
    win() {
      tone(523, 523, 0.12, 'triangle', 0.35);
      tone(659, 659, 0.12, 'triangle', 0.35, 0.12);
      tone(784, 784, 0.22, 'triangle', 0.4, 0.24);
    },
  };
}
