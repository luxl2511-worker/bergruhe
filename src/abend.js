// Blatt mit Ideen für den Abend, passend zu Himmel und Tag.
import { TAGE, TEL } from './inhalt.js';
import { jetzt, lang, uhr } from './zeit.js';
import { S, auto, nah } from './zustand.js';
import { tagw } from './wetter.js';
import { bus } from './fahrt.js';
import { vorschlag } from './plan.js';
import { reihe, tel } from './teile.js';
import { hat3d, kann3d } from './karte3d.js';
import { ABENDS, DUNKEL, DUNKELAB } from './abenddaten.js';
import { zeig } from './blatt.js';

// Passt zum Wetter des Abends: klar, Schneefall oder drinnen
function dunkelWahl(d) {
  const w = tagw('inn', d, 18, 23),
    klar = !!w && w.cloud < 50,
    sn = !!w && w.snow >= 0.5,
    n = Math.max(0, TAGE.indexOf(d));
  const p = DUNKEL.filter(
      x =>
        (x.w != 'klar' || klar) &&
        (x.w != 'schnee' || sn) &&
        !x.nicht?.includes(d) &&
        !(x.id == 'bad' && d == jetzt().tag && !auto() && !bus('inn', 'and', uhr(jetzt().min), d)),
    ),
    vorn = p.filter(x => x.w),
    rest = p.filter(x => !x.w);
  return [
    ...vorn.slice(n % Math.max(1, vorn.length)),
    ...vorn.slice(0, n % Math.max(1, vorn.length)),
    ...rest.slice((n * 2) % rest.length),
    ...rest.slice(0, (n * 2) % rest.length),
  ];
}
// Was noch erreichbar ist: heute nur, solange der Bus oder die Anmeldung nicht vorbei ist
const events = d => (ABENDS[d] || []).filter(e => d != jetzt().tag || jetzt().min <= (auto() ? e.a : e.b));
const fahrt = e => (auto() ? e.auto || '' : e.bus || '');
const mondText = d => {
  const m = DUNKELAB[d];
  return m
    ? `Richtig dunkel ist es ab ${m[0].replace(':', '.')} Uhr. Der Mond kommt erst gegen ${m[1].replace(':', '.').replace(/ Uhr$/, '')} Uhr.`
    : '';
};
export function dunkel() {
  const d = S.tag,
    ev = events(d),
    w = tagw('inn', d, 18, 23),
    L = dunkelWahl(d),
    rest = DUNKEL.filter(x => !L.includes(x));
  const eintrag = x =>
    `<section class="laden"><h3>${x.n}</h3><p class="leise">${x.z}${x.d ? ', drinnen' : ', draussen'}</p><p>${x.t}</p>${x.tel ? tel(x.tel, 'Anrufen') : ''}${x.buch ? '<button class="knopf" data-tab="ruhe" data-ziel="tagebuch">Zum Tagebuch</button>' : ''}${x.berg && kann3d() && hat3d(vorschlag(nah(d, 1) || d)) ? `<button class="knopf" data-berg="tour:${vorschlag(nah(d, 1) || d)}">Karte öffnen</button>` : ''}</section>`;
  zeig(
    { art: 'dunkel' },
    `<h1>Wenn es dunkel ist</h1><p class="leise">${lang(d)}. ${mondText(d)}${w ? ` ${w.cloud < 50 ? 'Der Himmel soll offen sein.' : w.snow >= 0.5 ? 'Es soll schneien.' : 'Es bleibt wohl bewölkt.'}` : ''}</p>
  ${ev.map(e => `<div class="feld"><p class="leise">${e.z}</p><h2>${e.n}</h2><p>${e.t}</p>${fahrt(e) ? `<p>${fahrt(e)}</p>` : ''}<div class="tasten"><a class="knopf voll" href="${e.u}" target="_blank" rel="noopener">Angaben ansehen</a>${e.tel ? `<a class="knopf" href="tel:${TEL[e.tel]}">Anrufen</a>` : ''}${e.ruf && !auto() ? `<a class="knopf" href="tel:${TEL.rufbus}">Rufbus anmelden</a>` : ''}</div></div>`).join('')}
  <h2>Ideen für diesen Abend</h2>${L.map(eintrag).join('')}${rest.length ? `<h2>Bei anderem Wetter</h2>${rest.map(eintrag).join('')}` : ''}`,
  );
}
export const dunkelZeilen = d => {
  if (d == TAGE[6]) return '';
  const ev = events(d),
    x = dunkelWahl(d)[0];
  return (
    ev
      .map(e =>
        reihe('data-dunkel', 'tag', e.n, `${e.k || `${e.z[0].toUpperCase() + e.z.slice(1)}. ${fahrt(e).split('. ')[0].replace(/\.$/, '')}`}`.trim()),
      )
      .join('') + reihe('data-dunkel', 'lampe', 'Wenn es dunkel ist', `${x.n} und ${DUNKEL.length - 1} weitere Ideen`)
  );
};
