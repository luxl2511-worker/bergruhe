// Alle Touren oder alle Gasthäuser als Punkte.
import { ESSEN, WEGE } from '../inhalt.js';
import { ORTE } from '../orte.js';
import { auf, oben, wechselGast } from '../navi.js';
import { Z, ort, q, spurVon, strecke } from './stand.js';
import { ebene, setzWechsel } from './ebenen.js';
import { an, leer, linien, marke } from './marken.js';
import { essKarte, setzLeiste, tourKarte } from './leiste.js';
import { KAM, alles, hin } from './kamera.js';
import { halt } from './flug.js';
import { abwahl } from './standort.js';

// Übersicht: alle Touren oder Gasthäuser als Punkte. Die Liste dazu steht im Tab, hier erscheint nur das Gewählte

function uebersicht(titel, hinweis) {
  leer();
  Z.tour = null;
  Z.spur = null;
  Z.halte = [];
  q('h2').textContent = titel;
  q('.flug').hidden = true;
  setzWechsel('');
  ebene('hang', false);
  ebene('wild', false);
  ebene('netz', false);
  q('.stand').textContent = '';
  setzLeiste(`<article><div class="tx"><p>${hinweis}</p></div></article>`, () => {});
}
export function waehle(i, flug = true) {
  const p = Z.punkte?.[i];
  if (!p) return;
  halt();
  abwahl();
  Z.punkte.wahl = i;
  setzLeiste(p.karte(), () => {});
  an(p.marke);
  if (flug) p.hin();
}
export function zeigAlle(sofort) {
  uebersicht('Alle Touren', 'Tippe auf einen Namen oder einen Weg. Näher heran erscheinen mehr Namen.');
  const T = WEGE.filter(a => spurVon(a.id) && !['puertjuppa', 'juf', 'obergada'].includes(a.id));
  linien(T.map(a => a.id));
  const mi = a => {
    const w = spurVon(a.id),
      s = strecke(w);
    return ort(
      w,
      s,
      s.at(-1) *
        ([
          'pradasch',
          'grosshorn',
          'grimsla',
          'huereli',
          'hoejabuel',
          'boedagrat',
          'rappalohn',
          'wengahorn',
          'tguma',
          'guggernuell',
          'zwoelfi',
          'chlin',
          'fluagrind',
          'rappagrat',
          'houggrat',
          'sascel',
          'wissberg',
          'maerc',
          'tscheisch',
          'juferhorn',
          'mittlerwiss',
          'surpare',
          'piot',
          'chamuotsch',
          'suvretta',
          'surgonda',
          'chilchalp',
          'wannagrat',
          'valserberg',
          'wenglis',
          'safierberg',
          'mittaghorn',
          'praezer',
          'schluechtli',
          'fulhorn',
        ].includes(a.id) ||
        a.id == 'flue' ||
        a.id == 'faller' ||
        a.id == 'rappa' ||
        a.id == 'suretta' ||
        a.id == 'bles' ||
        a.id == 'libi'
          ? 0.5
          : a.id == 'avers'
            ? 0.75
            : 0.4),
    );
  };
  Z.punkte = T.map((a, i) => {
    marke(mi(a), `<b>${KURZ[a.id] || a.name}</b>`, 'ha' + (a.frei ? ' fr' : '') + (a.g == 'gipfel' ? ' gb' : ''), () => waehle(i));
    return { id: a.id, marke: i, karte: () => tourKarte(a), hin: () => alles(spurVon(a.id), false, KAM[a.id]?.b ?? 0, 55) };
  });
  marke(ORTE.inn.p, '<b>Alpenrose</b>', 'ha hm', () => {});
  alles(
    T.flatMap(a => spurVon(a.id)),
    sofort,
    Z.m.getContainer().clientWidth < Z.m.getContainer().clientHeight ? 0 : 90,
  );
}
export function zeigEssen(id, sofort) {
  uebersicht('Essen im Tal', 'Tippe auf ein Gasthaus.');
  linien([]);
  const E = ESSEN.filter(e => e.p),
    zeigWechsel = e => {
      if (oben()?.art == 'gast') {
        auf({ art: 'gast', id: e.id, sicht: 'karte' });
        setzWechsel(wechselGast(e.id, true));
      }
    };
  Z.punkte = E.map((e, i) => {
    marke(e.p, `<b>${e.name}</b>`, 'ha es', () => {
      zeigWechsel(e);
      waehle(i);
    });
    return { id: e.id, marke: i, karte: () => essKarte(e), hin: () => hin(e.p) };
  });
  const i = E.findIndex(e => e.id == id);
  alles(
    E.map(e => e.p),
    sofort || i >= 0,
    128,
  );
  if (i >= 0) {
    setzWechsel(wechselGast(id, true));
    setTimeout(() => Z.m && Z.punkte && Z.punkte.wahl == null && waehle(i), 60);
  }
}
const KURZ = {
  pradasch: 'Pradaschier',
  sascel: 'Sascelpass',
  wissberg: 'Wissberg',
  maerc: 'Piz dal Märc',
  tscheisch: 'Tscheischhorn',
  juferhorn: 'Juferhorn',
  mittlerwiss: 'Mittler Wissberg',
  surpare: 'Piz Surparé',
  piot: 'Piz Piot',
  piotue: 'Überschreitung Piz Piot',
  chamuotsch: 'Corn Chamuotsch',
  suvretta: 'Corn Suvretta',
  surgonda: 'Piz Surgonda',
  chilchalp: 'Chilchalphorn',
  wannagrat: 'Wannagrat',
  valserberg: 'Valserberg',
  wenglis: 'Wenglispitz',
  safierberg: 'Safierberg',
  mittaghorn: 'Mittaghorn',
  praezer: 'Präzer Höhi',
  schluechtli: 'Schlüechtli',
  fulhorn: 'Fulhorn',
  zwoelfi: 'Zwölfihorn',
  chlin: 'Chlin Hüreli',
  juferalp: 'Jufer Alp',
  sufersee: 'Sufnersee',
  dorfwald: 'Dorfwald Sufers',
  grattguma: 'Grat zum Tguma',
  fluagrind: 'Fluagrind',
  rappagrat: 'Rappakopf-Grat',
  houggrat: 'Houggrätli',
  feldisrund: 'Feldis',
  sarnrund: 'Sarneralp',
  tguma: 'Tguma',
  guggernuell: 'Guggernüll',
  darlux: 'Piz Darlux',
  glaserrund: 'Glaserrunde',
  grosshorn: 'Grosshorn',
  grimsla: 'Grimsla',
  huereli: 'Hüreli',
  hoejabuel: 'Höjabüel',
  boedagrat: 'Bödagrat',
  rappalohn: 'Rappakopf ab Lohn',
  wengahorn: 'Wengahorn',
  dreib: 'Dreibündenstein',
  sanb: 'San Bernardino',
  rappa: 'Rappakopf',
  faller: 'Fallerfurgga',
  suretta: 'Surettaseen',
  avers: 'Avers',
  rhein: 'Rheinwald',
  libi: 'Libi-See',
  tanatzfrueh: 'Tanatzhöhi',
  schams: 'Schams',
  panell: 'Panell',
  flue: 'Uf da Flüe',
  bles: 'Val Madris',
  cap: 'Capettawold',
  macsur: 'Macsur',
  bergalga: 'Bergalga',
  wald: 'Hängebrücke',
  schlitten: 'Schlitteln Cröt',
  ausser: 'Ausserferrera',
};
