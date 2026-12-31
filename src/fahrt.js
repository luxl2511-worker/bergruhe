// Fahrzeiten mit Bus und Auto, früh los oder nach dem Frühstück.
import { LS } from './kern.js';
import { typ, uhr, zuMin } from './zeit.js';
import { auto, weg } from './zustand.js';
import { BAHN } from './regeln.js';
import { schritte, start } from './plan.js';

export const FOLGE = ['and', 'aus', 'inn', 'cro', 'cre', 'pue', 'jup', 'juf'];
export function bus(v, n, ab, d) {
  const r = FOLGE.indexOf(n) > FOLGE.indexOf(v) ? 'up' : 'down';
  return BUS[typ(d)][r].find(t => !t.r && t[v] && t[n] && t[v] >= ab);
}
// Bus zu den Tagestouren, je Reisetag abgefragt. Mit Auto gilt auch an Feiertagen der frühe Ablauf.
export const ziel = (k, ab, d) => ZIELE[d][k]?.find(x => x[0] >= ab),
  dz = (d, m = auto()) => (m && typ(d) == 'so' ? '2026-12-28' : d);
// Touren mit nurAuto zeigen ihren Ablauf immer mit dem Auto, auch wenn der Schalter auf Postauto steht
export const mitAuto = id => auto() || !!weg(id)?.nurAuto;
// Frühstück gibt es ab 08:00, darum startet jeder Tag frühestens um 08:45. Früh los geht nur, wenn es für diesen Tag gewählt ist (br.fruehT, der alte Schalter br.spaet zählt nicht mehr)
export const AB = '08:45',
  wach = d => !!LS.get('fruehT', {})[d],
  frueh = d => (wach(d) && typ(dz(d)) == 'wk' ? 1 : 0),
  setzFrueh = (d, v) => LS.set('fruehT', { ...LS.get('fruehT', {}), [d]: v });
// Diese Touren reichen nach dem Frühstück nicht mehr bis vor die Dämmerung, erst mit dem Auto, dann mit dem Bus. tests/test_auto.py rechnet die Autoliste nach
const FRUEHA = ['wissberg', 'maerc', 'wenglis', 'surgonda', 'chilchalp'];
export const nurFrueh = (id, d) =>
  mitAuto(id)
    ? FRUEHA.includes(id)
    : [
        'dreib',
        'pradasch',
        'sanb',
        'rhein',
        'rappa',
        'suretta',
        'guggernuell',
        'darlux',
        'sascel',
        'wissberg',
        'maerc',
        'tscheisch',
        'piot',
        'piotue',
        'wannagrat',
        'valserberg',
        'wenglis',
        'safierberg',
        'mittaghorn',
        'praezer',
        'schluechtli',
        'fulhorn',
      ].includes(id) ||
      (id == 'libi' && typ(d) == 'so');
export const fruehText = (id, d) =>
  (z =>
    !z
      ? ''
      : mitAuto(id) && nurFrueh(id, d)
        ? `Startet vor dem Frühstück, um ${z}. Danach reicht das Tageslicht nicht`
        : z < '08:00'
          ? `Startet vor dem Frühstück, um ${z}`
          : `Startet um ${z}, das Frühstück ab 8 Uhr wird knapp`)(start(id, d));
export const plus = (z, m) => uhr(Math.min(1439, zuMin(z) + m));
export const fahr = (s, ab, D) => {
  if (s.bus) {
    const b = bus(s.bus[0], s.bus[1], ab, D);
    return b && [b[s.bus[0]], b[s.bus[1]], s.bus[0], s.bus[1]];
  }
  const [o, h] = s.ziel[0].split('_'),
    z = ziel(s.ziel[0], ab, D);
  return z && [z[0], z[1], ...(h == 'hin' ? ['inn', o] : [o, 'inn'])];
};
// Auto: Minuten aus dem Routendienst (tools/auto.py), im Tal zwischen zwei Haltestellen die Differenz
export const autoMin = (a, b) => {
  const m = AUTOZEIT.min;
  return a == 'inn' ? m[b] : b == 'inn' ? m[a] : Math.abs(m[a] - m[b]);
};
// Einfache Fahrt von der Alpenrose zum Startpunkt, in Minuten. bus:null = an dem Tag fährt nichts. Ab Haus: null
const NAH = { kino: 'thu', zillis: 'zil' };
export function anfahrt(a, d) {
  const e = !NAH[a.id] && schritte(a.id, d).find(s => s.bus || s.ziel),
    o = NAH[a.id] ? NAH[a.id] : e ? (e.bus ? e.bus[1] : e.ziel[0].split('_')[0]) : { Andeer: 'and', Mathon: 'mat', Splügen: 'spl' }[a.ort] || a.ort;
  if (!o || o == 'inn' || AUTOZEIT.min[o] == null) return null;
  const t =
      e ||
      (['and', 'aus', 'cro', 'cre', 'pue', 'jup', 'juf'].includes(o)
        ? { bus: ['inn', o, AB] }
        : { ziel: [o + '_hin', a.id == 'kino' ? '18:00' : AB] }),
    soll = t.bus?.[2] || t.ziel[1],
    los1 = wach(d) || nurFrueh(a.id, d) ? '06:00' : AB,
    f = a.nurAuto ? null : fahr(t, soll < los1 ? los1 : soll, d);
  return { o, bahn: o != 'spu' && !!BAHN[a.id] && BAHN[a.id] != 'roth', auto: autoMin('inn', o), bus: f ? zuMin(f[1]) - zuMin(f[0]) : null, f };
}
