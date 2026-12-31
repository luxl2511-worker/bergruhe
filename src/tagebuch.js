// Tagebuch mit Schlaf, Puls und Gängen aus intervals.icu.
import { TAGE } from './inhalt.js';
import { LS, esc } from './kern.js';
import { jetzt } from './zeit.js';
import { stand } from './laden.js';
import { I } from './teile.js';

/* ---------- Tagebuch, das sich selbst schreibt ----------
   Der Cirqa schickt alles an Garmin Connect, von dort geht es an intervals.icu, und die App liest dort mit deinem Schlüssel.
   Der Schlüssel (br.iv) bleibt auf dem Gerät und geht nur an intervals.icu. */
const IV = 'https://intervals.icu/api/v1/',
  VORLAUF = '2026-12-10';
export const TB = { daten: LS.get('ivd', null), fehler: 0, laedt: 0 };
export const ivKey = () => LS.get('iv', null);
export async function ivHol(p, k = ivKey()) {
  const c = new AbortController(),
    t = setTimeout(() => c.abort(), 20000);
  try {
    const r = await fetch(IV + p, { signal: c.signal, headers: { Authorization: 'Basic ' + btoa('API_KEY:' + k) }, referrerPolicy: 'no-referrer' });
    if (!r.ok) throw Object.assign(Error(r.status), { status: r.status });
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}
export async function garmin(k = ivKey()) {
  if (!k || TB.laedt) return false;
  TB.laedt = 1;
  const bis = TAGE[6];
  try {
    const [w, a] = await Promise.all([
      ivHol(`athlete/0/wellness?oldest=${VORLAUF}&newest=${bis}`, k),
      ivHol(`athlete/0/activities?oldest=${TAGE[0]}&newest=${bis}T23:59:59`, k),
    ]);
    if (k != ivKey() && ivKey()) return false;
    TB.daten = {
      stand: Date.now(),
      w: Object.fromEntries(
        (w || []).map(x => [x.id, { schlaf: x.sleepSecs, note: x.sleepScore, hrv: x.hrv, puls: x.restingHR, schritte: x.steps }]),
      ),
      a: (a || [])
        .filter(x => x.start_date_local)
        .map(x => ({
          id: String(x.id),
          t: x.start_date_local,
          typ: x.type,
          name: x.name,
          km: (x.distance || 0) / 1000,
          hm: x.total_elevation_gain,
          min: (x.moving_time || x.elapsed_time || 0) / 60,
          puls: x.average_heartrate,
        }))
        .sort((x, y) => (x.t < y.t ? -1 : 1)),
    };
    LS.set('ivd', TB.daten);
    TB.fehler = 0;
    return true;
  } catch (e) {
    TB.fehler = e.status == 401 || e.status == 403 ? 'key' : 'netz';
    return false;
  } finally {
    TB.laedt = 0;
  }
}
export const eigene = () => LS.get('eigen', []),
  gaenge = d => [...(TB.daten?.a || []), ...eigene()].filter(x => x.t.startsWith(d));
const mittel = f => {
  const v = Object.entries(TB.daten?.w || {})
    .filter(([d]) => d < TAGE[0])
    .map(([, x]) => x[f])
    .filter(x => x > 0);
  return v.length >= 4 ? v.reduce((p, q) => p + q, 0) / v.length : null;
};
export const dauer = m => {
    m = Math.round(m);
    return m < 60 ? `${m} min` : `${(m / 60) | 0} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`;
  },
  komma = (x, n = 1) => x.toFixed(n).replace('.', ','),
  tsd = x => String(Math.round(x)).replace(/\B(?=(\d{3})+$)/g, ' ');
export const SPORT = {
  Hike: 'Wanderung',
  Walk: 'Spaziergang',
  Snowshoe: 'Schneeschuhtour',
  Swim: 'Schwimmen',
  Run: 'Lauf',
  TrailRun: 'Lauf',
  Ride: 'Radfahrt',
  Workout: 'Training',
  Yoga: 'Yoga',
  Datei: 'Eigene Spur',
};
// Ein Satz zum Tag, nur aus Messwerten
function befund(d) {
  const w = TB.daten?.w?.[d];
  if (!w) return '';
  const p = mittel('puls'),
    s = mittel('schlaf'),
    h = mittel('hrv');
  const dp = p && w.puls ? Math.round(w.puls - p) : null,
    ds = s && w.schlaf ? Math.round((w.schlaf - s) / 60) : null,
    dh = h && w.hrv ? Math.round((w.hrv / h - 1) * 100) : null;
  if (dp != null && dp <= -2) return `Dein Herz schlägt in Ruhe ${-dp} Schläge langsamer als vor der Reise.`;
  if (ds != null && ds >= 20) return `Du hast ${dauer(ds)} länger geschlafen als vor der Reise.`;
  if (dh != null && dh >= 8) return `Deine Herzfrequenzvariabilität liegt ${dh} % über der Zeit vor der Reise.`;
  if (dp != null && dp >= 4)
    return `Dein Ruhepuls liegt ${dp} Schläge höher als vor der Reise. Die Höhe und ein langer Tag machen das. Geh es ruhig an.`;
  return dp != null ? 'Ruhepuls und Schlaf liegen nah an der Zeit vor der Reise.' : '';
}
export function tagebuch(d) {
  const g = gaenge(d),
    w = TB.daten?.w?.[d] || {},
    da = ivKey() || g.length;
  if (!da)
    return `<div class="feld"><h3>Dein Tagebuch kann sich selbst schreiben</h3><p class="leise">Der Garmin Cirqa zeichnet Wege, Puls und Schlaf auf. Einmal verbinden, danach bleibt das Handy in der Tasche.</p><button class="knopf voll" data-cirqa>Cirqa verbinden</button></div>`;
  const km = g.reduce((s, x) => s + x.km, 0),
    hm = g.reduce((s, x) => s + (x.hm || 0), 0),
    min = g.reduce((s, x) => s + x.min, 0),
    W = [
      [min && dauer(min), 'unterwegs'],
      [km >= 0.1 && komma(km) + ' km', 'Strecke'],
      [hm && tsd(hm) + ' m', 'hinauf'],
      [w.schritte && tsd(w.schritte), 'Schritte'],
      [w.schlaf && dauer(w.schlaf / 60), 'Schlaf'],
      [w.puls && w.puls, 'Ruhepuls'],
    ].filter(x => x[0]);
  return `${W.length ? `<dl class="mess">${W.map(([a, b]) => `<div><dd>${a}</dd><dt>${b}</dt></div>`).join('')}</dl>` : `<p class="leise">${d > jetzt().tag ? 'Dieser Tag kommt noch.' : TB.fehler == 'key' ? '' : 'Noch nichts angekommen. Der Cirqa überträgt, sobald Garmin Connect ihn in der Nähe findet.'}</p>`}${befund(d) ? `<p>${befund(d)}</p>` : ''}${g.length ? `<div class="liste">${g.map(x => `<button class="zeile" data-gang="${esc(x.id)}">${I('weg')}<span><b>${esc(SPORT[x.typ] || x.name || 'Unterwegs')}</b><small>${[x.t.slice(11, 16) && 'ab ' + x.t.slice(11, 16) + ' Uhr', x.km >= 0.1 && komma(x.km) + ' km', x.min && dauer(x.min), x.puls && `Puls ${Math.round(x.puls)}`].filter(Boolean).join(', ')}</small></span>${I('rechts')}</button>`).join('')}</div>` : ''}
  ${ivKey() ? `<button class="zeile klein" data-cirqa><span class="leise">${TB.fehler == 'key' ? 'intervals.icu nimmt den Schlüssel nicht an' : TB.daten ? `Cirqa verbunden, Stand ${stand(TB.daten.stand)}${TB.fehler ? ', gerade kein Netz' : ''}` : TB.fehler ? 'Noch keine Verbindung' : 'Lade deine Daten'}</span>${I('rechts')}</button>` : ''}`;
}
