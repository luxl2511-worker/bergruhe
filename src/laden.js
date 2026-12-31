// Holt Wetter und Lawinenbulletin und weiss, wann sie veraltet sind.
import { PKT } from './inhalt.js';
import { LS } from './kern.js';
import { WT, jetzt, wtag } from './zeit.js';
import { bulAlle } from './bulletin.js';

export let W = LS.get('wetter', null),
  L = LS.get('lawine', null),
  fehler = {};

/* ---------- Live-Daten ---------- */
export async function hol(u, ms, o) {
  for (let i = 0; ; i++) {
    try {
      return await hol1(u, ms, o);
    } catch (e) {
      if (i > 1 || !navigator.onLine) throw e;
      await new Promise(r => setTimeout(r, 1500 * (i + 1)));
    }
  }
}
async function hol1(u, ms = 15000, o = {}) {
  const c = new AbortController(),
    t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(u, { signal: c.signal, ...o });
    if (!r.ok) throw Error(r.status);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}
export async function wetter() {
  const k = Object.keys(PKT),
    z = i => k.map(x => PKT[x][i]).join(',');
  try {
    const r = await hol(
      `https://api.open-meteo.com/v1/forecast?latitude=${z(0)}&longitude=${z(1)}&elevation=${z(2)}&hourly=temperature_2m,apparent_temperature,rain,snowfall,weather_code,cloud_cover,wind_gusts_10m,snow_depth,freezing_level_height,sunshine_duration&daily=sunrise,sunset&current=temperature_2m,weather_code&timezone=Europe%2FZurich&forecast_days=10&past_days=1`,
    );
    W = { stand: Date.now(), o: Object.fromEntries(k.map((x, i) => [x, { h: r[i].hourly, d: r[i].daily, c: r[i].current }])) };
    LS.set('wetter', W);
    fehler.w = 0;
  } catch (e) {
    fehler.w = 1;
  }
}
export async function lawine() {
  try {
    // no-cache fragt immer beim SLF nach, sonst darf der Browser eine alte Ausgabe zeigen
    const r = await hol('https://aws.slf.ch/api/bulletin/caaml/de/json', 25000, { cache: 'no-cache' }),
      f = id => r.bulletins.find(b => b.regions.some(x => x.regionID == id));
    const b = f('CH-5233');
    if (!b) throw 0;
    const n = { low: 1, moderate: 2, considerable: 3, high: 4, very_high: 5 },
      stf = b => Math.max(0, ...(b?.dangerRatings || []).map(x => n[x.mainValue] || 0)),
      st = stf(b),
      sub = b.dangerRatings?.find(x => n[x.mainValue] == st)?.customData?.CH?.subdivision;
    L = {
      stand: Date.now(),
      aus: b.publicationTime,
      neu: b.nextUpdate,
      reg: {
        av: st,
        ju: stf(f('CH-7114')),
        sch: stf(f('CH-5222')),
        rh: stf(f('CH-5223')),
        in: stf(f('CH-5223')),
        dr: Math.max(stf(f('CH-5122')), stf(f('CH-5221'))),
        sb: stf(f('CH-6211')),
        br: stf(f('CH-5122')),
        lz: stf(f('CH-5221')),
        sv: stf(f('CH-5232')),
        sf: stf(f('CH-5214')),
        al: stf(f('CH-5231')),
        gl: f('CH-5214') && f('CH-5222') ? Math.max(stf(f('CH-5214')), stf(f('CH-5222'))) : 0,
      },
      bis: b.validTime.endTime,
      stufe: st,
      fein: { minus: '−', plus: '+' }[sub] || '',
      tend: b.tendency?.[0]?.comment || '',
      kern: Object.fromEntries(
        Object.entries({
          av: 'CH-5233',
          ju: 'CH-7114',
          sch: 'CH-5222',
          rh: 'CH-5223',
          in: 'CH-5223',
          dr: 'CH-5122',
          sb: 'CH-6211',
          br: 'CH-5122',
          lz: 'CH-5221',
          sv: 'CH-5232',
          sf: 'CH-5214',
          gl: 'CH-5214',
          al: 'CH-5231',
        }).map(([k, i]) => [
          k,
          (t => t?.match(/ (an .*?)\.?$/)?.[1] || '')(
            f(i)
              ?.avalancheProblems?.map(p => p.customData?.CH?.coreZoneText)
              .find(Boolean),
          ),
        ]),
      ),
      b: bulAlle(r.bulletins),
    };
    LS.set('lawine', L);
    fehler.l = 0;
  } catch (e) {
    fehler.l = 1;
  }
}
// Neu holen: nach jeder angekündigten Ausgabe (8 und 17 Uhr), nach einem Fehler, sonst alle 30 Minuten
export const ms = t => Date.parse(t) || 0,
  lAlt = () => !L || ms(L.bis) < Date.now();
export const lFaellig = () =>
  !L || !L.aus || L.reg?.ju == null || !L.kern || !L.b || fehler.l || lAlt() || Date.now() - L.stand > 18e5 || ms(L.neu) <= Date.now();
export const zeitWort = t => {
  if (!ms(t)) return '?';
  const o = { timeZone: 'Europe/Zurich' },
    x = new Date(t),
    d = x.toLocaleDateString('en-CA', o),
    n = jetzt().tag,
    k = (Date.parse(d) - Date.parse(n)) / 864e5,
    z = x
      .toLocaleTimeString('de-CH', { ...o, hour: '2-digit', minute: '2-digit' })
      .replace(/^0/, '')
      .replace(':00', '');
  return `${k == 0 ? 'heute' : k == 1 ? 'morgen' : k == -1 ? 'gestern' : `${WT[wtag(d)]}, ${+d.slice(8)}.${+d.slice(5, 7)}.,`} ${z} Uhr`;
};
export const lStand = () =>
  !L
    ? fehler.l
      ? 'Das Bulletin lädt gerade nicht. Die App versucht es weiter.'
      : 'Das Bulletin lädt.'
    : `${L.aus ? `Ausgabe ${zeitWort(L.aus)}, gilt` : 'Gilt'} bis ${zeitWort(L.bis)}. ` +
      (lAlt()
        ? 'Abgelaufen, die App sucht die neue Ausgabe.'
        : fehler.l
          ? 'Eine neue Ausgabe lädt gerade nicht.'
          : ms(L.neu) > Date.now()
            ? `Nächste Ausgabe ${zeitWort(L.neu)}.`
            : 'Die nächste Ausgabe kommt jeden Moment.');
export const stand = t => {
  const m = Math.round((Date.now() - t) / 6e4);
  return m < 2 ? 'gerade eben' : m < 90 ? `vor ${m} Minuten` : m < 2880 ? `vor ${Math.round(m / 60)} Stunden` : `vor ${Math.round(m / 1440)} Tagen`;
};
