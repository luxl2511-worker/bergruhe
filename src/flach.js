// Flache Karte, wenn 3D nicht geht.
import { ORTE } from './orte.js';
import { $, LS } from './kern.js';
import { gross1 } from './teile.js';
import { oben } from './navi.js';
import { zeig } from './blatt.js';

export function karte(pts) {
  const z0 = (lat, lon, z) => {
    const n = 256 * 2 ** z,
      s = Math.sin((lat * Math.PI) / 180);
    return [((lon + 180) / 360) * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n];
  };
  const B = gross1() ? 760 : Math.min(innerWidth, 620),
    H = 270;
  let z = 16,
    P;
  for (; ; z--) {
    P = pts.map(p => z0(p[0], p[1], z));
    const x = P.map(p => p[0]),
      y = P.map(p => p[1]);
    if ((Math.max(...x) - Math.min(...x) < B - 50 && Math.max(...y) - Math.min(...y) < H - 50) || z <= 10) break;
  }
  const x = P.map(p => p[0]),
    y = P.map(p => p[1]),
    ox = (Math.max(...x) + Math.min(...x)) / 2 - B / 2,
    oy = (Math.max(...y) + Math.min(...y)) / 2 - H / 2;
  const kach = (e, x) => {
    let t = '';
    for (let i = Math.floor(ox / 128); i * 128 < ox + B; i++)
      for (let j = Math.floor(oy / 128); j * 128 < oy + H; j++)
        t += `<img alt="" src="https://wmts.geo.admin.ch/1.0.0/${e}/default/current/3857/${z + 1}/${i}/${j}.${x}" style="left:${i * 128 - ox}px;top:${j * 128 - oy}px">`;
    return t;
  };
  K2 = { z0, z, ox, oy, kach };
  const l = P.map(p => `${(p[0] - ox).toFixed(1)},${(p[1] - oy).toFixed(1)}`).join(' '),
    [sx, sy] = l.split(' ')[0].split(',');
  return `<div class="karte" role="img" aria-label="Karte mit dem Verlauf des Wegs">${kach('ch.swisstopo.pixelkarte-farbe-winter', 'jpeg')}<div class="lage" id="lage"></div><svg><polyline points="${l}" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><polyline points="${l}" fill="none" stroke="#c4165f" stroke-width="4" stroke-linejoin="round"/><circle cx="${sx}" cy="${sy}" r="7" fill="#fff" stroke="#142a2d" stroke-width="3"/><circle id="ich" r="8" cx="-50" fill="#1f6fd0" stroke="#fff" stroke-width="3"/></svg><small>© swisstopo, BAFU</small></div><div class="wahl" style="margin:0 0 4px"><button data-lage="hang" aria-pressed="false">Hänge über 30°</button><button data-lage="wild" aria-pressed="false">Wildruhezonen</button></div><button class="knopf" data-ort>Meinen Standort zeigen</button><p class="klein leise" id="ortmsg" role="status"></p>`;
}
export let K2;
// Ohne 3D: flache Karte rund um den Standort, mit denselben Wegen
export async function flachOrt() {
  zeig({ art: 'flach' }, '<h1>Wo bin ich</h1><p>Suche deinen Standort.</p>');
  const [n, p] = await Promise.all([
      fetch('karte/netz-1.json')
        .then(r => r.json())
        .catch(() => null),
      new Promise(f =>
        navigator.geolocation
          ? navigator.geolocation.getCurrentPosition(
              p => f([p.coords.latitude, p.coords.longitude]),
              () => f(null),
              { enableHighAccuracy: true, timeout: 15000 },
            )
          : f(null),
      ),
    ]),
    o = p || LS.get('ort', null)?.p || ORTE.inn.p,
    k = karte([
      [o[0] - 0.006, o[1] - 0.009],
      [o[0] + 0.006, o[1] + 0.009],
    ]);
  if (oben()?.art != 'flach') return;
  $('#blatt .in').innerHTML =
    `<h1>Wo bin ich</h1><p>${p ? 'Der blaue Punkt bist du.' : 'Kein Standort. Die Karte zeigt den letzten bekannten Ort oder Innerferrera.'}</p>${k}<p class="klein leise">Grün: Winterwanderweg. Violett: Schneeschuhe, gestrichelt ohne Signalisation. Braun gestrichelt: Sommerweg, Zustand unbekannt.</p>`;
  $('.karte [data-ort]')?.remove();
  const s = $('#blatt .karte svg'),
    xy = (a, b) => {
      const q = K2.z0(a, b, K2.z);
      return [q[0] - K2.ox, q[1] - K2.oy];
    };
  s.querySelectorAll('polyline,circle:not(#ich)').forEach(e => e.remove());
  let t = '';
  for (const f of n?.features || [])
    for (const l of f.geometry.type == 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates)
      if (l.some(q => Math.abs(q[1] - o[0]) < 0.02 && Math.abs(q[0] - o[1]) < 0.03))
        t += `<polyline points="${l
          .map(q =>
            xy(q[1], q[0])
              .map(v => v.toFixed(1))
              .join(),
          )
          .join(
            ' ',
          )}" fill="none" stroke="${{ s: '#6a4a2c', w: '#0a7a4b' }[f.properties.a] || '#7a2fb0'}" stroke-width="3"${'sr'.includes(f.properties.a) ? ' stroke-dasharray="7 4"' : ''}/>`;
  s.insertAdjacentHTML('afterbegin', t);
  if (p) {
    const q = xy(...p);
    $('#ich').setAttribute('cx', q[0]);
    $('#ich').setAttribute('cy', q[1]);
  }
}
export const EB = { hang: 'ch.swisstopo.hangneigung-ueber_30', wild: 'ch.bafu.wrz-wildruhezonen_portal' };
export function lagen() {
  $('#lage').innerHTML = [...document.querySelectorAll('[data-lage][aria-pressed=true]')].map(b => K2.kach(EB[b.dataset.lage], 'png')).join('');
}
export function lagenAn(a) {
  if (a.frei && $('#lage')) {
    $('[data-lage=hang]').setAttribute('aria-pressed', 'true');
    if (a.wild) $('[data-lage=wild]').setAttribute('aria-pressed', 'true');
    lagen();
  }
}
