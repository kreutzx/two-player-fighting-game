// Ember Clash — all sound is synthesized with WebAudio: no audio files, no
// network. Short oscillator/noise bursts for hits, blocks and specials, a low
// drum for the round bell and a rising arpeggio for the K.O. fanfare.
export function createAudio() {
  let ctx = null;
  let master = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const c = ensure();
    if (!c) return;
    try {
      if (c.state === 'suspended') void c.resume();
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, c.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start();
      osc.stop(c.currentTime + dur);
    } catch {
      // Audio is decoration; a failure must never stop the game.
    }
  }

  function noise(dur, vol, lowpass) {
    const c = ensure();
    if (!c) return;
    try {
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
      gain.gain.value = vol;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start();
    } catch {
      // Audio is decoration; a failure must never stop the game.
    }
  }

  return {
    /** Unlock the audio context on the first user gesture. */
    unlock() {
      ensure();
    },
    hit(light) {
      if (light) {
        tone(190, 0.09, 'square', 0.5, 90);
        noise(0.06, 0.4, 2400);
      } else {
        tone(120, 0.16, 'square', 0.7, 55);
        noise(0.12, 0.6, 1600);
      }
    },
    block() {
      tone(520, 0.07, 'triangle', 0.45, 380);
      noise(0.05, 0.3, 4200);
    },
    special() {
      tone(300, 0.28, 'sawtooth', 0.5, 900);
      noise(0.2, 0.4, 3200);
    },
    jump() {
      tone(280, 0.1, 'sine', 0.25, 520);
    },
    bell() {
      tone(880, 0.5, 'sine', 0.5);
      tone(1320, 0.4, 'sine', 0.3);
    },
    ko() {
      tone(220, 0.7, 'sawtooth', 0.6, 55);
      noise(0.5, 0.5, 900);
      setTimeout(() => tone(523, 0.18, 'triangle', 0.5), 120);
      setTimeout(() => tone(659, 0.18, 'triangle', 0.5), 280);
      setTimeout(() => tone(784, 0.34, 'triangle', 0.55), 440);
    },
  };
}
