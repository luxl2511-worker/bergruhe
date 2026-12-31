// Reihenfolge der Touren nach Fahrzeit, Höhe oder Schwierigkeit.
import { OFF, PIOT } from './inhalt.js';
import { LS } from './kern.js';
import { lAlt } from './laden.js';
import { lstufe, offi } from './lage.js';
import { anfahrt } from './fahrt.js';
import { I } from './teile.js';
import { spurH } from './bulletin.js';
import { fakten } from './tourkarte.js';

// Sortieren: Wert je Tour, null = kein Wert und immer am Ende. Ski- und Schneeschuhskala sind grob nebeneinander gelegt
export const SORT = {
    eig: ['Eignung für den Tag'],
    auto: ['Fahrzeit Auto'],
    bus: ['Fahrzeit Bus und Bahn'],
    zeit: ['Gehzeit'],
    hm: ['Höhenmeter'],
    hoch: ['Gipfelhöhe'],
    stufe: ['Schwierigkeit'],
  },
  SKALA = ['signalisiert', 'WT1', 'WT2', 'L-', 'WT3', 'L', 'L+', 'WT4', 'WS-', 'WS', 'WS+', 'WT5', 'ZS-', 'ZS'];
export const vergleich = a =>
  `<section data-vergl><h2>Welcher Weg?</h2><p><b>${PIOT.rat}</b></p><table class="preis"><tr><th scope="col">Weg</th><th scope="col">Über 30°</th><th scope="col">Steilste Stelle</th><th scope="col">Unter Steil&shy;hängen</th></tr>${PIOT.reihen
    .map(
      r =>
        `<tr${r[0] == a.id ? ' aria-current="true"' : ''}><td>${r[1]}${r[0] == a.id ? '<br><small class="leise">diese Tour</small>' : ''}</td>${r
          .slice(2)
          .map(x => `<td>${x}</td>`)
          .join('')}</tr>`,
    )
    .join(
      '',
    )}</table><p class="klein leise">Über 30°: gelaufene Meter, hin und zurück. Unter Steilhängen: Anteil der Linie.</p><ul class="punkte">${PIOT.dazu.map(x => `<li>${x}</li>`).join('')}</ul>${[
    ['piot', 'Weg des SAC ansehen'],
    ['piotue', 'Überschreitung ansehen'],
  ]
    .filter(x => x[0] != a.id)
    .map(x => `<button class="alle" data-weg="${x[0]}">${x[1]}${I('rechts')}</button>`)
    .join('')}</section>`;
export const sortW = () => {
  const s = LS.get('sort', {});
  return SORT[s.k] ? s : { k: 'eig' };
};
const grad = a =>
  (offi(a) &&
    ({ signalisiert: SKALA[0], 'WT3-': 'WT3' }[a.wt] ||
      a.wt?.replace('Ski ', '') ||
      OFF[a.id]?.[0].match(/Stufe ((?:WT|WS|ZS|L)[-+\d]*)/)?.[1] ||
      (/^(Winterweg|Signalisiert|Schneeschuhtrail|Schlitte)/.test(OFF[a.id]?.[0] || '') ? SKALA[0] : null))) ||
  null;
const gipfelM = a => (a.art == 'drin' ? null : +(a.name.match(/(\d{4})\s?m/)?.[1] || spurH(a)?.m[1] || 0) || null);
export function sortZahl(a, k, d) {
  const raus = a.art != 'drin',
    x = k == 'auto' || k == 'bus' ? anfahrt(a, d) : 0;
  if (k == 'auto' || k == 'bus') return x ? x[k] : a.ort == 'inn' ? 0 : null;
  if (k == 'zeit') {
    const m = raus && fakten(a)[0]?.match(/^(?:(\d+) (?:bis \d+ )?h ?(\d+)?|(\d+) min)$/);
    return m ? (m[3] ? +m[3] : m[1] * 60 + +(m[2] || 0)) : null;
  }
  if (k == 'hm') return raus && a.hm != null ? +a.hm : null;
  if (k == 'hoch') return gipfelM(a);
  const s = raus ? SKALA.indexOf(grad(a)) : -1;
  return s < 0 ? null : s;
}
export const sortZeile = (a, k) =>
  [
    k == 'hoch' && gipfelM(a) && `höchster Punkt ${gipfelM(a)}\u00a0m`,
    k == 'stufe' && grad(a) && (grad(a) == SKALA[0] ? 'signalisierter Weg' : 'Stufe ' + grad(a)),
    a.art != 'drin' && (lAlt() || !lstufe(a) ? 'Lawinenstufe nicht bekannt' : 'Lawinenstufe ' + lstufe(a)),
  ]
    .filter(Boolean)
    .join(', ')
    .replace(/^./, c => c.toUpperCase());
