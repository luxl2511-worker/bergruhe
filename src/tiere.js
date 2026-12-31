// Blatt Tiere und Fotos.
import { WEGE } from './inhalt.js';
import { esc } from './kern.js';
import { I, reihe } from './teile.js';
import { ausTour } from './navi.js';
import { ARTEN, KAMERA, MOTIVE, NATUR, REGELN } from './arten.js';
import { zeig } from './blatt.js';

/* Ansichten dazu */
const artBild = a =>
  FOTO['t_' + a.id] ? `<img src="karte/fotos/t_${a.id}.jpg" alt="${esc(FOTO['t_' + a.id].t)}" loading="lazy" onerror="this.remove()">` : '';
export function tiere() {
  zeig(
    { art: 'tiere' },
    `<h1>Tiere und Fotos</h1><p>Mit dem Fernglas siehst du mehr, wenn du stehst. Zehn Minuten an einem Ort bringen mehr als eine Stunde Suchen im Gehen.</p>
  ${
    ausTour('tiere')
      ? ''
      : `<h2>Gute Orte zum Schauen</h2><div class="liste">${WEGE.filter(
          a => NATUR[a.id] && ['bergalga', 'avers', 'libi', 'wald', 'obergada', 'tanatz'].includes(a.id),
        )
          .map(a => reihe(`data-weg="${a.id}"`, 'fern', a.name, NATUR[a.id][0].split('. ')[0].replace(/\.$/, '') + '.'))
          .join('')}</div>`
  }
  <h2>Wer im Tal lebt</h2><p class="leise">Die ersten vier nennt die Region für das Bergalga im Winter. Bei den anderen passt der Lebensraum, versprechen kann sie niemand.</p><div class="arten">${ARTEN.map(a => `<article>${artBild(a)}<div><h3>${a.n}</h3><p>${a.an}</p><p class="leise">${a.wo}</p></div></article>`).join('')}</div><p class="klein leise">Bilder: ${[
    ...new Set(
      ARTEN.map(a => FOTO['t_' + a.id])
        .filter(Boolean)
        .map(f => `${esc(f.a)} (${esc(f.l)})`),
    ),
  ].join(', ')}, über Wikimedia Commons, zugeschnitten.</p>
  <div class="hinweis"><b>Im Winter zählt jeder Meter Abstand</b><ul class="punkte">${REGELN.map(x => `<li>${x}</li>`).join('')}</ul></div>
  <h2>Ideen für Bilder</h2>${MOTIVE.map(m => `<section class="laden"><h3>${m[0]}</h3><p>${m[1]}</p></section>`).join('')}
  <h2>Kamera in der Kälte</h2><ul class="punkte">${KAMERA.map(x => `<li>${x}</li>`).join('')}</ul>`,
  );
}
export const naturTeil = id =>
  NATUR[id]
    ? `<h2>Mit Fernglas und Kamera</h2><dl class="blick"><dt>${I('fern')}<span class="nur">Fernglas</span></dt><dd>${NATUR[id][0]}</dd><dt>${I('kamera')}<span class="nur">Kamera</span></dt><dd>${NATUR[id][1]}</dd></dl><button class="knopf" data-tiere>Tiere und Fotos</button>`
    : '';
