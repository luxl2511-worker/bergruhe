// Gemeinsamer Zustand der 3D-Karte und Rechnen entlang einer Spur.
import { HALTE, ORTE } from '../orte.js';
import { weg } from '../zustand.js';

export const G = 'https://wmts.geo.admin.ch/1.0.0/',
  D = document.getElementById('berg'),
  q = s => D.querySelector(s);
export const FARBE = { gipfel: '#d1461f', tag: '#c4165f', schnee: '#7a2fb0', halb: '#0b6b73', morgen: '#c4165f', idee: '#8a6100' };
window.spurFarbe = g => FARBE[g] || FARBE.tag; // für die Tests
export const km = (a, b) => Math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * Math.cos((a[0] * Math.PI) / 180));
export const ll = p => [p[1], p[0]],
  dez = (x, n = 1) => x.toFixed(n).replace('.', ',');
// Alles, was mehrere Teile der Karte ändern
export const Z = {
  m: null,
  tour: null,
  spur: null,
  len: null,
  marken: [],
  flug: null,
  halte: [],
  leise: 0,
  ich: null,
  wache: null,
  gewaehlt: null,
  passt: null,
  nochmal: 0,
  punkte: null,
  kopf: null,
  hier: 0,
  folgt: 0,
  ort0: null,
  popup: null,
};

export const spurVon = id => {
  const g = weg(id)?.gpx;
  return g && (TOUR[g]?.w || GPX[g]);
};
export function strecke(w) {
  const s = [0];
  for (let i = 1; i < w.length; i++) s.push(s[i - 1] + km(w[i - 1], w[i]));
  return s;
}
export function ort(w, s, x) {
  x = Math.max(0, Math.min(s.at(-1), x));
  let i = 1;
  while (i < s.length - 1 && s[i] < x) i++;
  const f = (x - s[i - 1]) / (s[i] - s[i - 1] || 1);
  return [w[i - 1][0] + (w[i][0] - w[i - 1][0]) * f, w[i - 1][1] + (w[i][1] - w[i - 1][1]) * f];
}
export function hoehe(id, x) {
  const p = TOUR[id]?.p;
  if (!p) return null;
  const f = (x / Z.len.at(-1)) * p.at(-1)[0];
  let i = 1;
  while (i < p.length - 1 && p[i][0] < f) i++;
  const a = p[i - 1],
    b = p[i],
    t = Math.min(1, Math.max(0, (f - a[0]) / (b[0] - a[0] || 1)));
  return Math.round(a[1] + (b[1] - a[1]) * t);
}
export function halteVon(id) {
  const w = spurVon(id),
    s = w && strecke(w),
    p = TOUR[id]?.p;
  let ab = 0;
  return (HALTE[id] || []).map(k => {
    const o = ORTE[k];
    let x = null,
      pos = o.p;
    if (pos == 'hoch') {
      const h = p.reduce((a, b) => (b[1] > a[1] ? b : a));
      x = (h[0] / p.at(-1)[0]) * s.at(-1);
      pos = ort(w, s, x);
    } else if (w) {
      let best = 9;
      w.forEach((v, i) => {
        const d = km(v, pos);
        if (s[i] >= ab - 0.05 && d < best - 0.03) {
          best = d;
          x = s[i];
        }
      });
    }
    if (x != null) ab = x;
    return { k, ...o, pos, x };
  });
}
