// WebAudio synth for EMBERFALL VALE: every sound is an oscillator or a short
// noise burst made at run time. No audio files, no network, no autoplay — the
// context starts on the first key press or click.
export function createAudio() {
  let ctx = null;
  let master = null;
  let fireGain = null;
  let fireSource = null;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || !ctx || ctx.state === 'suspended') return;
    try { void ctx.resume(); } catch { /* audio is best-effort */ }
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.5, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol, filterFreq) {
    if (!ensure() || !ctx) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = filterFreq || 1200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.4, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    source.connect(filter); filter.connect(gain); gain.connect(master);
    source.start(t0);
  }

  return {
    unlock() { ensure(); },
    pickup() { tone(660, 0.09, 'triangle', 0.5); tone(990, 0.12, 'triangle', 0.35, 990); },
    chop() { noiseBurst(0.08, 0.5, 900); tone(180, 0.07, 'square', 0.25, 90); },
    craft() { tone(520, 0.08, 'square', 0.3); setTimeout(() => tone(780, 0.1, 'square', 0.3), 90); },
    place() { noiseBurst(0.12, 0.45, 500); tone(220, 0.12, 'triangle', 0.4, 160); },
    hit() { noiseBurst(0.1, 0.6, 2000); tone(140, 0.1, 'sawtooth', 0.35, 70); },
    hurt() { tone(220, 0.18, 'sawtooth', 0.4, 110); },
    eat() { tone(440, 0.07, 'triangle', 0.4); setTimeout(() => tone(560, 0.07, 'triangle', 0.4), 80); },
    howl() { tone(520, 0.9, 'sine', 0.16, 880); setTimeout(() => tone(660, 0.7, 'sine', 0.12, 420), 500); },
    sleep() { tone(392, 0.4, 'sine', 0.3); setTimeout(() => tone(330, 0.5, 'sine', 0.3), 350); },
    win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.4), i * 160)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'sine', 0.35), i * 200)); },
    denied() { tone(160, 0.12, 'square', 0.3, 120); },
    /** A soft looping crackle while the player stands near a campfire. */
    setFireNear(near) {
      if (!ensure() || !ctx) return;
      if (near && !fireSource) {
        const len = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
        fireSource = ctx.createBufferSource();
        fireSource.buffer = buffer; fireSource.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass'; filter.frequency.value = 900; filter.Q.value = 0.6;
        fireGain = ctx.createGain(); fireGain.gain.value = 0.05;
        fireSource.connect(filter); filter.connect(fireGain); fireGain.connect(master);
        fireSource.start();
      } else if (!near && fireSource) {
        try { fireSource.stop(); } catch { /* already stopped */ }
        fireSource = null; fireGain = null;
      }
    },
  };
}
