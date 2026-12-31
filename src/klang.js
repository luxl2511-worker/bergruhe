// Klänge und Glocke für die Ruhe.

export const KL = { bach: 'Bergbach', wind: 'Wind am Grat', feuer: 'Ofenfeuer' };

/* ---------- Atmen und Klang ---------- */
export let K = { art: null };
export function ctx() {
  return (K.c ??= new (window.AudioContext || window.webkitAudioContext)());
}
export function klang(k) {
  K.stop?.();
  K.stop = null;
  if (!k || K.art == k) {
    K.art = null;
    return;
  }
  K.art = k;
  const c = ctx();
  c.resume();
  const n = c.sampleRate * 6,
    b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const x = b.getChannelData(ch);
    let l = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      l = (l + 0.02 * w) / 1.02;
      x[i] = k == 'bach' ? w * 0.35 + l * 2 : l * 3.2;
      if (k == 'feuer' && Math.random() < 0.00022) {
        const g = 0.3 + Math.random() * 0.6;
        for (let j = 0; j < 260 && i + j < n; j++) x[i + j] += (Math.random() * 2 - 1) * g * Math.exp(-j / 45);
      }
    }
    const f = (c.sampleRate / 2) | 0;
    for (let i = 0; i < f; i++) {
      const t = i / f;
      x[i] = x[i] * t + x[n - f + i] * (1 - t);
    }
  }
  const s = c.createBufferSource();
  s.buffer = b;
  s.loop = true;
  s.loopEnd = (n - ((c.sampleRate / 2) | 0)) / c.sampleRate;
  const g = c.createGain(),
    f = c.createBiquadFilter(),
    o = c.createOscillator(),
    og = c.createGain();
  f.type = k == 'feuer' ? 'lowpass' : 'bandpass';
  f.frequency.value = { bach: 1100, wind: 420, feuer: 5200 }[k];
  f.Q.value = k == 'wind' ? 1.4 : 0.5;
  o.frequency.value = k == 'wind' ? 0.07 : 0.19;
  og.gain.value = { bach: 260, wind: 230, feuer: 0 }[k];
  o.connect(og).connect(f.frequency);
  g.gain.setValueAtTime(0, c.currentTime);
  g.gain.linearRampToValueAtTime({ bach: 0.5, wind: 1.3, feuer: 0.6 }[k], c.currentTime + 2.5);
  s.connect(f).connect(g).connect(c.destination);
  s.start();
  o.start();
  K.stop = () => {
    g.gain.cancelScheduledValues(c.currentTime);
    g.gain.setTargetAtTime(0, c.currentTime, 0.4);
    s.stop(c.currentTime + 2);
    o.stop(c.currentTime + 2);
  };
}
export function glocke() {
  try {
    const c = ctx();
    [
      [396, 1],
      [793, 0.45],
      [1190, 0.22],
      [1660, 0.1],
    ].forEach(([f, v], i) => {
      const o = c.createOscillator(),
        g = c.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0, c.currentTime);
      g.gain.linearRampToValueAtTime(v * 0.22, c.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 6 - i);
      o.connect(g).connect(c.destination);
      o.start();
      o.stop(c.currentTime + 6);
    });
  } catch {}
}
