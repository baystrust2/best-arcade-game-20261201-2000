// VOLT VAULT — audio.js
// One job: synthesised WebAudio bleeps — no audio files, nothing fetched.
// Every sound is a short oscillator blip so the game stays silent-file
// free and offline. M mutes; the first user gesture unlocks the context.

export function makeAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function blip(freqA, freqB, dur, type, vol) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqB), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
    collect(combo) {
      // Pitch climbs with the combo — the ear hears the streak.
      const base = 520 + Math.min(combo, 8) * 55;
      blip(base, base * 1.5, 0.09, 'sine', 0.16);
    },
    overload() {
      blip(300, 1200, 0.16, 'sawtooth', 0.12);
      blip(600, 1800, 0.12, 'sine', 0.10);
    },
    dash() {
      blip(900, 220, 0.12, 'triangle', 0.14);
    },
    nearMiss() {
      blip(1400, 1900, 0.05, 'square', 0.05);
    },
    death() {
      blip(320, 55, 0.45, 'sawtooth', 0.20);
      blip(160, 40, 0.5, 'square', 0.10);
    },
    waveClear() {
      [523, 659, 784, 1047].forEach((f, i) => {
        setTimeout(() => blip(f, f, 0.14, 'sine', 0.14), i * 70);
      });
    },
    surgeWarn() {
      blip(220, 220, 0.1, 'square', 0.10);
      setTimeout(() => blip(220, 220, 0.1, 'square', 0.10), 140);
    },
    gameOver() {
      [392, 311, 233, 175].forEach((f, i) => {
        setTimeout(() => blip(f, f * 0.9, 0.22, 'triangle', 0.14), i * 130);
      });
    },
  };
}
