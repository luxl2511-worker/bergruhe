// Namen und Punkte auf der Karte, ohne dass sie sich überdecken.
import * as M from '../../karte/maplibre-gl.mjs';
import { weg } from '../zustand.js';
import { FARBE, Z, km, ll, spurVon } from './stand.js';
import { halt } from './flug.js';
import { sonneAus } from './sonne.js';
import { abwahl } from './standort.js';

export function marke(p, html, cls, fn, a = 'bottom') {
  const e = document.createElement(fn ? 'button' : 'div');
  e.className = 'mk ' + cls;
  e.innerHTML = html;
  if (fn)
    e.addEventListener('click', x => {
      x.stopPropagation();
      fn();
    });
  const k = new M.Marker({ element: e, anchor: a, opacityWhenCovered: '0' }).setLngLat(ll(p)).addTo(Z.m);
  Z.marken.push(k);
  return k;
}
// Überlappende Schilder ausblenden, das gewählte und die Orte haben Vorrang vor den Gipfeln
export function entwirren() {
  if (!Z.m) return;
  const da = [],
    E = Z.marken.map(k => k.getElement()),
    P = e => (e.classList.contains('an') ? 0 : e.classList.contains('gb') ? 1 : e.classList.contains('ha') ? 2 : 3);
  E.slice()
    .sort((a, b) => P(a) - P(b))
    .forEach(e => {
      const r = e.getBoundingClientRect(),
        zu = da.some(d => r.left < d.right + 3 && r.right > d.left - 3 && r.top < d.bottom + 2 && r.bottom > d.top - 2);
      e.style.visibility = zu ? 'hidden' : '';
      if (!zu) da.push(r);
    });
}

export function leer() {
  Z.punkte = null;
  halt();
  sonneAus();
  abwahl();
  Z.hier = 0;
  Z.marken.forEach(k => k.remove());
  Z.marken = [];
}
export function linien(ids) {
  Z.m
    .getSource('wege')
    .setData({
      type: 'FeatureCollection',
      features: ids
        .filter(spurVon)
        .map(id => ({
          type: 'Feature',
          properties: { id, f: FARBE[weg(id).g] || FARBE.tag },
          geometry: { type: 'LineString', coordinates: spurVon(id).map(ll) },
        })),
    });
}
export function gipfel(pts, r) {
  const da = [];
  GIPFEL.forEach(g => {
    const p = [g[2], g[3]];
    if (
      da.length < (Z.tour ? 9 : 12) &&
      pts.some(v => km(v, p) < r) &&
      !Z.halte.some(h => km(h.pos, p) < 0.4) &&
      !da.some(d => km([d[2], d[3]], p) < 2)
    )
      da.push(g);
  });
  da.forEach(g => marke([g[2], g[3]], `${g[1]}<small>${g[0]} m</small>`, 'gi'));
}
export function an(i) {
  setTimeout(entwirren, 50);
  Z.marken.forEach((k, j) => k.getElement().classList.toggle('an', j == i));
}
export const gipfelAlle = () => GIPFEL.forEach(g => marke([g[2], g[3]], `${g[1]}<small>${g[0]} m</small>`, 'gi'));
