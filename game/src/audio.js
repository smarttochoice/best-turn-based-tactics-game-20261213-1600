// Emberfall Tactics - WebAudio synth sound effects, no audio files.
'use strict';
window.EF = window.EF || {};

EF.audio = (function () {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, gain, slideTo) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  function noise(dur, gain, filterFreq) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = filterFreq || 1200;
    const g = ctx.createGain(); g.gain.value = gain || 0.15;
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start(t);
  }
  return {
    unlock: ensure,
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    select() { tone(660, 0.07, 'triangle', 0.06); },
    move() { noise(0.12, 0.05, 700); },
    swing() { noise(0.16, 0.12, 2400); },
    hit() { tone(160, 0.18, 'square', 0.10, 70); noise(0.14, 0.14, 900); },
    miss() { tone(900, 0.14, 'sine', 0.05, 1400); },
    heal() { tone(523, 0.16, 'sine', 0.08); setTimeout(() => tone(784, 0.2, 'sine', 0.08), 90); },
    nova() { noise(0.45, 0.22, 500); tone(90, 0.4, 'sawtooth', 0.10, 45); },
    mark() { tone(1180, 0.1, 'triangle', 0.08); setTimeout(() => tone(1180, 0.1, 'triangle', 0.08), 120); },
    shield() { tone(330, 0.2, 'triangle', 0.09, 440); },
    death() { tone(300, 0.35, 'sawtooth', 0.08, 60); },
    turn() { tone(440, 0.1, 'triangle', 0.06); },
    victory() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.1), i * 140)); },
    defeat() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.32, 'triangle', 0.1), i * 170)); },
  };
})();
