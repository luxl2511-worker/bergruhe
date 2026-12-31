// Tab Essen und das Blatt eines Gasthauses.
import { ESSEN, LADEN, TEL } from './inhalt.js';
import { WTL, jetzt, wtag } from './zeit.js';
import { S } from './zustand.js';
import { I, kopf, reihe, rlink, tage } from './teile.js';
import { kann3d } from './karte3d.js';
import { esBild, route } from './bilder.js';
import { wechselGast } from './navi.js';
import { abendT } from './heute.js';
import { zeig } from './blatt.js';

export function offen(e, d) {
  if (e.extra?.[d]) return ['offen', 'ab 19 Uhr'];
  if (e.auf == 'tag') return ['offen', e.zeit ? `offen, ${e.zeit}` : 'offen, Küche erfragen'];
  if (e.auf == '?') return ['', 'anrufen, ob offen'];
  const x = e.auf[wtag(d)];
  if (!x) return ['zu', 'Ruhetag'];
  if (x == '?') return ['', 'anrufen, ob offen'];
  const z = v => String(v).replace('.5', '.30');
  return ['offen', `${z(x[0])} bis ${z(x[1])} Uhr`];
}

/* Essen */
const rang = (e, d) => ({ offen: 0, '': 1, zu: 2 })[offen(e, d)[0]];
export function essen() {
  const d = S.tag,
    ab = abendT(d),
    E = [...ESSEN].sort((a, b) => rang(a, d) - rang(b, d));
  return (
    kopf('Essen', 'Das letzte Postauto aus dem Avers fährt kurz nach 18 Uhr. Darum isst du oben mittags warm und unten abends.') +
    tage() +
    `<div class="rand">
  <section class="feld"><p class="leise">${d == jetzt().tag ? 'Heute Abend' : 'Am ' + WTL[wtag(d)] + 'abend'}</p><h2>${ab[0]}</h2><p>${ab[1]}</p></section>
  <h2>Gasthäuser</h2>${kann3d() ? `<div class="liste">${reihe('data-berg="essen:"', 'karte', 'Alle auf der 3D-Karte')}</div>` : ''}<div class="haeuser">${E.map(
    e => {
      const [c, t] = offen(e, d);
      return `<article class="ess"><button data-ess="${e.id}"><span><b>${e.name}</b><small>${e.ort}</small><small class="${c}">${t.replace(/^offen(, .*)/, 'offen<i>$1</i>')}</small></span></button>${e.tel ? `<a class="ruf" href="tel:${TEL[e.tel]}" aria-label="${e.name} anrufen">${I('tel')}</a>` : ''}</article>`;
    },
  ).join('')}</div>
  <h2>Einkaufen</h2><div class="liste">${LADEN.map(l => {
    const z = d == '2027-01-01' ? l.f : l.auf[wtag(d)];
    return `<a class="zeile" href="${route(l.p)}" target="_blank" rel="noopener">${I('laden')}<span><b>${l.name}</b><small class="${z ? 'offen' : 'zu'}">${z ? z + ' Uhr' : 'zu'}</small><small>${l.t}</small></span>${I('link')}</a>`;
  }).join('')}</div><p class="klein leise">Zeiten aus OpenStreetMap. An Silvester schliessen Läden oft früher.</p>
  <h2>Picknick für Ruhetage</h2><p>Brot aus der Mini-Bäckerei der Alpenrose, Bündner Bergkäse, Geiss-Salsiz aus Ausserferrera und eine Kanne Tee.</p>
  <p class="klein leise">Zeiten von Gasthäusern und Graubünden Ferien, Stand 25.12.2026. Über die Festtage kann etwas abweichen, ein Anruf schadet nie.</p></div>`
  );
}
export function essblatt(id) {
  const e = ESSEN.find(x => x.id == id),
    d = S.tag,
    [c, t] = offen(e, d);
  zeig(
    { art: 'gast', id },
    `${esBild(e)}${wechselGast(id)}<h1>${e.name}</h1><p class="leise">${e.ort}</p><p class="${c}">${WTL[wtag(d)]}: ${t}</p>${e.zeit && e.auf != 'tag' ? `<p>${e.zeit[0].toUpperCase() + e.zeit.slice(1)}</p>` : ''}<h2>Was du dort isst</h2><p>${e.extra?.[d] || e.iss}</p><p class="leise">${e.gut} ${e.satz || ''}</p>${e.tel ? `<a class="knopf voll" href="tel:${TEL[e.tel]}">${I('tel')}Anrufen</a>` : ''}<div class="liste">${rlink(route(e.p), 'Route', '', 'weg')}${rlink(e.url, 'Website', e.q || '', 'info')}</div>`,
    1,
  );
}
