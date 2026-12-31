// Ansicht einer einzelnen Tour.
import { S, weg } from '../zustand.js';
import { ampelKurz, offi } from '../lage.js';
import { wechselTour } from '../navi.js';
import { Z, dez, halteVon, ll, ort, q, spurVon, strecke } from './stand.js';
import { ebene, setzWechsel } from './ebenen.js';
import { gipfel, leer, linien, marke } from './marken.js';
import { desktop, halteKarte, links, setzLeiste, zuKarte } from './leiste.js';
import { KAM, alles, flieg, rand } from './kamera.js';
import { halt } from './flug.js';

export function zeigTour(id, sofort) {
  leer();
  for (const l of ['hang', 'wild']) Z.m.setPaintProperty(l, 'raster-opacity', 0.6);
  Z.tour = id;
  const a = weg(id),
    w = spurVon(id);
  Z.spur = w;
  Z.len = w && strecke(w);
  Z.halte = halteVon(id);
  linien([id]);
  const pts = w || Z.halte.map(h => h.pos);
  Z.halte.forEach((h, i) =>
    marke(h.pos, `<b>${h.n}</b>`, 'ha', () => {
      halt();
      zuKarte(i + 1);
      nah(i);
    }),
  );
  gipfel(pts, 5);
  q('h2').textContent = a.name;
  q('.flug').hidden = !w;
  setzWechsel(wechselTour(id, true));
  ebene('hang', !!a.frei);
  ebene('wild', !!a.wild);
  ebene('netz', true);
  const s = TOUR[id] && TOUR[id].p.map(p => p[1]);
  setzLeiste(
    `<article data-i="0"><div class="tx"><h3>${a.name}</h3><p class="leise">${[a.zeit, a.km && dez(a.km) + ' km', a.hm && a.hm + ' m hinauf', s && `höchster Punkt ${Math.max(...s)} m`].filter(Boolean).join(', ')}</p>${ampelKurz(a, S.tag)}${Z.halte.length > 1 ? `<p>${desktop() ? 'Darunter steht' : 'Wisch weiter, dann siehst du'}, was am Weg liegt.</p>` : offi(a) ? `<p>${a.kurz}</p>` : ''}</div></article>` +
      Z.halte.map((h, i) => halteKarte(h, i + 1)).join(''),
    i => (i ? nah(i - 1) : alles(pts)),
  );
  q('.stand').textContent = '';
  alles(pts, sofort);
}
function nah(i) {
  const h = Z.halte[i];
  if (!h) return;
  Z.passt = null;
  const b = h.x != null ? richtung(h.x) : (KAM[Z.tour]?.b ?? 0);
  flieg({ center: ll(h.pos), zoom: 14.1, pitch: 64, bearing: b, padding: { top: 60, bottom: rand().bottom, left: links(), right: 0 } });
  Z.marken.forEach((k, j) => j < Z.halte.length && k.getElement().classList.toggle('an', j == i));
}
export const richtung = x => {
  const L = Z.len.at(-1),
    a = ort(Z.spur, Z.len, x > L - 0.3 ? x - 0.6 : x),
    b = ort(Z.spur, Z.len, x > L - 0.3 ? x : x + 0.6);
  return (Math.atan2((b[1] - a[1]) * Math.cos((a[0] * Math.PI) / 180), b[0] - a[0]) * 180) / Math.PI;
};
