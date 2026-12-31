// Blatt einer aufgezeichneten Tour mit Karte und Verlauf.
import { $, LS, esc } from './kern.js';
import { lang } from './zeit.js';
import { karte } from './flach.js';
import { SPORT, TB, dauer, eigene, ivHol, komma, tsd } from './tagebuch.js';
import { zeig } from './blatt.js';

const linie = (v, W, H, lo = Math.min(...v), hi = Math.max(...v)) =>
  v.map((y, i) => `${i ? 'L' : 'M'}${((i / (v.length - 1)) * W).toFixed(1)} ${(H - ((y - lo) / Math.max(hi - lo, 1)) * H).toFixed(1)}`).join('');
export async function gang(id) {
  const x = [...(TB.daten?.a || []), ...eigene()].find(y => y.id == id);
  if (!x) return;
  let s = LS.get('spur.' + id, null);
  const kopf = `<h1>${esc(SPORT[x.typ] || x.name || 'Unterwegs')}</h1><p class="leise">${lang(x.t.slice(0, 10))}${x.t.slice(11, 16) ? ', ab ' + x.t.slice(11, 16) + ' Uhr' : ''}</p><dl class="mess">${[
    [x.km >= 0.1 && komma(x.km) + ' km', 'Strecke'],
    [x.min && dauer(x.min), 'unterwegs'],
    [x.hm && tsd(x.hm) + ' m', 'hinauf'],
    [x.puls && Math.round(x.puls), 'Puls im Schnitt'],
  ]
    .filter(y => y[0])
    .map(([a, b]) => `<div><dd>${a}</dd><dt>${b}</dt></div>`)
    .join('')}</dl>`;
  const rest = () =>
    `${s?.w?.length > 1 ? karte(s.w) : '<p class="leise">Zu dieser Aktivität gibt es keine Route.</p>'}${s?.h?.length > 2 ? `<h2>Höhe</h2><svg class="verlauf" viewBox="0 0 350 90" role="img" aria-label="Höhenverlauf"><path class="fl" d="${linie(s.h, 350, 80)}L350 90L0 90Z"/><path d="${linie(s.h, 350, 80)}"/></svg><p class="klein leise">${tsd(Math.min(...s.h))} bis ${tsd(Math.max(...s.h))} m</p>` : ''}${s?.p?.length > 2 ? `<h2>Puls</h2><svg class="verlauf puls" viewBox="0 0 350 90" role="img" aria-label="Pulsverlauf"><path d="${linie(s.p, 350, 80)}"/></svg><p class="klein leise">${Math.min(...s.p)} bis ${Math.max(...s.p)} Schläge pro Minute</p>` : ''}`;
  zeig({ art: 'gang', id }, kopf + `<div id="gangrest">${s ? rest() : '<p class="leise">Lade die Route.</p>'}</div>`);
  if (s) return;
  try {
    const [m, r] = await Promise.all([
        ivHol(`activity/${encodeURIComponent(id)}/map`).catch(e => {
          if (e.status == 404 || e.status == 422) return {};
          throw e;
        }),
        ivHol(`activity/${encodeURIComponent(id)}/streams.json?types=altitude&types=heartrate`).catch(() => []),
      ]),
      duenn = (v, n) => {
        v = (v || []).filter(y => y != null);
        const st = Math.max(1, Math.ceil(v.length / n));
        return v.filter((_, i) => i % st == 0 || i == v.length - 1);
      },
      f = t => duenn(r.find?.(y => y.type == t)?.data, 240).map(Math.round);
    s = { w: duenn(m.latlngs, 500), h: f('altitude'), p: f('heartrate') };
    if (s.w.length > 1 || Date.now() - Date.parse(x.t) > 36e5) LS.set('spur.' + id, s);
  } catch {
    const e = $('#gangrest');
    if (e) e.innerHTML = '<p class="leise">Die Route lädt nur mit Netz. Danach bleibt sie auf dem Handy.</p>';
    return;
  }
  const e = $('#gangrest');
  if (e) e.innerHTML = rest();
}
