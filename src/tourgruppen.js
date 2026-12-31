// Texte über den Gruppen der Tourenliste, zum Beispiel Bergtouren und kleine Wege.
import { LICHT, WEGE } from './inhalt.js';
import { typ } from './zeit.js';
import { S, auto, weg } from './zustand.js';
import { L, lAlt } from './laden.js';
import { R, T, tagw } from './wetter.js';
import { DREI, LW, kern, skala } from './lage.js';
import { eigen } from './regeln.js';
import { I } from './teile.js';
import { marken } from './tourkarte.js';
import { obenIds } from './heute.js';

export function licht(nur) {
  const d = S.tag,
    so = typ(d) == 'so' && !auto();
  return `<p>Die Berge ringsum leuchten schon ab etwa 8 Uhr. Die Zeiten hier sagen, wann die Sonne dich selbst trifft. Für die ersten drei Plätze startest du vor dem Frühstück ab 8 Uhr.</p>${LICHT.slice(
    0,
    nur || 99,
  )
    .map(l => {
      const w = tagw(l.wx, d, l.von, l.von + 2),
        c = w?.cloud;
      return `<article class="licht"><time>${l.zeit}</time><div><h3>${l.name}</h3><p>${
        so
          ? l.so
          : auto()
            ? l.wk
                .replace(/Bus 07:03, erste/, 'Erste')
                .replace(/^Bus 07:03\. /, '')
                .replace(/Bus 07:20 ab Innerferrera, dann/, 'Ab Pürt')
                .replace(/ Bus 17:40 ab Mathon\./, '')
            : l.wk
      }</p><p class="leise">${c == null ? 'Noch keine Prognose.' : (c < 35 ? 'Die Chancen stehen gut' : c < 70 ? 'Halb Wolken, halb Himmel' : 'Eher bedeckt') + `, ${R(c)} % Wolken, gefühlt ${T(w.feel)}`}</p>${l.weg && obenIds(d).includes(l.weg) ? '<p class="obenh">Der Weg steht unter Heute</p>' : l.weg ? marken(weg(l.weg)) + `<button class="knopf" data-weg="${l.weg}">Weg ansehen</button>` : ''}</div></article>`;
    })
    .join(
      '',
    )}${nur ? '' : '<p class="klein leise">Berechnet aus zwei Höhenmodellen für Ende Dezember, auf etwa 5 bis 10 Minuten genau. Bäume und Häuser sind nicht dabei.</p>'}`;
}
// Was offiziell heisst, steht einmal bei den Bergtouren und Schneeschuhen
export const offiRat =
  '<p class="leise">Offiziell heisst: SAC, SchweizMobil, Tourismus oder swisstopo beschreiben die Route. Täglich kontrolliert wird sie nicht. Stufe und steile Stellen stehen bei jeder Tour.</p>';
export function bergRat() {
  if (lAlt() || !L?.stufe)
    return '<div class="hinweis gelb"><b>Kein aktuelles Lawinenbulletin</b><p>Lade es unter Live, bevor du eine Bergtour planst.</p></div>' + offiRat;
  return `<div class="hinweis ${L.stufe >= 4 ? 'rot' : 'still'}">${skala(L.stufe)}<b>Lawinenstufe ${L.stufe}${L.fein || ''} im Avers, ${LW[L.stufe]}</b>${kern({}) ? `<p>Heikel sind laut SLF Hänge ${kern({}).replace(/^an /, '')}.</p>` : ''}<p class="leise">Neu um 8 und um 17 Uhr.</p></div>${offiRat}`;
}
// Kleine Wege: Sommerwege, im Winter nicht bestätigt
const stIn = () => L?.reg?.in ?? L?.stufe;
export const kleinT = () => {
  const s = stIn() || 0;
  return !lAlt() && s >= 4
    ? 'Heute nicht, die Lawinengefahr ist zu gross'
    : `${WEGE.filter(a => a.g == 'klein').length} Wege im Tal, im Winter nicht bestätigt`;
};
export const kleinRat = () =>
  `<p>Ab Haustür in Innerferrera und ab Ausserferrera. Es sind Sommerwege, und über allen stehen steile Hänge. Frag beim Frühstück, was gespurt ist.</p>${(stIn() || 9) >= 3 && !(L?.stufe >= 4 && !lAlt()) ? `<div class="hinweis still"><b>Kurz und offiziell geht oben im Avers</b><button class="knopf" data-weg="puertjuppa">Pürt nach Juppa, 45 min</button> <button class="knopf" data-weg="obergada">Obergada, 50 min</button></div>` : ''}`;
export const schuhRat = () =>
  `<p>Ruhig sind Roggi\'s Trail und das Val Meltger. Für die meisten Trails holst du die Schneeschuhe am Vortag: Splügen Sport verleiht sie für fünf Tage um CHF 77.</p>${eigen() ? '' : `<div class="liste" style="margin-bottom:0"><button class="zeile" data-geraet>${I('schuh')}<span><b>Hast du Schneeschuhe dabei?</b><small>Sag es der App, dann plant sie auch Trails ohne Verleih ein</small></span>${I('rechts')}</button></div>`}`;
export const ideeRat = () =>
  `<div class="hinweis gelb"><b class="wd">${DREI}Nicht bestätigt</b><p>Diese Linien habe ich aus Wegenetz, Landeskarte und Höhenmodell gesucht. Niemand beschreibt sie als Wintertour, und die App schlägt sie nie von selbst vor. Zeig sie der Gastgeberin oder einem Guide, bevor du gehst.</p><p>Wechten sieht das Höhenmodell nicht. Bleib auf jedem Grat deutlich von der Kante weg.</p></div>`;
