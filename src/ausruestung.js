// Welche Ausrüstung eine Tour braucht und wo man sie leiht.
import { LEIHE, VERLEIH, WEGE } from './inhalt.js';
import { eigen } from './regeln.js';
import { kurzN, tel } from './teile.js';
import { ausTour } from './navi.js';
import { zeig } from './blatt.js';

export const leihText = a => (eigen() ? 'Nimm deine Schneeschuhe mit.' : LEIHE[a.leih][0]);
export const mitSchuh = a => a.ger.includes('schuhe'),
  leihTel = a => {
    const k = LEIHE[a.leih][2];
    return tel(k, VERLEIH.find(v => v[1] == k)[0].split(',')[0] + ' anrufen');
  };

/* Touren */
const GR = {
  gipfel: 'Gipfel und Pässe',
  tag: 'Tagestouren',
  morgen: 'Sonnenaufgang und Abendlicht',
  schnee: 'Schneeschuhe auf signalisierten Trails',
  schneef: 'Schneeschuhe ohne Tafeln am Weg, Eisklettern',
  klein: 'Kleine Wege im Val Ferrera',
  halb: 'Halber Tag',
  drin: 'Bei schlechtem Wetter',
};
// Übersicht: welche Tour braucht was, mieten oder kaufen
export function geraet() {
  const l = f =>
      WEGE.filter(f)
        .map(
          a =>
            `<button class="gz" data-weg="${a.id}"><b>${kurzN(a)}</b>${mitSchuh(a) ? `<span>${a.ger.includes('lvs') ? 'Mit Lawinenset. ' : ''}Schneeschuhe: ${LEIHE[a.leih][1]}${a.zone ? '. Erst die Wildruhezone klären' : ''}</span>` : ''}</button>`,
        )
        .join(''),
    h = k => a => a.ger.includes(k),
    n = WEGE.filter(mitSchuh).length;
  const nach = ausTour('geraet');
  zeig(
    { art: 'geraet' },
    `<h1>Ausrüstung</h1><p>Hast du Schneeschuhe bei dir, gekauft oder gemietet? Dann plant die App auch Touren ein, an denen es keinen Verleih gibt.</p><div class="segment" role="group" aria-label="Schneeschuhe dabei"><button data-schuhe="0" aria-pressed="${!eigen()}">Noch keine</button><button data-schuhe="1" aria-pressed="${eigen()}">Habe ich dabei</button></div><p>Miete die Schneeschuhe und kauf Spikes. Spikes nützen dir fast jeden Tag, Schneeschuhe brauchst du nur für ${n} der ${WEGE.length} Ideen.</p>
  ${
    nach
      ? ''
      : `<h2>Schneeschuhe nötig</h2><h3>Signalisierte Trails</h3>${l(a => mitSchuh(a) && !a.frei && !h('lvs')(a))}<h3 style="margin-top:20px">Ohne Tafeln am Weg</h3><p class="leise">Schneeschuhe allein reichen hier nicht. Auf den Bergtouren ist ein Lawinenset üblich.</p>${l(a => mitSchuh(a) && (a.frei || h('lvs')(a)))}
  <h2>Spikes reichen</h2><p class="leise">Gespurte Winterwege. Ist es griffig, gehst du auch ohne.</p>${l(a => h('spikes')(a) && !mitSchuh(a))}
  <h2>Vorher fragen</h2><p class="leise">Sommerwege. Frag beim Frühstück, ob sie gespurt sind. Liegt viel Neuschnee, brauchst du auch hier Schneeschuhe.</p>${l(h('frag'))}
  <h2>Schlitten, Eis und drinnen</h2><p class="leise">Schlitten mietest du vor Ort. Beim Eisklettern stellt die Schule das technische Material. Im Bad, in der Kirche und im Kino brauchst du nichts.</p>${l(a => h('schlitten')(a) || h('eis')(a))}`
  }
  <h2>Mieten oder kaufen?</h2><table class="preis"><tr><th>Schneeschuhe</th><th>1 Tag</th><th>2 Tage</th><th>5 Tage</th></tr><tr><td>Splügen</td><td>21</td><td>40</td><td>77</td></tr><tr><td>Feldis</td><td>15</td><td>25</td><td>40</td></tr></table><p class="klein leise">In CHF, Preislisten 2026/27. Stöcke kosten in Feldis CHF 5 am Tag, in Splügen fragst du danach.</p>
  <p><b>Für ein bis drei Touren: mieten.</b> Willst du sie jeden Tag dabeihaben, nimm am Montag, 28.12., in Splügen ein Paar für fünf Tage. Frag gleich, ob du es am Neujahrstag zurückgeben kannst.</p>
  <p><b>Kaufen lohnt sich, wenn du sie nach der Reise weiter nutzt.</b> Einfache Modelle kosten bei Decathlon ungefähr CHF 80 bis 90. Sie passen für die signalisierten Trails. Für die Bergtouren brauchst du ein Bergmodell mit Zacken aus Metall und Steighilfe, das kostet deutlich mehr.</p>
  <p>Die Grösse hängt vom Gewicht mit Rucksack ab, nicht von der Schuhgrösse. Als Faustregel: bis 70 kg Grösse 22, bis 100 kg Grösse 25, darüber Grösse 30.</p>
  <h3 style="margin-top:20px">Wo du kaufen kannst</h3><ul class="punkte"><li>Sonntag, 27.12.: Decathlon Chur und Banzer in Thusis haben zu. Splügen Sport hat bis 17 Uhr offen, Dettli-Sport bis 17 Uhr. Dettli-Sport verkauft Spikes. Frag am Telefon, ob es Schneeschuhe zu kaufen gibt.</li><li>Ab Montag: Decathlon Chur, Wiesentalstrasse 98, 9 bis 19 Uhr. Intersport Banzer in Thusis, 8.30 bis 12 und 13.30 bis 18.30 Uhr. Ruf bei Banzer vorher an, ob es Schneeschuhe gibt.</li></ul>${tel('banzer', 'Banzer')}<a class="knopf" href="https://spluegensport.ch/winter/skimiete/" target="_blank" rel="noopener">Miete online reservieren</a>
  <h2>Läden, Zeiten und Preise</h2>${VERLEIH.map(v => `<section class="laden"><h3>${v[0]}</h3><p>${v[2]}</p>${tel(v[1], 'Anrufen')}</section>`).join('')}
  <p class="klein leise">Stand 26.12.2026.</p>`,
  );
}
