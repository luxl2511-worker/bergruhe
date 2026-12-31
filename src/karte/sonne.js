// Sonnenlauf: Schatten des Geländes je Uhrzeit.
import { WEGE } from '../inhalt.js';
import { uhr } from '../zeit.js';
import { S } from '../zustand.js';
import { inSonne } from '../profil.js';
import { Z, q, spurVon } from './stand.js';
import { HIMMEL, SC } from './stil.js';
import { ruhig } from './kamera.js';
import { halt } from './flug.js';

/* Sonnenlauf: Schatten der Berge aus dem Höhenmodell, für jede Uhrzeit auf dem Gerät gerechnet */
export let an_sonne = false,
  lauf = null,
  H = null,
  nr = 0;
const mx = o => (o + 180) / 360,
  my = a => {
    const s = Math.sin((a * Math.PI) / 180);
    return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI);
  },
  zuLat = y => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
export function sonnenstand(tag, min, la, lo) {
  const G = Math.PI / 180,
    d = (Date.parse(tag) - Date.UTC(2000, 0, 1)) / 864e5 - 0.5 + (min - 60) / 1440,
    g = (357.529 + 0.98560028 * d) * G,
    l = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * G,
    e = 23.439 * G,
    ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)),
    de = Math.asin(Math.sin(e) * Math.sin(l)),
    h = (280.46062 + 360.98564737 * d + lo) * G - ra;
  return {
    hoch: Math.asin(Math.sin(la * G) * Math.sin(de) + Math.cos(la * G) * Math.cos(de) * Math.cos(h)) / G,
    az: (Math.atan2(-Math.sin(h), Math.tan(de) * Math.cos(la * G) - Math.sin(la * G) * Math.cos(h)) / G + 360) % 360,
  };
}
export async function hoehen(pts) {
  const Z = 11,
    n = 2 ** Z,
    a = pts.map(p => p[0]),
    o = pts.map(p => p[1]),
    r = 0.07; // rund 7 km Rand, damit auch die Berge im Süden Schatten werfen
  const x0 = Math.floor(mx(Math.min(...o) - r) * n),
    x1 = Math.floor(mx(Math.max(...o) + r) * n),
    y0 = Math.floor(my(Math.max(...a) + 0.02) * n),
    y1 = Math.floor(my(Math.min(...a) - r) * n),
    K = 256,
    B = (x1 - x0 + 1) * K,
    T = (y1 - y0 + 1) * K,
    h = new Float32Array(B * T);
  let fehlt = 0;
  await Promise.all(
    Array.from({ length: (x1 - x0 + 1) * (y1 - y0 + 1) }, async (_, i) => {
      const x = i % (x1 - x0 + 1),
        y = (i / (x1 - x0 + 1)) | 0;
      try {
        const b = await createImageBitmap(await (await fetch(`https://tiles.mapterhorn.com/${Z}/${x0 + x}/${y0 + y}.webp`)).blob(), {
            colorSpaceConversion: 'none',
            premultiplyAlpha: 'none',
          }),
          c = document.createElement('canvas');
        c.width = c.height = 512;
        const k = c.getContext('2d', { willReadFrequently: true });
        k.drawImage(b, 0, 0);
        const d = k.getImageData(0, 0, 512, 512).data;
        for (let j = 0; j < K; j++)
          for (let l = 0; l < K; l++) {
            const q = (j * 2 * 512 + l * 2) * 4;
            h[(y * K + j) * B + x * K + l] = d[q] * 256 + d[q + 1] + d[q + 2] / 256 - 32768;
          }
      } catch {
        fehlt++;
      }
    }),
  );
  const la = (Math.min(...a) + Math.max(...a)) / 2;
  return {
    h,
    B,
    T,
    fehlt,
    la,
    lo: (Math.min(...o) + Math.max(...o)) / 2,
    m: (40075016.7 * Math.cos((la * Math.PI) / 180)) / n / K,
    x0: x0 / n,
    y0: y0 / n,
    x1: (x1 + 1) / n,
    y1: (y1 + 1) / n,
    S: new Float32Array(B * T),
  };
}
// Zeile für Zeile von der Sonne weg: Schattenhöhe = höchster Punkt davor minus Gefälle des Lichtstrahls
function werfen(min) {
  const { h, B, T, S, m: M } = H,
    s = sonnenstand(S0, min, H.la, H.lo),
    G = Math.PI / 180,
    ex = Math.sin(s.az * G),
    ey = -Math.cos(s.az * G),
    t = Math.tan(Math.max(s.hoch, -1) * G),
    quer = Math.abs(ex) > Math.abs(ey),
    N = quer ? B : T,
    Q = quer ? T : B,
    dir = (quer ? ex : ey) > 0 ? 1 : -1,
    f = (quer ? ey : ex) / Math.abs(quer ? ex : ey),
    fall = M * Math.hypot(1, f) * t,
    id = quer ? (a, b) => b * B + a : (a, b) => a * B + b;
  for (let k = 0; k < N; k++) {
    const a = dir > 0 ? N - 1 - k : k,
      v = a + dir;
    for (let b = 0; b < Q; b++) {
      const i = id(a, b);
      if (!k) {
        S[i] = -1e4;
        continue;
      }
      const c = b + f,
        b0 = Math.floor(c),
        g = c - b0;
      if (b0 < 0 || b0 + 1 >= Q) {
        S[i] = -1e4;
        continue;
      }
      const p = id(v, b0),
        q = id(v, b0 + 1);
      S[i] = Math.max(h[p], S[p]) * (1 - g) + Math.max(h[q], S[q]) * g - fall;
    }
  }
  return s;
}
let S0;
function maleSonne() {
  if (!Z.m || !H) return;
  const r = q('.sonne input'),
    min = +r.value,
    s = werfen(min),
    { h, S, B, T } = H,
    c = SC.getContext('2d'),
    I = c.createImageData(B, T),
    d = I.data;
  for (let i = 0, j = 0; i < B * T; i++, j += 4) {
    d[j] = 20;
    d[j + 1] = 38;
    d[j + 2] = 78;
    d[j + 3] = s.hoch < -0.8 ? 255 : Math.max(0, Math.min(255, (S[i] - h[i]) * 8));
  }
  c.putImageData(I, 0, 0);
  const src = Z.m.getSource('schatten');
  src.play();
  src.pause();
  const tief = Math.max(0, Math.min(1, (s.hoch + 6) / 12)),
    mi = (a, b) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * tief))})`;
  Z.m.setPaintProperty('schatten', 'raster-opacity', 0.8 - 0.24 * tief);
  Z.m.setPaintProperty('relief', 'hillshade-illumination-direction', Math.round(s.az));
  Z.m.setPaintProperty('relief', 'hillshade-exaggeration', 0.25 + 0.15 * tief);
  Z.m.setSky({
    ...HIMMEL,
    'sky-color': mi([44, 62, 104], [111, 166, 201]),
    'horizon-color': mi([238, 170, 120], [233, 241, 244]),
    'fog-color': mi([176, 170, 186], [227, 236, 239]),
  });
  let t = `${uhr(min)} Uhr`;
  if (Z.spur) {
    const P = TOUR[Z.tour]?.p;
    if (P) {
      let n = 0;
      P.slice(1).forEach((v, i) => {
        if (inSonne(v, min) && inSonne(P[i], min)) n += v[0] - P[i][0];
      });
      t += `: ${Math.round((n / P.at(-1)[0]) * 100)} % des Wegs in der Sonne`;
    }
  }
  q('.stand').textContent = t;
}
// Für die Tests: liegt der Punkt nach der Schattenkarte in der Sonne?
window.bergSonne = (la, lo) => {
  const x = Math.floor(((mx(lo) - H.x0) / (H.x1 - H.x0)) * H.B),
    y = Math.floor(((my(la) - H.y0) / (H.y1 - H.y0)) * H.T),
    i = y * H.B + x;
  return H.S[i] < H.h[i] + 8;
};
export async function sonneAn() {
  halt();
  const k = ++nr,
    b = q('[data-sonne]');
  an_sonne = true;
  b.setAttribute('aria-pressed', 'true');
  q('.stand').textContent = 'Rechne die Schatten.';
  const p =
      Z.spur || (Z.halte.length ? Z.halte.map(x => x.pos) : Z.tour ? [[46.5, 9.45]] : WEGE.filter(a => spurVon(a.id)).flatMap(a => spurVon(a.id))),
    x = await hoehen(p);
  if (k != nr || !Z.m) return;
  if (x.fehlt) {
    sonneAus();
    q('.stand').textContent = 'Dafür fehlt gerade das Netz.';
    return;
  }
  H = x;
  S0 = S.tag;
  SC.width = x.B;
  SC.height = x.T;
  Z.m.getSource('schatten').setCoordinates([
    [x.x0 * 360 - 180, zuLat(x.y0)],
    [x.x1 * 360 - 180, zuLat(x.y0)],
    [x.x1 * 360 - 180, zuLat(x.y1)],
    [x.x0 * 360 - 180, zuLat(x.y1)],
  ]);
  Z.m.setLayoutProperty('schatten', 'visibility', 'visible');
  const e = q('.sonne'),
    i = e.querySelector('input');
  e.hidden = false;
  i.value = Math.min(...(TOUR[Z.tour]?.p || []).map(v => v[2] || 600), 600);
  i.oninput = () => {
    laufAus();
    maleSonne();
  };
  maleSonne();
  if (Z.passt) Z.passt();
  if (!ruhig) laufAn();
}
export function sonneAus() {
  nr++;
  laufAus();
  if (!an_sonne) return;
  an_sonne = false;
  H = null;
  const e = q('.sonne');
  if (e) e.hidden = true;
  q('[data-sonne]')?.setAttribute('aria-pressed', 'false');
  const s = q('.stand');
  if (s) s.textContent = '';
  if (Z.m?.getLayer('schatten')) {
    Z.m.setLayoutProperty('schatten', 'visibility', 'none');
    Z.m.setPaintProperty('relief', 'hillshade-illumination-direction', 165);
    Z.m.setPaintProperty('relief', 'hillshade-exaggeration', 0.2);
    Z.m.setSky(HIMMEL);
  }
}
export function laufAn() {
  const i = q('.sonne input'),
    b = q('[data-tagab]');
  if (+i.value >= +i.max - 4) i.value = i.min;
  b.textContent = 'Pause';
  b.setAttribute('aria-pressed', 'true');
  let vor = null,
    w = +i.value,
    z = 0;
  const tick = t => {
    if (!lauf || !Z.m) return;
    if (vor != null) w += Math.min(120, t - vor) * 0.028;
    vor = t;
    if (t - z > 45) {
      z = t;
      i.value = w;
      maleSonne();
    }
    if (w >= +i.max) {
      laufAus();
      return;
    }
    lauf = requestAnimationFrame(tick);
  };
  lauf = requestAnimationFrame(tick);
}
export function laufAus() {
  if (lauf) {
    cancelAnimationFrame(lauf);
    lauf = null;
  }
  const b = q('[data-tagab]');
  if (b) {
    b.textContent = 'Tag abspielen';
    b.setAttribute('aria-pressed', 'false');
  }
}
