// Kartenbild, Ebenen, Legende und ihr Menü.
import { Ort, nameVon } from '../navi.js';
import { D, Z, q } from './stand.js';
import { NL } from './stil.js';
import { abwahl, netzLaden } from './standort.js';

// Das Schneebild bleibt immer darunter, dann ist ohne Netz nie eine leere Karte zu sehen
const GRUND = { schnee: ['weit', 'schnee', 'nah', 'relief'], karte: ['weit', 'schnee', 'karte'], luft: ['weit', 'schnee', 'luft'] };

export function grund(g) {
  for (const l of new Set(Object.values(GRUND).flat())) Z.m.setLayoutProperty(l, 'visibility', GRUND[g].includes(l) ? 'visible' : 'none');
  D.querySelectorAll('[data-grund]').forEach(b => b.setAttribute('aria-pressed', b.dataset.grund == g));
}
export function ebene(e, an) {
  (e == 'netz' ? NL : [e]).forEach(l => Z.m.setLayoutProperty(l, 'visibility', an ? 'visible' : 'none'));
  if (e == 'netz' && an) netzLaden();
  if (e == 'netz' && !an) abwahl();
  q(`[data-ebene=${e}]`).setAttribute('aria-pressed', an);
  legende();
}
export function setzWechsel(h) {
  q('.wechselort').innerHTML = h;
  D.classList.toggle('mitwechsel', !!h);
}
// Was gerade gefärbt ist, steht auch bei geschlossenem Menü auf der Karte
function legende() {
  const an = e => q(`[data-ebene=${e}]`).getAttribute('aria-pressed') == 'true';
  q('.legende').innerHTML = [
    ['hang', 'über 30°'],
    ['wild', 'Wildruhe'],
  ]
    .filter(([e]) => an(e))
    .map(([e, n]) => `<span><i class="farbe ${e}"></i>${n}</span>`)
    .join('');
}
// Öffnet oder schliesst das Menü der Ebenen. Gibt zurück, ob sich etwas geändert hat
export function menue(auf) {
  const e = Z.m && q('.ebenen');
  if (!e || e.hidden != auf) return false;
  e.hidden = !auf;
  q('[data-menue]').setAttribute('aria-expanded', auf);
  if (!auf) q('[data-menue]').focus({ preventScroll: true });
  return true;
}
window.bergMenue = menue;
const strich = d => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const zeichenEbenen = strich(
    '<path d="m12 4 8.500 4.500-8.500 4.500-8.500-4.500ZM3.500 12.500l8.500 4.500 8.500-4.500M3.500 16.500 12 21l8.500-4.500"/>',
  ),
  zeichenOrt = strich('<circle cx="12" cy="12" r="6.500"/><circle cx="12" cy="12" r="2"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3"/>');
const zeichenZu = strich('<path d="m6.500 6.500 11 11M17.500 6.500l-11 11"/>'),
  zeichenZurueck = strich('<path d="m15 5-7 7 7 7"/>');
// Das Kreuz schliesst bis zum Tab. Liegt noch etwas darunter, steht dort der Pfeil zurück
export function zeigZurueck() {
  const unter = Ort.st.at(-2),
    b = q('[data-bergzu]');
  b.innerHTML = unter ? zeichenZurueck : zeichenZu;
  b.setAttribute('aria-label', unter ? `Zurück zu ${nameVon(unter)}` : 'Karte schliessen');
}
