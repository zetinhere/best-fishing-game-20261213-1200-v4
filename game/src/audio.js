// Synthesized sound only: wind, auger grind, jig ticks, the bite dip, reel
// clicks, surge strain, splash-through-the-hole, market coins. M mutes.
export function createAudio() {
  let ctx = null, master = null, muted = false, windGain = null;
  function ensure() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    // Soft wind: looped filtered noise, breathing slowly.
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; data[i] = last * 3; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 420;
    windGain = ctx.createGain(); windGain.gain.value = 0.05;
    src.connect(filter).connect(windGain).connect(master); src.start();
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(windGain.gain); lfo.start();
    return true;
  }
  function tone(freq, dur, type = "sine", vol = 0.16, slideTo = null, delay = 0) {
    if (!ensure()) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator(); osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(master); osc.start(t); osc.stop(t + dur + 0.05);
  }
  function noise(dur, vol, freq, delay = 0) {
    if (!ensure()) return;
    const t = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const filter = ctx.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.value = freq;
    const gain = ctx.createGain(); gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(master); src.start(t);
  }
  return {
    unlock: ensure,
    toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; },
    get muted() { return muted; },
    drill() { noise(0.16, 0.10, 900); tone(70, 0.14, "sawtooth", 0.05, 55); },
    through() { noise(0.4, 0.22, 600); tone(180, 0.35, "sine", 0.14, 90); },
    jig() { tone(880, 0.07, "triangle", 0.06, 660); },
    bite() { tone(520, 0.16, "sine", 0.2, 240); tone(1040, 0.1, "triangle", 0.12, null, 0.05); },
    hook() { noise(0.12, 0.18, 1400); tone(300, 0.2, "triangle", 0.16, 520); },
    reel() { noise(0.05, 0.05, 2400); },
    surge() { tone(140, 0.4, "sawtooth", 0.07, 210); },
    landed() { noise(0.5, 0.25, 500); [523, 659, 784].forEach((f, i) => tone(f, 0.32, "triangle", 0.14, null, i * 0.09)); },
    lost() { tone(320, 0.5, "sine", 0.14, 110); },
    coins() { [988, 1319, 1568].forEach((f, i) => tone(f, 0.18, "square", 0.05, null, i * 0.07)); },
    select() { tone(660, 0.08, "triangle", 0.08); },
  };
}
