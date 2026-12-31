// Vorschaubilder von Touren und Gasthäusern und die Bildnachweise.
import { HALTE, ORTE } from './orte.js';
import { esc } from './kern.js';
import { hat3d, kann3d } from './karte3d.js';

// Ziele ohne Route zeigen ein Foto des Ortes statt nur Gelände
export const vorBild = a => {
  const o = a.art == 'drin' && (HALTE[a.id] || []).map(k => ORTE[k]).find(o => o.f || o.b);
  return o ? (o.f ? `karte/fotos/${o.f}.jpg` : esc(o.b)) : `karte/vorschau/${a.id}.jpg`;
};
export const poster = (a, blatt) =>
  hat3d(a.id)
    ? `<button class="poster" ${kann3d() ? `data-berg="tour:${a.id}"` : `data-weg="${a.id}"`} aria-label="${a.name}${kann3d() ? ' in 3D ansehen' : ''}"><img src="${vorBild(a)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='karte/vorschau/${a.id}.jpg'">${kann3d() && !blatt ? '<span>In 3D ansehen</span>' : ''}</button>`
    : '';
export const route = p => `https://www.google.com/maps/dir/?api=1&destination=${p[0]},${p[1]}`;
export const esBild = e =>
  e.bild
    ? `<img class="esb" src="${e.bild}" alt="${e.name}" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`
    : e.f
      ? `<img class="esb" src="karte/fotos/${e.f}.jpg" alt="${esc(FOTO[e.f].t)}" loading="lazy" onerror="this.remove()">`
      : '';
export const nachweis = () =>
  `<details><summary>Bilder und Karten: wer sie gemacht hat</summary><p class="klein">Schneebild vom 16.12.2026: enthält veränderte Copernicus-Sentinel-Daten 2026. Gelände: Mapterhorn, swisstopo. Karten: swisstopo, BAFU. Wegenetz: swisstopo, ASTRA. Orte und kleine Wege: © OpenStreetMap-Mitwirkende. Bilder der Gasthäuser kommen direkt von deren Websites. 3D-Karte: MapLibre.</p><ul class="punkte klein">${Object.values(
    FOTO,
  )
    .map(
      f =>
        `<li><a href="${esc(f.q)}" target="_blank" rel="noopener">${esc(f.t)}</a>: ${esc(f.a)}, ${f.lu ? `<a href="${esc(f.lu)}" target="_blank" rel="noopener">${esc(f.l)}</a>` : esc(f.l)}, verkleinert</li>`,
    )
    .join('')}</ul></details>`;
