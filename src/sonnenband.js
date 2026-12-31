// Band, das zeigt, wann ein Ort Sonne hat.
import { S, weg } from './zustand.js';
import { fenster } from './wetter.js';
import { inSonne } from './profil.js';
import { stunde } from './buehne.js';

/* Sonnenband: goldene Stellen, wenn Licht auf dem Weg liegt. Gerechnet je Punkt der Spur, siehe tools/touren.py */
export const spurId = id => (TOUR[id]?.p.some(q => q.length > 2) ? id : TOUR[weg(id)?.gpx]?.p.some(q => q.length > 2) ? weg(id).gpx : null);
const anteil = (id, t) => {
  const p = TOUR[id].p;
  let n = 0;
  for (let i = 1; i < p.length; i++) if (inSonne(p[i], t) && inSonne(p[i - 1], t)) n += p[i][0] - p[i - 1][0];
  return n / p.at(-1)[0];
};
const bandM = {};
export function licht01(id, t) {
  if (id == 'dorf') {
    const f = fenster('inn');
    return t >= f[0] && t <= f[1] ? 1 : 0;
  }
  const k = id + t;
  return (bandM[k] ??= anteil(id, t));
}
const halb = t => {
  const r = Math.round(t / 30) * 30;
  return `${(r / 60) | 0}${r % 60 ? '.30' : ''}`;
};
export function bandText(id) {
  let a = 0,
    b = 0;
  for (let t = 480; t <= 1020; t += 10)
    if (licht01(id, t) >= 0.25) {
      a ||= t;
      b = t;
    }
  return a ? `${halb(a)} bis ${halb(b)} Uhr` : '';
}
const hell = (o, d, t) => {
  const s = stunde(o, d, t);
  return s ? Math.max(0.15, Math.min(1, 1.25 * (1 - s.wo / 100))) : 1;
}; // Anteil offener Himmel
export const trueb = (k, o, d) => {
  let m = 0;
  for (let t = 480; t <= 1020; t += 30) if (licht01(k, t) >= 0.25) m = Math.max(m, hell(o, d, t));
  return m < 0.38;
};
export const bandBild = (id, o, d, von = 480, bis = 1020) => {
  const s = [];
  for (let t = von; t <= bis; t += 15)
    s.push(`rgb(var(--sonne)/${(licht01(id, t) * hell(o, d, t)).toFixed(2)}) ${(((t - von) / (bis - von)) * 100).toFixed(1)}%`);
  return `linear-gradient(90deg,${s.join(',')})`;
};
export const band = id => {
  const k = spurId(id),
    t = k && bandText(k),
    o = weg(id)?.wx || 'inn',
    d = S.tag;
  return t
    ? `<span class="band"><i style="background-image:${bandBild(k, o, d)}"></i><small>${trueb(k, o, d) ? 'Ohne Wolken' : 'Sonne'} ${t}</small></span>`
    : '';
};
