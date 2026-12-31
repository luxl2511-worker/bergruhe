// Rechnet aus den Wetterdaten Werte und Worte je Tag und Ort.
import { W } from './laden.js';

/* ---------- Wetter je Tag und Ort ---------- */
export function tagw(o, d, a = 9, b = 16) {
  const h = W?.o?.[o]?.h;
  if (!h) return null;
  const i = h.time.map((t, i) => [t, i]).filter(([t]) => t.startsWith(d));
  if (i.length < 20) return null;
  const g = i.filter(([t]) => +t.slice(11, 13) >= a && +t.slice(11, 13) <= b).map(x => x[1]),
    all = i.map(x => x[1]),
    v = (k, ix) => ix.map(j => h[k][j] ?? 0),
    sum = x => x.reduce((p, q) => p + q, 0);
  return {
    tmin: Math.min(...v('temperature_2m', all)),
    tmax: Math.max(...v('temperature_2m', all)),
    feel: Math.min(...v('apparent_temperature', g)),
    gust: Math.max(...v('wind_gusts_10m', g)),
    snow: sum(v('snowfall', g)),
    snow24: sum(v('snowfall', all)),
    rain: sum(v('rain', g)),
    cloud:
      a >= 17 || b <= 7
        ? sum(v('cloud_cover', g)) / g.length
        : (sum(v('cloud_cover', g)) / g.length + 100 - Math.min(100, sum(v('sunshine_duration', g.slice(1))) / 36 / (g.length - 1))) / 2,
    fl: sum(v('freezing_level_height', g)) / g.length,
    depth: h.snow_depth[g[0]],
  };
}
export const R = x => Math.round(x),
  T = x => `${R(x)}°`.replace('-0°', '0°').replace('-', '−');
export const fenster = o => GEL.sonne[o]?.[0];
export function lage(w) {
  if (!w) return 'leer';
  if (w.snow >= 1) return 'schnee';
  if (w.rain >= 1) return 'regen';
  return w.cloud < 35 ? 'klar' : w.cloud < 70 ? 'wechsel' : 'grau';
}
export const WORT = {
  klar: 'Klarer Himmel',
  wechsel: 'Sonne und Wolken',
  grau: 'Grau und still',
  schnee: 'Es schneit',
  regen: 'Regen im Tal',
  leer: 'Ruhe im Tal',
};
function mond(d) {
  const t = ((Date.parse(d + 'T20:00Z') - Date.parse('2000-01-06T18:14Z')) / 864e5 / 29.530588) % 1;
  return { p: R((1 - Math.cos(2 * Math.PI * t)) * 50), ab: t > 0.5 };
}
export function himmel(d) {
  const w = tagw('inn', d, 20, 23),
    m = mond(d);
  return w
    ? (w.cloud < 40
        ? 'Heute Nacht wird es klar. '
        : w.cloud < 75
          ? 'Der Himmel reisst heute vielleicht auf. '
          : 'Heute verdecken wohl Wolken die Sterne. Geh trotzdem kurz hinaus. ') + `Der Mond ist zu ${m.p} % beleuchtet und geht erst spät auf. `
    : '';
}
