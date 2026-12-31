// Bewegt die Kamera und passt eine Spur ins Bild.
import { Z, ll, q } from './stand.js';
import { desktop, links } from './leiste.js';

export const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const flieg = o => (ruhig ? Z.m.jumpTo(o) : Z.m.flyTo({ duration: 1800, essential: true, ...o }));
export const rand = () =>
  desktop()
    ? { top: 80, bottom: 40, left: 408 + 44, right: 60 }
    : { top: 150, bottom: Math.min(q('.unten').offsetHeight + 16, Z.m.getContainer().clientHeight * 0.55), left: 44, right: 44 };
// Kamera so setzen, dass alle Punkte im freien Teil zwischen Knöpfen und Karten liegen. Gemessen wird am geneigten Bild.

export function alles(pts, sofort, b = Z.tour ? (KAM[Z.tour]?.b ?? 0) : 0, pitch = Z.tour ? 58 : 48) {
  Z.passt = () => rechne(pts, b, pitch, true);
  Z.nochmal = 2;
  rechne(pts, b, pitch, sofort);
}
// Eigene Projektion mit den Geländehöhen, denn m.project rechnet bis zum nächsten Bild mit der alten Höhe
function rechne(pts, bearing, pitch, sofort) {
  const K = Z.m.getContainer(),
    R = rand(),
    W = K.clientWidth,
    H = K.clientHeight,
    w = W - R.left - R.right,
    h = Math.max(90, H - R.top - R.bottom),
    G = Math.PI / 180,
    F = 1.5 * H,
    b = bearing * G,
    n = pitch * G,
    A = pts.length > 90 ? pts.filter((_, i) => i % Math.ceil(pts.length / 60) == 0) : pts;
  const q = (la, lo) => Z.m.queryTerrainElevation([lo, la]) ?? 0,
    mitte = v => (Math.min(...v) + Math.max(...v)) / 2,
    my = 111320,
    zmax = pts.length < 4 ? 12.9 : 13.6,
    zoom = D => Math.log2((F * 40075016 * Math.cos(la * G)) / (512 * D));
  let la = mitte(A.map(p => p[0])),
    lo = mitte(A.map(p => p[1])),
    D = 20000;
  const mx = my * Math.cos(la * G),
    hh = A.map(p => q(...p)),
    D0 = (F * 40075016 * Math.cos(la * G)) / 512,
    dmin = D0 / 2 ** zmax,
    dmax = D0 / 2 ** 9;
  for (let k = 0; k < 30; k++) {
    const g = q(la, lo),
      s = A.map((p, i) => {
        const e = (p[1] - lo) * mx,
          o = (p[0] - la) * my,
          f = e * Math.sin(b) + o * Math.cos(b),
          z = hh[i] - g,
          t = Math.max(D * 0.05, D + f * Math.sin(n) - z * Math.cos(n));
        return [(F * (e * Math.cos(b) - o * Math.sin(b))) / t, (-F * (f * Math.cos(n) + z * Math.sin(n))) / t];
      }),
      x = s.map(v => v[0]),
      y = s.map(v => v[1]);
    const r = (((mitte(x) - (R.left + w / 2 - W / 2)) * D) / F) * 0.6,
      v = ((-(mitte(y) - (R.top + h / 2 - H / 2)) * D) / F / Math.cos(n)) * 0.5;
    lo += (r * Math.cos(b) + v * Math.sin(b)) / mx;
    la += (v * Math.cos(b) - r * Math.sin(b)) / my;
    D = Math.max(dmin, Math.min(dmax, D * Math.max((Math.max(...x) - Math.min(...x) + 1) / w, (Math.max(...y) - Math.min(...y) + 1) / h) ** 0.6));
  }
  // Liegt die Route hinter einem Berg, dann steiler von oben schauen
  const g = q(la, lo),
    ce = lo * mx - Math.sin(b) * Math.sin(n) * D,
    co = la * my - Math.cos(b) * Math.sin(n) * D,
    kh = g + Math.cos(n) * D;
  const zu =
    A.filter((p, i) => {
      const h = hh[i] + 25;
      for (let k = 1; k < 40; k++) {
        const f = k / 40;
        if (q(p[0] + (co / my - p[0]) * f, p[1] + (ce / mx - p[1]) * f) > h + (kh - h) * f + 15) return true;
      }
      return false;
    }).length / A.length;
  if (pitch > 28 && zu > 0.03) return rechne(pts, bearing, pitch - 10, sofort);
  const z = { center: [lo, la], zoom: zoom(D), bearing, pitch, padding: { top: 0, bottom: 0, left: 0, right: 0 } };
  if (sofort || ruhig) Z.m.jumpTo(z);
  else flieg(z);
}
// Blickrichtung je Tour: talaufwärts oder zum schönsten Berg
export const KAM = {
  pradasch: { b: 310 },
  dreib: { b: 20 },
  sanb: { b: 10 },
  rappa: { b: 330 },
  faller: { b: 25 },
  suretta: { b: 150 },
  avers: { b: 125 },
  obergada: { b: 60 },
  rhein: { b: 250 },
  libi: { b: 300 },
  tanatzfrueh: { b: 195 },
  schams: { b: 5 },
  panell: { b: 30 },
  flue: { b: 110 },
  bles: { b: 170 },
  cap: { b: 150 },
  macsur: { b: 200 },
  bergalga: { b: 165 },
  juf: { b: 125 },
  puertjuppa: { b: 125 },
  wald: { b: 190 },
  schlitten: { b: 150 },
  ausser: { b: 20 },
};
export function hin(p) {
  Z.passt = null;
  flieg({ center: ll(p), zoom: 14.1, pitch: 60, bearing: Z.m.getBearing(), padding: { top: 60, bottom: rand().bottom, left: links(), right: 0 } });
}
