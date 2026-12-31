// Eine Tour als Karte in den Listen.
import { GER, PASS, WEGE } from './inhalt.js';
import { S } from './zustand.js';
import { lAlt } from './laden.js';
import { DREI, gastTipp, lstufe, offi, ortOk } from './lage.js';
import { bahnSteht } from './regeln.js';
import { nurFrueh, wach } from './fahrt.js';
import { start } from './plan.js';
import { mini } from './teile.js';
import { passVon, passWeg } from './pass.js';
import { band } from './sonnenband.js';
import { anf } from './heute.js';
import { sortZeile } from './sortieren.js';

export const marken = (a, g) =>
  `<ul class="ger" aria-label="Ausrüstung">${a.ger.map(k => `<li class="${GER[k][1]}">${k == 'spikes' && a.ger.length > 1 ? 'Spikes dazu' : GER[k][0]}</li>`).join('')}${a.d3 ? '<li class="voll">Dreitausender</li>' : ''}${a.nurAuto ? '<li class="warn">Nur mit Auto</li>' : ''}${!offi(a) ? `<li class="warn">${DREI}Nicht bestätigt</li>` : ''}${a.gast ? `<li class="gast">${gastTipp(a)}</li>` : ''}${g && a.vorort && !ortOk(a, S.tag) ? '<li class="warn">Neu nachfragen</li>' : ''}${nurFrueh(a.id, S.tag) ? `<li class="warn">${(start(a.id, S.tag) || '') < '08:00' ? 'Vor dem Frühstück' : 'Frühstück knapp'}</li>` : ''}${g && a.art != 'drin' && lstufe(a) > (a.bis || 3) && !lAlt() ? `<li class="warn">Bei Lawinenstufe ${lstufe(a)} nicht</li>` : ''}${(k => (k && !passWeg(k) ? `<li class="gast">${PASS[k][0].match(/bahn|Gondel/) ? 'Bahn' : 'Eintritt'} im Pass gratis</li>` : ''))(passVon(a.id))}${g && bahnSteht(a, S.tag) ? '<li class="warn">Die Bahn steht wohl</li>' : ''}${a.zone ? '<li class="warn">Erst die Wildruhezone klären</li>' : ''}</ul>`;
for (const a of WEGE) a.name = a.name.replace(/(\d) (m)\b/g, '$1\u00a0$2');
export const fakten = x =>
  (a => [a.zeit, a.km && a.km.toString().replace('.', ',') + '\u00a0km', a.hm && a.hm + '\u00a0m hinauf'].filter(Boolean))(
    x.spaet && !wach(S.tag) ? { ...x, ...x.spaet } : x,
  );
export const karteS = k => a => karteW(a).replace('</small>', `</small><small>${sortZeile(a, k)}</small>`);
export const karteW = a =>
  `<article class="weg"><button class="schild" data-weg="${a.id}">${mini(a)}<span><b>${a.name}</b><small>${[...fakten(a), a.frei && 'ohne Tafeln am Weg'].filter(Boolean).join(', ')}</small>${anf(a)}${band(a.id)}${marken(a, 1)}</span></button></article>`;
