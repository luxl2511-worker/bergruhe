// Tab Touren mit Filtern und Liste.
import { LICHT, WEGE, ZU } from './inhalt.js';
import { $ } from './kern.js';
import { WTL, wtag } from './zeit.js';
import { S } from './zustand.js';
import { offi } from './lage.js';
import { geht, planbar, punkte } from './regeln.js';
import { I, kopf, rega, reihe, tage } from './teile.js';
import { mitSchuh } from './ausruestung.js';
import { kann3d } from './karte3d.js';
import { nachweis } from './bilder.js';
import { ladZeile } from './paket.js';
import { NATUR } from './arten.js';
import { karteS, karteW } from './tourkarte.js';
import { obenIds } from './heute.js';
import { SORT, sortW, sortZahl } from './sortieren.js';
import { bergRat, ideeRat, kleinRat, licht, offiRat, schuhRat } from './tourgruppen.js';
import { suche, worte } from './suche.js';

export const FI = {
  alle: ['Alles'],
  passt: ['Passt noch'],
  klein: ['Kleine Wege'],
  gipfel: ['Bergtouren'],
  drei: ['3000er'],
  idee: ['Wilde Ideen'],
  tag: ['Tagestouren'],
  morgen: ['Sonnenaufgang'],
  schnee: ['Mit Schneeschuhen'],
  ohne: ['Ohne Schneeschuhe'],
  halb: ['Halber Tag'],
  drin: ['Schlechtes Wetter'],
  natur: ['Tiere und Fotos'],
  tuer: ['Ohne Fahrt'],
};
// passt: was an diesem Tag noch geht, nach denselben harten Regeln wie der Vorschlag
export const FILTER = {
  alle: () => 1,
  passt: a => a.haupt && planbar(a, S.tag) && geht(a, S.tag),
  klein: a => a.g == 'klein',
  gipfel: a => a.g == 'gipfel',
  drei: a => a.d3,
  idee: a => a.g == 'idee',
  tag: a => a.g == 'tag',
  morgen: a => a.g == 'morgen',
  schnee: mitSchuh,
  ohne: a => !mitSchuh(a) && a.art != 'drin',
  halb: a => a.g == 'halb',
  drin: a => a.g == 'drin',
  natur: a => NATUR[a.id] && !a.frei,
  tuer: a => a.ort == 'inn',
};
function tourListe() {
  const d = S.tag,
    oben = obenIds(d),
    sucht = worte(S.q || '').length > 0;
  const so = sortW(),
    nurAndere = f => a => f(a) && !oben.includes(a.id),
    sort0 = f =>
      so.k == 'eig'
        ? eig(f)
        : WEGE.filter(f)
            .map(a => [a, sortZahl(a, so.k, d)])
            .sort((x, y) => (x[1] == null) - (y[1] == null) || (so.ab ? y[1] - x[1] : x[1] - y[1]) || x[0].name.localeCompare(y[0].name, 'de'))
            .map(x => x[0]),
    karte = so.k == 'eig' ? karteW : karteS(so.k),
    eig = f =>
      WEGE.filter(f)
        .map(a => [a, punkte(a, d) - (planbar(a, d) && geht(a, d) ? 0 : !offi(a) || a.zone ? 40 : 20)])
        .sort((x, y) => y[1] - x[1])
        .map(x => x[0]),
    kurz = S.filter == 'alle',
    mehr = (k, n) => `<button class="alle" data-fi="${k == 'schneef' ? 'schnee' : k}" data-hin>Alle ${n} zeigen${I('rechts')}</button>`,
    sort = f => sort0(nurAndere(f)),
    li = (f, k) => {
      const x = sort(f),
        z = kurz && x.length > 4 ? x.slice(0, 3) : x;
      return !x.length
        ? '<p class="leise">Was hierzu passt, steht schon unter Heute.</p>'
        : `<div class="touren">${z.map(a => karte(a)).join('')}${z.length < x.length ? mehr(k, x.length) : ''}</div>`;
    },
    g = k =>
      k == 'morgen'
        ? licht(kurz && 2) + (kurz ? mehr(k, LICHT.length) : '')
        : (k == 'gipfel' || k == 'drei' ? bergRat() : k == 'klein' ? kleinRat() : k == 'idee' ? ideeRat() : k == 'schnee' ? schuhRat() : '') +
          li(a => (k == 'drei' ? a.d3 : a.g == k), k);
  if (sucht) {
    const r = suche(S.q),
      imF = a => FILTER[S.filter](a),
      hit = a => r.has(a.id),
      x = sort0(a => hit(a) && imF(a)),
      alle = WEGE.filter(hit).length,
      n = x.length;
    if (so.k == 'eig') x.sort((a, b) => r.get(b.id) - r.get(a.id));
    const wort = S.q.trim().replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`),
      ganz = alle > n ? `<button class="knopf" data-ueberall>${alle == 1 ? 'Die eine' : `Alle ${alle}`} ohne Filter zeigen</button>` : '';
    return `<p class="leise fund" role="status">${n ? `${n} ${n == 1 ? 'Tour' : 'Touren'} zu «${wort}»${S.filter == 'alle' ? '' : ` im Filter ${FI[S.filter][0]}`}` : alle ? `Im Filter ${FI[S.filter][0]} passt nichts zu «${wort}».` : `Keine Tour passt zu «${wort}». Such nach einem Gipfel, einem Ort, einem Tal oder nach der Art, zum Beispiel Schneeschuhe.`}</p>${n ? `<div class="touren" data-treffer>${x.map(a => (oben.includes(a.id) ? karte(a).replace('</b>', '</b><small class="obenh">Steht unter Heute</small>') : karte(a))).join('')}</div>` : ''}${ganz}`;
  }
  if (S.filter == 'passt') {
    const x = sort(FILTER.passt);
    return `<h2>Passt am ${WTL[wtag(d)]} noch</h2><p class="leise">${x.length ? 'Wetter, Lawinenlage und Zeit reichen dafür. Tippe eine an und plane sie ein.' : 'Für diesen Tag passt sonst keine Tour mehr.'}</p><div class="touren" data-passtliste>${x.map(a => karte(a)).join('')}</div>`;
  }
  return S.filter == 'natur'
    ? `<div class="liste">${reihe('data-tiere', 'fern', 'Tiere erkennen, Bilder finden', 'Wer im Tal lebt und wie du nah genug kommst')}</div>` +
        li(a => NATUR[a.id] && !a.frei)
    : S.filter == 'tuer'
      ? li(a => a.ort == 'inn')
      : S.filter == 'schnee' && so.k != 'eig'
        ? schuhRat() + li(mitSchuh)
        : S.filter == 'schnee'
          ? schuhRat() +
            `<h2>Signalisierte Trails</h2>${li(a => mitSchuh(a) && offi(a) && !a.frei && a.id != 'schneeschuh')}<h2>Offizielle Routen ohne Tafeln</h2>${offiRat}${li(a => mitSchuh(a) && offi(a) && (a.frei || a.id == 'schneeschuh'))}` +
            (WEGE.some(a => mitSchuh(a) && !offi(a)) ? `<h2>Nicht bestätigt</h2>${li(a => mitSchuh(a) && !offi(a))}` : '')
          : S.filter == 'ohne'
            ? li(a => !mitSchuh(a) && a.art != 'drin')
            : S.filter == 'alle'
              ? (x =>
                  `<h2>${oben.length ? 'Weitere' : 'Alle'} Touren für ${WTL[wtag(d)]}</h2><p class="leise">${so.k == 'eig' ? 'Oben steht, was zu Wetter, Schnee und Fahrplan passt.' : `Nach ${SORT[so.k][0]} geordnet, nicht danach, was heute passt. Was keinen Wert hat, steht am Ende.${so.k == 'stufe' ? ' Ski- und Schneeschuhstufen sind zwei Skalen, ihre Reihenfolge ist nur ungefähr.' : ''}`}</p><div class="touren" data-rang>${(S.ganz ? x : x.slice(0, 10)).map(a => karte(a)).join('')}${S.ganz ? '' : `<button class="alle" data-ganz>Alle ${x.length} zeigen${I('rechts')}</button>`}</div>`)(
                  sort(() => 1),
                )
              : g(S.filter);
}
const notruf = () =>
  `${rega()}<a class="zeile not" href="tel:112">${I('tel')}<span><b>Notruf 112</b><small>Sag im Haus, wohin du gehst. Um 16:45 Uhr wird es dunkel</small></span></a>`;
export function raus() {
  const d = S.tag,
    so = sortW(),
    n = obenIds(d).length;
  return (
    kopf('Touren', 'Zu Fuss, mit Schneeschuhen oder mit dem Schlitten.') +
    tage() +
    `<div class="rand${worte(S.q || '').length ? ' sucht' : ''}">
  <div class="such" role="search">${I('lupe')}<input type="search" id="suche" value="${(S.q || '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)}" placeholder="Tour, Ort oder Tal" aria-label="Touren suchen" enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"><button data-leer aria-label="Suche leeren"${S.q ? '' : ' hidden'}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m6.500 6.500 11 11M17.500 6.500l-11 11"/></svg></button></div>
  <div class="ohnesuche">${n ? `<div class="liste">${reihe('data-tab="heute"', 'stern', n > 1 ? `Die zwei besten für ${WTL[wtag(d)]}` : `Der Tipp für ${WTL[wtag(d)]}`, n > 1 ? 'Stehen unter Heute, hier sind alle anderen' : 'Steht unter Heute, hier sind alle anderen')}</div>` : ''}
  ${kann3d() ? `<button class="poster gross" data-berg="alle"><img src="karte/vorschau/alle.jpg" alt="Das Gebiet von oben mit allen Touren" onerror="this.remove()"><span>${I('karte')}Alle Touren in 3D</span></button>` : ''}
  <div class="liste">${reihe(kann3d() ? 'data-berg="hier:"' : 'data-flachort', 'karte', 'Wo bin ich', 'Karte mit allen Wegen im Gebiet')}${notruf()}</div></div>
  <div class="filter" role="group" aria-label="Touren filtern">${Object.entries(FI)
    .map(([k, v]) => `<button data-fi="${k}" aria-pressed="${k == S.filter}">${v[0]}</button>`)
    .join('')}</div>
  <div class="sort"><label><span>Sortieren</span><select id="sort">${Object.entries(SORT)
    .map(([k, v]) => `<option value="${k}"${k == so.k ? ' selected' : ''}>${v[0]}</option>`)
    .join(
      '',
    )}</select></label>${so.k == 'eig' ? '' : `<button data-dreh aria-label="${so.ab ? 'Absteigend' : 'Aufsteigend'} sortiert, Richtung umkehren">${I(so.ab ? 'ab' : 'auf')}</button>`}</div>
  <div id="tourl">${tourListe()}</div>
  <div class="liste nursuche">${notruf()}</div>
  <h2>Vorbereiten</h2><div class="liste">${reihe('data-tiere', 'fern', 'Tiere und Fotos', 'Wer im Tal lebt, Motive, Kamera in der Kälte')}${reihe('data-geraet', 'schuh', 'Ausrüstung', 'Was du für welche Tour brauchst, mieten oder kaufen, Läden und Preise')}${reihe('data-lw=""', 'info', 'Lawinenwissen', 'Probleme, Stufen, Alarmzeichen, auch ohne Netz')}${reihe('data-tab="live" data-ziel="wege"', 'info', 'Sind die Wege offen?', 'Die Berichte aus Avers, Schams und Splügen, unter Live')}${kann3d() ? ladZeile() : ''}</div>
  <details><summary>Im Winter geschlossen</summary><ul class="punkte">${ZU.map(z => `<li>${z}</li>`).join('')}</ul></details>${nachweis()}</div>`
  );
}
// Beim Tippen nur die Liste neu, sonst verliert das Feld den Fokus
export function suchMal() {
  const j = worte(S.q).length > 0;
  $('#tourl').innerHTML = tourListe();
  $('#suche').parentNode.parentNode.classList.toggle('sucht', j);
  $('[data-leer]').hidden = !S.q;
}
